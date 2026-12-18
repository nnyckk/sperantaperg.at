<?php
/**
 * Poza cu versetul zilei (JPEG), facuta pe server cu GD.
 *
 * Doua formate:
 *  - „portret” 1350x1920: „Distribuie” de pe prima pagina (trimite poza) si
 *                         previzualizarea linkului /versetul-zilei in WhatsApp
 *                         (vezi versetul-zilei.php din radacina site-ului);
 *  - „og”      1200x630:  varianta lata, de rezerva, daca WhatsApp/Facebook
 *                         taie prea mult din cea in picioare.
 * Adresele (din .htaccess): /versetul-zilei/2026-12-18.jpg si
 * /versetul-zilei/2026-12-18-portret.jpg
 *
 * Fundalul: una din pozele puse in assets/img/versetul-zilei/ (jpg, png sau
 * webp). Se iau pe rand, intr-o ordine amestecata, cate una pe zi, deci doua
 * zile la rand nu au aceeasi poza (cand sunt cel putin doua). Fara nicio
 * poza acolo: fundal inchis, in culorile site-ului.
 *
 * Peste poza: un strat inchis semi-transparent si, aliniate la stanga
 * (blocul de text sta la mijloc), de sus in jos: eticheta „Versetul zilei”
 * (mica, subtire), referinta cu traducerea („Evrei 11:1 VDC”, ingrosata)
 * si versetul, fara ghilimele, toate albe (Montserrat, din api/fonturi/, cu
 * diacritice). Adresa site-ului jos, mica.
 * Randurile se impart singure; la versetele lungi fontul scade pana la
 * 'min'. Daca nici asa nu incape (cateva versete lungi deodata), versetul se
 * scurteaza cu „…” la ultimul rand care incape.
 *
 * Textul vine din api/versetul-zilei.php, inclus direct (fara cerere HTTP),
 * deci se pot face poze doar pentru zilele pe care le stie si el (azi si
 * cateva zile in urma). Poza facuta se pastreaza in
 * api/cache/versetul-imagine/ ($IMG['pastreaza'] zile), ca linkurile trimise
 * mai demult sa-si pastreze poza; se reface singura cand schimbi pozele de
 * fundal sau 'versiune' de mai jos.
 *
 * Variabilele de aici sunt toate in $IMG: versetul-zilei.php, inclus mai
 * jos, foloseste multe nume (ex. $zi, $cache, $fisier) si le-ar suprascrie.
 */

// Un avertisment PHP scris in raspuns ar strica poza
@ini_set('display_errors', '0');

$IMG = [
    'versiune'  => 4,   // mareste-l cand schimbi aspectul, ca pozele vechi sa se refaca
    'pastreaza' => 60,  // zile
    'formate'   => [
        // latime, inaltime, font verset (maxim, minim, in puncte GD),
        // spatiul liber sus/jos si in lateral (din inaltime / latime), calitate JPEG
        // (portretul e si in previzualizarea WhatsApp, care nu arata pozele prea mari:
        // calitatea 80 il tine la cateva sute de KB)
        'og'      => ['w' => 1200, 'h' => 630,  'max' => 40, 'min' => 20, 'sus' => 0.10, 'jos' => 0.16, 'lateral' => 0.08, 'calitate' => 82],
        'portret' => ['w' => 1350, 'h' => 1920, 'max' => 62, 'min' => 30, 'sus' => 0.14, 'jos' => 0.16, 'lateral' => 0.10, 'calitate' => 80],
    ],
    'dir_fundal' => dirname(__DIR__) . '/assets/img/versetul-zilei',
    'dir_cache'  => __DIR__ . '/cache/versetul-imagine',
    'font_text'  => __DIR__ . '/fonturi/Montserrat-Medium.ttf',
    'font_bold'  => __DIR__ . '/fonturi/Montserrat-Bold.ttf',
    'font_subtire' => __DIR__ . '/fonturi/Montserrat-Regular.ttf',   // eticheta „Versetul zilei”
    'site'       => 'sperantaperg.at',
];

