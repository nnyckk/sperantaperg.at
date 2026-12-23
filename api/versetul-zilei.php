<?php
/**
 * Versetul zilei pentru prima pagina (assets/js/versetul-zilei.js).
 *
 * - CE verset e azi: de la YouVersion (GET /v1/verse-of-the-days/{ziua din an}
 *   -> { passage_id: "COL.4.2" }), cerut de aici, de pe server: browserul
 *   vizitatorului nu contacteaza alt site, iar cheia nu ajunge in pagina.
 * - TEXTUL: din Biblia Cornilescu pastrata la noi, in api/biblie/{CARTE}.json
 *   (o carte pe fisier, codurile USFM ale YouVersion: GEN, PSA, JHN ...).
 *   YouVersion nu are inca nicio Biblie in romana pentru cheia noastra.
 *
 * Config in api/config.local.php (nu e pe GitHub):
 *   'youversion_key' => cheia aplicatiei (App Key) de pe platform.youversion.com
 *
 * Parametru optional ?zi=YYYY-MM-DD: versetul unei zile trecute, pentru
 * sagetile ‹ › si swipe, cel mult ZILE_IN_URMA zile in urma. Fara el: azi.
 *
 * Referinta zilei (ex. COL.4.2) se pastreaza intr-un fisier pe zi, in
 * api/cache/, ca YouVersion sa fie intrebat o singura data pe zi.
 *
 * Inclus din alt script PHP cu VZ_INTERN definit (api/versetul-imagine.php,
 * poza versetului): nu trimite nimic, ci intoarce raspunsul ca array
 * ($verset = require ...), iar erorile devin RuntimeException.
 */

$configFile = __DIR__ . '/config.local.php';
$cfg = is_file($configFile) ? require $configFile : [];
$KEY = $cfg['youversion_key'] ?? '';

$API          = 'https://api.youversion.com/v1';
$ZILE_IN_URMA = 5;
$TZ           = new DateTimeZone('Europe/Vienna');
$BIBLIE_DIR   = __DIR__ . '/biblie';
// Cornilescu pe bible.com, pentru `link` (versetul pe YouVersion)
$BIBLE_COM_ID = 191;
$BIBLE_COM_AB = 'VDC';

if (!defined('VZ_INTERN')) header('Content-Type: application/json; charset=utf-8');

function raspunde_eroare($cod, $mesaj, $retryAfter = 0) {
    if (defined('VZ_INTERN')) throw new RuntimeException($mesaj, $cod);
    http_response_code($cod);
    header('Cache-Control: no-store');
    if ($retryAfter > 0) header('Retry-After: ' . $retryAfter);
    echo json_encode(['eroare' => $mesaj], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($KEY === '') raspunde_eroare(503, 'Lipseste cheia YouVersion');

/** GET catre YouVersion. Intoarce [cod HTTP, body decodat, retry-after]. */
function yv_get($path) {
    global $API, $KEY;
    $headere = [];
    $cerute  = ['X-YVP-App-Key: ' . $KEY, 'Accept: application/json'];
    if (function_exists('curl_init')) {
        $ch = curl_init($API . $path);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_HTTPHEADER     => $cerute,
            CURLOPT_HEADERFUNCTION => function ($ch, $linie) use (&$headere) {
                $p = explode(':', $linie, 2);
                if (count($p) === 2) $headere[strtolower(trim($p[0]))] = trim($p[1]);
                return strlen($linie);
            },
        ]);
        $body = curl_exec($ch);
        $cod  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    } else {
        $ctx = stream_context_create(['http' => [
            'header' => implode("\r\n", $cerute), 'timeout' => 10, 'ignore_errors' => true,
        ]]);
        $body = @file_get_contents($API . $path, false, $ctx);
        $cod  = 0;
        foreach ($http_response_header ?? [] as $linie) {
            if (preg_match('#^HTTP/\S+\s+(\d+)#', $linie, $m)) { $cod = (int) $m[1]; $headere = []; continue; }
            $p = explode(':', $linie, 2);
            if (count($p) === 2) $headere[strtolower(trim($p[0]))] = trim($p[1]);
        }
    }
    $retry = (int) ($headere['retry-after'] ?? 0);
    $date  = $cod === 200 ? json_decode((string) $body, true) : null;
    return [$cod, $date, $retry];
}

$acum = time();
$azi  = (new DateTime('now', $TZ))->format('Y-m-d');

// Ziua ceruta: azi sau una din ultimele $ZILE_IN_URMA zile, altfel eroare.
$zi = $_GET['zi'] ?? $azi;
$ziData = preg_match('/^\d{4}-\d{2}-\d{2}$/', $zi) ? DateTime::createFromFormat('!Y-m-d', $zi, $TZ) : false;
$primaZi = (new DateTime('today', $TZ))->modify("-{$ZILE_IN_URMA} days");
if (!$ziData || $ziData->format('Y-m-d') !== $zi || $ziData > new DateTime('today', $TZ) || $ziData < $primaZi) {
    raspunde_eroare(400, 'Zi invalida');
}
$eAzi = $zi === $azi;

