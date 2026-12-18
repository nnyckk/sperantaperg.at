<?php
/**
 * Redimensioneaza automat pozele noutatilor.
 *
 *   /noutati/img.php?src=/assets/img/noutati/id05/cover01.jpg&w=800
 *   /noutati/img.php?src=/assets/img/noutati/id05/cover01.jpg&w=800&card=1
 *
 * Originalele (cover01, card01, img01...) se pun in assets/img/noutati/idXX/
 * la marimile din assets/img/noutati/FORMATE-POZE.md. La prima cerere pentru
 * o poza, scriptul o decodeaza o singura data si scoate toate latimile din
 * $LATIMI ca WebP, in noutati/img-cache/. Cererile urmatoare primesc direct
 * fisierul gata facut. Daca originalul e inlocuit, variantele se refac
 * singure (data modificarii e in numele fisierului din cache).
 *
 * card=1: daca in acelasi folder exista card01.*, se foloseste acela in
 * locul copertei (thumbnail-ul de anunt facut special pentru carduri).
 *
 * Pregatire optionala, ca primul vizitator sa nu astepte:
 *   /noutati/img.php?prepara=5       pozele articolului cu id 5
 *   /noutati/img.php?prepara=toate   pozele tuturor articolelor
 *
 * La orice eroare raspunde cu un cod HTTP de eroare, iar pagina revine
 * singura la poza originala (vezi assets/js/poze-noutati.js).
 */

$LATIMI    = [320, 800, 1200, 1920, 2560]; // aceleasi ca in assets/js/poze-noutati.js
$CALITATE  = 80;
$ROOT      = dirname(__DIR__);
$BAZA      = 'assets/img/noutati/';
$CACHE_DIR = __DIR__ . '/img-cache';
$JSON_FILE = __DIR__ . '/noutati.json';
$EXTENSII  = ['webp', 'jpg', 'jpeg', 'png'];

function esec($cod) {
    http_response_code($cod);
    header('Cache-Control: no-store');
    exit;
}

/**
 * Transforma o cale din noutati.json intr-un fisier real din $BAZA.
 * Intoarce false pentru orice altceva (alt folder, "..", extensie straina).
 */
function rezolva_sursa($cale) {
    global $ROOT, $BAZA, $EXTENSII;
    $rel = ltrim(str_replace('\\', '/', (string) $cale), '/');
    if ($rel === '' || strpos($rel, '..') !== false || strpos($rel, $BAZA) !== 0) return false;
    if (!in_array(strtolower(pathinfo($rel, PATHINFO_EXTENSION)), $EXTENSII, true)) return false;

    $real     = realpath($ROOT . '/' . $rel);
    $bazaReal = realpath($ROOT . '/' . $BAZA);
    if ($real === false || $bazaReal === false) return false;
    if (strpos($real, $bazaReal . DIRECTORY_SEPARATOR) !== 0 || !is_file($real)) return false;
    return $real;
}

/** card01.* din folderul copertei, daca exista. */
function gaseste_card($coperta) {
    global $EXTENSII;
    foreach ($EXTENSII as $e) {
        $c = dirname($coperta) . '/card01.' . $e;
        if (is_file($c)) return $c;
    }
    return false;
}

function fisier_cache($sursa, $latime) {
    global $CACHE_DIR;
    return $CACHE_DIR . '/' . md5($sursa) . '-' . $latime . '-' . filemtime($sursa) . '.webp';
}

/**
 * Decodeaza originalul o singura data si scrie toate latimile lipsa.
 * Un lock comun face ca o singura poza sa fie procesata la un moment dat:
 * un original de 5333x3000 ocupa ~80 MB in memorie, iar o galerie noua
 * ar porni altfel 17 procese deodata.
 */