function vi_fara_poza($cod) {
    http_response_code($cod);
    header('Cache-Control: no-store');
    exit;
}

function vi_trimite($fisier, $maxAge) {
    header('Content-Type: image/jpeg');
    header('Content-Length: ' . filesize($fisier));
    header('Cache-Control: public, max-age=' . $maxAge);
    readfile($fisier);
    exit;
}

if (!function_exists('imagecreatetruecolor') || !function_exists('imagettftext')
    || !is_file($IMG['font_text']) || !is_file($IMG['font_bold'])) {
    vi_fara_poza(500);
}

// ── Ce poza se cere ─────────────────────────────────────────────────────
$IMG['format'] = (isset($_GET['format']) && strpos((string) $_GET['format'], 'portret') !== false) ? 'portret' : 'og';
$IMG['f'] = $IMG['formate'][$IMG['format']];

$IMG['tz']  = new DateTimeZone('Europe/Vienna');
$IMG['azi'] = (new DateTime('now', $IMG['tz']))->format('Y-m-d');
$IMG['zi']  = isset($_GET['zi']) ? (string) $_GET['zi'] : $IMG['azi'];
$IMG['ziData'] = preg_match('/^\d{4}-\d{2}-\d{2}$/', $IMG['zi'])
    ? DateTime::createFromFormat('!Y-m-d', $IMG['zi'], $IMG['tz']) : false;
if (!$IMG['ziData'] || $IMG['ziData']->format('Y-m-d') !== $IMG['zi'] || $IMG['zi'] > $IMG['azi']) {
    vi_fara_poza(404);
}
// Azi: browserul o tine o ora (poate pui poze noi peste zi); zilele trecute, o zi
$IMG['maxAge'] = $IMG['zi'] === $IMG['azi'] ? 3600 : 86400;

// ── Fundalul zilei ──────────────────────────────────────────────────────
// Ordinea „amestecata” e dupa un hash al numelui, nu alfabetica; apoi cate
// una pe zi, pe rand: zile la rand primesc poze diferite.
function vi_poze_fundal($dir) {
    $poze = [];
    foreach (glob($dir . '/*') ?: [] as $f) {
        if (is_file($f) && preg_match('/\.(jpe?g|png|webp)$/i', $f)) $poze[] = $f;
    }
    usort($poze, function ($a, $b) {
        return [crc32(basename($a)), basename($a)] <=> [crc32(basename($b)), basename($b)];
    });
    return $poze;
}
$IMG['poze'] = vi_poze_fundal($IMG['dir_fundal']);
$IMG['fundal'] = null;
if ($IMG['poze']) {
    $IMG['nrZilei'] = (int) floor(strtotime($IMG['zi'] . ' 12:00:00 UTC') / 86400);
    $IMG['fundal'] = $IMG['poze'][$IMG['nrZilei'] % count($IMG['poze'])];
}

// ── Din cache, daca e deja facuta ───────────────────────────────────────
$IMG['amprenta'] = $IMG['fundal']
    ? substr(md5(basename($IMG['fundal']) . filemtime($IMG['fundal'])), 0, 8)
    : 'simplu';
$IMG['fisier'] = $IMG['dir_cache'] . '/' . $IMG['zi'] . '-' . $IMG['format']
    . '-v' . $IMG['versiune'] . '-' . $IMG['amprenta'] . '.jpg';
if (is_file($IMG['fisier'])) vi_trimite($IMG['fisier'], $IMG['maxAge']);

// ── Versetul zilei, de la api/versetul-zilei.php ────────────────────────
$_GET['zi'] = $IMG['zi'];
define('VZ_INTERN', true);
try {
    $IMG['verset'] = require __DIR__ . '/versetul-zilei.php';
} catch (Throwable $e) {
    $IMG['verset'] = null;
}
if (!is_array($IMG['verset']) || empty($IMG['verset']['text']) || empty($IMG['verset']['referinta'])) {
    // Zi prea veche pentru versetul-zilei.php: poate exista o poza facuta
    // atunci (cu alte poze de fundal)
    $IMG['vechi'] = glob($IMG['dir_cache'] . '/' . $IMG['zi'] . '-' . $IMG['format'] . '-*.jpg') ?: [];
    if ($IMG['vechi']) {
        usort($IMG['vechi'], function ($a, $b) { return filemtime($b) <=> filemtime($a); });
        vi_trimite($IMG['vechi'][0], $IMG['maxAge']);
    }
    vi_fara_poza(404);
}