// Un fisier de cache pe zi; cele mai vechi decat limita se sterg.
$CACHE_FILE = __DIR__ . '/cache/versetul-zilei-' . $zi . '.json';
foreach (glob(__DIR__ . '/cache/versetul-zilei-*.json') ?: [] as $vechi) {
    if (preg_match('/(\d{4}-\d{2}-\d{2})\.json$/', $vechi, $m) && $m[1] < $primaZi->format('Y-m-d')) @unlink($vechi);
}
$cache = is_file($CACHE_FILE) ? json_decode((string) file_get_contents($CACHE_FILE), true) : null;
if (!is_array($cache) || ($cache['zi'] ?? '') !== $zi) $cache = ['zi' => $zi];

function salveaza_cache($cache) {
    global $CACHE_FILE;
    if (!is_dir(dirname($CACHE_FILE))) @mkdir(dirname($CACHE_FILE), 0755, true);
    @file_put_contents($CACHE_FILE, json_encode($cache, JSON_UNESCAPED_UNICODE), LOCK_EX);
}

// 1. Referinta zilei (ex. COL.4.2 sau ISA.43.18-19), de la YouVersion.
if (empty($cache['passage_id'])) {
    // YouVersion ne-a cerut sa asteptam (429): nu insistam pana atunci.
    if (($cache['asteapta_pana'] ?? 0) > $acum) {
        raspunde_eroare(503, 'YouVersion: prea multe cereri', $cache['asteapta_pana'] - $acum);
    }
    $ziua = (int) $ziData->format('z') + 1; // 1 ianuarie = 1
    list($cod, $vod, $retry) = yv_get('/verse-of-the-days/' . $ziua);
    if ($cod === 429) {
        $cache['asteapta_pana'] = $acum + max(60, $retry);
        salveaza_cache($cache);
        raspunde_eroare(503, 'YouVersion: prea multe cereri', max(60, $retry));
    }
    if ($cod !== 200 || empty($vod['passage_id'])) raspunde_eroare(502, 'YouVersion a raspuns cu ' . $cod);
    $cache = ['zi' => $zi, 'passage_id' => (string) $vod['passage_id']];
    salveaza_cache($cache);
}

// 2. Textul, din Biblia noastra. Forme primite: CARTE.cap.v sau CARTE.cap.v-v2
if (!preg_match('/^([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)(?:-(\d+))?$/', $cache['passage_id'], $m)) {
    raspunde_eroare(500, 'Referinta necunoscuta: ' . $cache['passage_id']);
}
list(, $carte, $cap, $v1) = $m;
$cap = (int) $cap; $v1 = (int) $v1;
$v2  = isset($m[4]) && $m[4] !== '' ? (int) $m[4] : $v1;

$fisier = $BIBLIE_DIR . '/' . $carte . '.json';
$biblie = is_file($fisier) ? json_decode((string) file_get_contents($fisier), true) : null;
$versete = [];
for ($v = $v1; $v <= $v2; $v++) {
    $t = $biblie['capitole'][$cap - 1][$v - 1] ?? null;
    if ($t === null) raspunde_eroare(500, 'Versetul lipseste: ' . $cache['passage_id']);
    $versete[] = $t;
}
// Un verset poate incepe cu litera mica (continua fraza de dinainte);
// afisat singur, incepe cu majuscula.
$text = implode(' ', $versete);
if (function_exists('mb_strtoupper')) $text = mb_strtoupper(mb_substr($text, 0, 1)) . mb_substr($text, 1);

$referinta = ($carte === 'PSA' ? 'Psalmul' : $biblie['nume']) . ' ' . $cap . ':' . $v1 . ($v2 !== $v1 ? '-' . $v2 : '');
$bibleCom  = 'https://www.bible.com/bible/' . $BIBLE_COM_ID . '/';

$raspuns = [
    'data'         => $zi,
    'referinta'    => $referinta,
    'text'         => $text,
    'versiune'     => $BIBLE_COM_AB,
    'copyright'    => '', // fara atribuire afisata sub verset (gol = ascuns)
    'link'         => $bibleCom . rawurlencode($cache['passage_id']) . '.' . $BIBLE_COM_AB,
    // „Citeste capitolul”: cititorul nostru (/biblia), cu versetul evidentiat
    'link_capitol' => '/biblia?c=' . $carte . '.' . $cap . '&v=' . $v1 . ($v2 !== $v1 ? '-' . $v2 : ''),
];

if (defined('VZ_INTERN')) return $raspuns;

// Browserul poate refolosi raspunsul: cel de azi 10 minute (dar nu peste
// miezul noptii), al zilelor trecute o ora (nu se mai schimba).
$miezNopt = (new DateTime('tomorrow', $TZ))->getTimestamp();
$maxAge = $eAzi ? max(0, min(600, $miezNopt - $acum)) : 3600;
header('Cache-Control: public, max-age=' . $maxAge);
echo json_encode($raspuns, JSON_UNESCAPED_UNICODE);