function genereaza($sursa) {
    global $LATIMI, $CALITATE, $CACHE_DIR;

    $lipsa = array_filter($LATIMI, function ($w) use ($sursa) {
        return !is_file(fisier_cache($sursa, $w));
    });
    if (!$lipsa) return true;

    if (!is_dir($CACHE_DIR) && !@mkdir($CACHE_DIR, 0755, true)) return false;
    $lock = @fopen($CACHE_DIR . '/.genereaza.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) return false;

    // Poate a facut-o alt proces cat am asteptat la lock.
    $lipsa = array_filter($LATIMI, function ($w) use ($sursa) {
        return !is_file(fisier_cache($sursa, $w));
    });
    if (!$lipsa) { flock($lock, LOCK_UN); fclose($lock); return true; }

    @ini_set('memory_limit', '512M');
    @set_time_limit(120);

    $ext = strtolower(pathinfo($sursa, PATHINFO_EXTENSION));
    $citeste = ['webp' => 'imagecreatefromwebp', 'jpg' => 'imagecreatefromjpeg',
                'jpeg' => 'imagecreatefromjpeg', 'png' => 'imagecreatefrompng'];
    // Fara GD sau fara suport WebP pe server: eroare, iar pagina foloseste originalul.
    if (!function_exists('imagewebp') || !isset($citeste[$ext]) || !function_exists($citeste[$ext])) {
        flock($lock, LOCK_UN); fclose($lock); return false;
    }
    $img = @$citeste[$ext]($sursa);
    if (!$img) { flock($lock, LOCK_UN); fclose($lock); return false; }

    // PNG-urile cu paleta de culori nu pot fi salvate direct ca WebP.
    if (!imageistruecolor($img)) imagepalettetotruecolor($img);

    // Pozele facute cu telefonul sunt adesea salvate culcate, cu o eticheta
    // EXIF care spune cum sa fie rotite. GD ignora eticheta, asa ca rotim noi.
    if (($ext === 'jpg' || $ext === 'jpeg') && function_exists('exif_read_data')) {
        $exif = @exif_read_data($sursa);
        $unghi = [3 => 180, 6 => -90, 8 => 90][(int) ($exif['Orientation'] ?? 1)] ?? 0;
        if ($unghi) {
            $rotita = imagerotate($img, $unghi, 0);
            if ($rotita) { imagedestroy($img); $img = $rotita; }
        }
    }

    // Din cea mai mare latime spre cea mai mica, fiecare din precedenta:
    // mult mai rapid decat sa micsoram de fiecare data originalul intreg.
    $latimi = $LATIMI;
    rsort($latimi);
    $curenta = $img;
    $ok = true;
    foreach ($latimi as $w) {
        $cw = imagesx($curenta);
        $ch = imagesy($curenta);
        if ($cw > $w) {
            $h = max(1, (int) round($ch * $w / $cw));
            $mica = imagecreatetruecolor($w, $h);
            imagealphablending($mica, false);
            imagesavealpha($mica, true);
            imagecopyresampled($mica, $curenta, 0, 0, 0, 0, $w, $h, $cw, $ch);
            if ($curenta !== $img) imagedestroy($curenta);
            $curenta = $mica;
        }
        // Originalul nu e niciodata marit: daca e mai mic decat $w,
        // varianta are marimea lui, doar recomprimata ca WebP.

        $tinta = fisier_cache($sursa, $w);
        if (is_file($tinta)) continue;
        $tmp = $tinta . '.' . getmypid() . '.tmp';
        if (@imagewebp($curenta, $tmp, $CALITATE) && @rename($tmp, $tinta)) {
            // Sterge variantele vechi ale aceleiasi poze (inainte sa fie inlocuita).
            foreach (glob($CACHE_DIR . '/' . md5($sursa) . '-' . $w . '-*.webp') ?: [] as $vechi) {
                if ($vechi !== $tinta) @unlink($vechi);
            }
        } else {
            @unlink($tmp);
            $ok = false;
        }
    }
    if ($curenta !== $img) imagedestroy($curenta);
    imagedestroy($img);

    flock($lock, LOCK_UN);
    fclose($lock);
    return $ok;
}

function trimite($fisier) {
    $etag = '"' . basename($fisier, '.webp') . '"';
    header('Content-Type: image/webp');
    // O zi: daca o poza e inlocuita, vizitatorii o vad pe cea noua a doua zi
    // cel tarziu. Dupa aceea browserul intreaba din nou si primeste 304.
    header('Cache-Control: public, max-age=86400');
    header('ETag: ' . $etag);
    if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
        http_response_code(304);
        exit;
    }
    header('Content-Length: ' . filesize($fisier));
    readfile($fisier);
    exit;
}

// ── Pregatire (optional) ─────────────────────────────────────────
if (isset($_GET['prepara'])) {
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    @set_time_limit(0);

    $articole = is_file($JSON_FILE) ? json_decode(file_get_contents($JSON_FILE), true) : null;
    if (!is_array($articole)) { echo "Nu pot citi noutati.json\n"; exit; }

    $tinta = $_GET['prepara'] === 'toate' ? null : (int) $_GET['prepara'];
    foreach ($articole as $art) {
        if ($tinta !== null && (int) ($art['id'] ?? 0) !== $tinta) continue;
        $cai = array_merge([$art['poza'] ?? ''], $art['poze'] ?? []);
        $surse = [];
        foreach ($cai as $cale) {
            $s = rezolva_sursa($cale);
            if ($s) $surse[$s] = $cale;
        }
        $coperta = rezolva_sursa($art['poza'] ?? '');
        if ($coperta && ($card = gaseste_card($coperta))) $surse[$card] = 'card01';

        echo 'Articol ' . ($art['id'] ?? '?') . ":\n";
        foreach ($surse as $s => $cale) {
            echo '  ' . basename($s) . ' ... ' . (genereaza($s) ? 'gata' : 'EROARE') . "\n";
            @flush();
        }
    }
    echo "\nTerminat.\n";
    exit;
}

// ── Cerere normala ───────────────────────────────────────────────
$latime = (int) ($_GET['w'] ?? 0);
if (!in_array($latime, $LATIMI, true)) esec(400);

$sursa = rezolva_sursa($_GET['src'] ?? '');
if (!$sursa) esec(404);
if (!empty($_GET['card']) && ($card = gaseste_card($sursa))) $sursa = $card;

$fisier = fisier_cache($sursa, $latime);
if (!is_file($fisier) && (!genereaza($sursa) || !is_file($fisier))) esec(500);
trimite($fisier);