// ── Desenul ─────────────────────────────────────────────────────────────

// Poza de fundal, intoarsa corect (pozele de pe telefon au rotatia in EXIF)
function vi_incarca_poza($f) {
    $info = @getimagesize($f);
    if (!$info) return null;
    // O poza de telefon (4000x3000) ia ~50 MB in GD: limita urca la 512 MB
    // (doar daca e mai mica; -1 inseamna fara limita)
    $limita = trim((string) ini_get('memory_limit'));
    $unitati = ['K' => 1024, 'M' => 1048576, 'G' => 1073741824];
    $bytes = (int) $limita * ($unitati[strtoupper(substr($limita, -1))] ?? 1);
    if ($limita !== '-1' && $bytes < 512 * 1048576) @ini_set('memory_limit', '512M');
    $im = null;
    if ($info[2] === IMAGETYPE_JPEG) $im = @imagecreatefromjpeg($f);
    elseif ($info[2] === IMAGETYPE_PNG) $im = @imagecreatefrompng($f);
    elseif (defined('IMAGETYPE_WEBP') && $info[2] === IMAGETYPE_WEBP && function_exists('imagecreatefromwebp')) $im = @imagecreatefromwebp($f);
    if (!$im) return null;
    if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
        $exif = @exif_read_data($f);
        $rotire = [3 => 180, 6 => -90, 8 => 90][(int) ($exif['Orientation'] ?? 1)] ?? 0;
        if ($rotire) {
            $intoarsa = imagerotate($im, $rotire, 0);
            if ($intoarsa) { imagedestroy($im); $im = $intoarsa; }
        }
    }
    return $im;
}

function vi_latime($pt, $font, $text) {
    $b = imagettfbbox($pt, 0, $font, $text);
    return $b[2] - $b[0];
}

// Imparte textul in randuri de cel mult $latime pixeli
function vi_randuri($text, $pt, $font, $latime) {
    $randuri = [];
    $rand = '';
    foreach (preg_split('/\s+/u', trim($text)) as $cuvant) {
        $proba = $rand === '' ? $cuvant : $rand . ' ' . $cuvant;
        if ($rand !== '' && vi_latime($pt, $font, $proba) > $latime) {
            $randuri[] = $rand;
            $rand = $cuvant;
        } else {
            $rand = $proba;
        }
    }
    if ($rand !== '') $randuri[] = $rand;
    return $randuri;
}

// Inaltimea unui „em” in pixeli, din inaltimea majusculelor (Montserrat:
// 700 din 1000), ca sa nu depindem de cum transforma GD punctele in pixeli
function vi_em($pt, $font) {
    $b = imagettfbbox($pt, 0, $font, 'H');
    return ($b[1] - $b[5]) / 0.70;
}

// Un rand care incepe la $stanga, cu o umbra fina dedesubt (se citeste si
// pe poze deschise)
function vi_scrie($im, $pt, $font, $text, $stanga, $baza, $culoare, $umbra, $pas) {
    $b = imagettfbbox($pt, 0, $font, $text);
    $x = (int) round($stanga - $b[0]);
    if ($umbra !== null) imagettftext($im, $pt, 0, $x, $baza + $pas, $umbra, $font, $text);
    imagettftext($im, $pt, 0, $x, $baza, $culoare, $font, $text);
}

// Un rand centrat pe latimea pozei
function vi_scrie_centrat($im, $pt, $font, $text, $W, $baza, $culoare, $umbra, $pas) {
    vi_scrie($im, $pt, $font, $text, ($W - vi_latime($pt, $font, $text)) / 2, $baza, $culoare, $umbra, $pas);
}

function vi_deseneaza(array $IMG) {
    $f = $IMG['f'];
    $W = $f['w'];
    $H = $f['h'];
    $im = imagecreatetruecolor($W, $H);
    imagealphablending($im, true);

    // 1. Fundalul: poza, umpluta pe tot si decupata la mijloc
    $sursa = $IMG['fundal'] ? vi_incarca_poza($IMG['fundal']) : null;
    if ($sursa) {
        $sw = imagesx($sursa);
        $sh = imagesy($sursa);
        $scara = max($W / $sw, $H / $sh);
        $cw = (int) round($W / $scara);
        $ch = (int) round($H / $scara);
        imagecopyresampled($im, $sursa, 0, 0, (int) (($sw - $cw) / 2), (int) (($sh - $ch) / 2), $W, $H, $cw, $ch);
        imagedestroy($sursa);
        // 2. Stratul inchis (culoarea site-ului, ~48%), ca textul sa se
        //    citeasca pe orice poza. Alfa in GD: 0 = opac, 127 = transparent
        imagefilledrectangle($im, 0, 0, $W - 1, $H - 1, imagecolorallocatealpha($im, 8, 20, 27, 66));
    } else {
        // Fara poze: degrade inchis, ca hero-urile site-ului
        for ($y = 0; $y < $H; $y++) {
            $t = $y / max(1, $H - 1);
            $c = imagecolorallocate($im, (int) round(17 - 9 * $t), (int) round(38 - 18 * $t), (int) round(50 - 23 * $t));
            imageline($im, 0, $y, $W - 1, $y, $c);
        }
    }

    $alb    = imagecolorallocate($im, 244, 245, 248);
    $umbra  = imagecolorallocatealpha($im, 0, 0, 0, 85);
    $palid  = imagecolorallocatealpha($im, 244, 245, 248, 45);
    $fText  = $IMG['font_text'];
    $fBold  = $IMG['font_bold'];
    $fSub   = is_file($IMG['font_subtire']) ? $IMG['font_subtire'] : $fText;

    $text = trim(preg_replace('/\s+/u', ' ', $IMG['verset']['text']));
    // Referinta cu prescurtarea traducerii: „Evrei 11:1 VDC”
    $ref  = trim($IMG['verset']['referinta'] . ' ' . ($IMG['verset']['versiune'] ?? ''));

    // Eticheta de deasupra, ca pe prima pagina (fara data)
    $eticheta = 'Versetul zilei';

    // 3. Cel mai mare font la care eticheta + referinta + versetul incap
    //    in spatiul liber
    $lateral = (int) round($W * $f['lateral']);
    $latime  = $W - 2 * $lateral;
    $sus     = (int) round($H * $f['sus']);
    $jos     = (int) round($H * $f['jos']);
    $spatiu  = $H - $sus - $jos;
    $ales = null;
    for ($pt = $f['max']; $pt >= $f['min']; $pt--) {
        $em     = vi_em($pt, $fText);
        $lh     = $em * 1.42;
        $ptRef  = max(12, (int) round($pt * 0.62), (int) round(($pt + $f['max']) / 2 * 0.5));
        $emRef  = vi_em($ptRef, $fBold);
        // eticheta scade mai incet decat versetul, sa nu ajunga prea mica
        $ptEt   = max(10, (int) round(($pt + $f['max']) / 2 * 0.42));
        $emEt   = vi_em($ptEt, $fSub);
        // Partea de deasupra versetului: eticheta, golul mic, referinta,
        // golul pana la verset
        $susEt  = $emEt * 0.7 + $emRef * 0.5 + $emRef * 0.7 + $em * 0.5;
        $randuri = vi_randuri($text, $pt, $fText, $latime);
        $inalt  = $susEt + count($randuri) * $lh;
        $ales = compact('pt', 'em', 'lh', 'ptRef', 'emRef', 'ptEt', 'emEt', 'susEt', 'randuri', 'inalt');
        if ($inalt <= $spatiu) break;
    }
    extract($ales);

    if ($inalt > $spatiu) {
        // Nici la fontul minim nu incape: pastram randurile care incap, iar
        // ultimul se termina cu „…”
        $randuri = array_slice($randuri, 0, max(1, (int) floor(($spatiu - $susEt) / $lh)));
        $ultim = preg_replace('/[\s,;:.”]+$/u', '', array_pop($randuri));
        while (strpos($ultim, ' ') !== false && vi_latime($pt, $fText, $ultim . '…') > $latime) {
            $ultim = rtrim(substr($ultim, 0, strrpos($ultim, ' ')), ' ,;:.');
        }
        $randuri[] = $ultim . '…';
        $inalt = $susEt + count($randuri) * $lh;
    } else {
        // Randuri cam egale: cea mai ingusta latime cu acelasi numar de
        // randuri (fara un ultim rand cu un singur cuvant)
        for ($l = $latime - 10; $l > $latime * 0.55; $l -= 10) {
            $proba = vi_randuri($text, $pt, $fText, $l);
            if (count($proba) > count($randuri)) break;
            $randuri = $proba;
        }
    }

    // 4. Eticheta, referinta si versetul, aliniate la stanga. Blocul de
    //    text (cat randul cel mai lung) sta la mijlocul pozei, pe ambele
    //    directii.
    $latBloc = vi_latime($ptRef, $fBold, $ref);
    foreach ($randuri as $rand) $latBloc = max($latBloc, vi_latime($pt, $fText, $rand));
    $stanga = ($W - min($latBloc, $latime)) / 2;
    $y = $sus + ($spatiu - $inalt) / 2;
    $pasUmbra = max(1, (int) round($em * 0.04));
    $bazaEt = $y + $emEt * 0.7;
    vi_scrie($im, $ptEt, $fSub, $eticheta, $stanga, (int) round($bazaEt), $alb, $umbra,
        max(1, (int) round($emEt * 0.05)));
    $bazaRef = $bazaEt + $emRef * 0.5 + $emRef * 0.7;
    vi_scrie($im, $ptRef, $fBold, $ref, $stanga, (int) round($bazaRef), $alb, $umbra, $pasUmbra);
    $y += $susEt;
    foreach ($randuri as $i => $rand) {
        $baza = (int) round($y + $i * $lh + $lh * 0.75);
        vi_scrie($im, $pt, $fText, $rand, $stanga, $baza, $alb, $umbra, $pasUmbra);
    }

    // 5. Adresa site-ului, mica, jos
    $ptSite = max(11, (int) round($f['max'] * 0.38));
    $bazaSite = (int) round($H - $jos / 2 + vi_em($ptSite, $fText) * 0.35);
    vi_scrie_centrat($im, $ptSite, $fText, $IMG['site'], $W, $bazaSite, $palid, null, 0);

    return $im;
}

$IMG['im'] = vi_deseneaza($IMG);
imageinterlace($IMG['im'], true);

// ── Salvare in cache si trimitere ───────────────────────────────────────
if (!is_dir($IMG['dir_cache'])) @mkdir($IMG['dir_cache'], 0755, true);
$IMG['tmp'] = $IMG['fisier'] . '.' . getmypid() . '.tmp';
if (@imagejpeg($IMG['im'], $IMG['tmp'], $IMG['f']['calitate']) && @rename($IMG['tmp'], $IMG['fisier'])) {
    imagedestroy($IMG['im']);
    // Pozele mai vechi de $IMG['pastreaza'] zile se sterg
    foreach (glob($IMG['dir_cache'] . '/*.jpg') ?: [] as $vechi) {
        if (filemtime($vechi) < time() - $IMG['pastreaza'] * 86400) @unlink($vechi);
    }
    vi_trimite($IMG['fisier'], $IMG['maxAge']);
}

// Cache-ul nu se poate scrie: poza se trimite direct
@unlink($IMG['tmp']);
header('Content-Type: image/jpeg');
header('Cache-Control: public, max-age=' . $IMG['maxAge']);
imagejpeg($IMG['im'], null, $IMG['f']['calitate']);
