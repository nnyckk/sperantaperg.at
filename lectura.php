<?php
/**
 * Pagina linkului trimis cu „Distribuie” la lectura de azi din planul de
 * citire (https://sperantaperg.at/lectura/2027-02-06, prin .htaccess, vezi
 * assets/js/plan-de-citire.js). Cine il deschide ajunge imediat la textul
 * zilei, /plan-de-citire?zi=02-06.
 *
 * Aici sunt doar etichetele pentru previzualizarea din WhatsApp, Facebook
 * etc.: pasajul („Leviticul 12–13”), ziua si poza cu Biblia. Ziua, cu tot cu
 * an, e in adresa: WhatsApp tine minte previzualizarea pe adresa.
 *
 * O zi care nu e in plan (gresita, din viitor, de dinainte de 1 ianuarie 2027
 * sau 29 februarie) duce la plan.
 */

$TZ  = new DateTimeZone('Europe/Vienna');
$azi = (new DateTime('now', $TZ))->format('Y-m-d');
$zi  = isset($_GET['zi']) ? (string) $_GET['zi'] : '';
$d   = preg_match('/^\d{4}-\d{2}-\d{2}$/', $zi) ? DateTime::createFromFormat('!Y-m-d', $zi, $TZ) : false;

// „Leviticul 12–13”, „Psalmul 119”, „Tit 1–3, Filimon”: la fel ca pasaj() din
// biblia-plan.js
function pasajul($bucati) {
    $scrise = [];
    foreach ($bucati as $b) {
        list($cod, $de, $pana) = $b;
        $carte = json_decode((string) @file_get_contents(__DIR__ . '/api/biblie/' . $cod . '.json'), true);
        if (!is_array($carte)) return '';
        if ($pana !== $de) $scrise[] = $carte['nume'] . ' ' . $de . '–' . $pana;
        elseif (count($carte['capitole']) === 1) $scrise[] = $carte['nume'];
        else $scrise[] = ($cod === 'PSA' ? 'Psalmul' : $carte['nume']) . ' ' . $de;
    }
    return implode(', ', $scrise);
}

$pasaj = '';
if ($d && $d->format('Y-m-d') === $zi && $zi >= '2027-01-01' && $zi <= $azi && $d->format('m-d') !== '02-29') {
    // A cata lectura: ziua din an, fara 29 februarie
    $nr = (int) $d->format('z');
    if ($d->format('L') === '1' && $nr > 59) $nr--;
    $plan = json_decode((string) @file_get_contents(__DIR__ . '/api/biblie/plan-un-an.json'), true);
    if (isset($plan[$nr])) $pasaj = pasajul($plan[$nr]['c']);
}

if ($pasaj !== '') {
    $luni = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie',
             'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
    $titlu     = $pasaj;
    $descriere = $d->format('j') . ' ' . $luni[(int) $d->format('n') - 1]
        . ' · Plan de citire a Bibliei ' . $d->format('Y');
    $url       = 'https://sperantaperg.at/lectura/' . $zi;
    // O zi dintr-un an incheiat are anul in adresa
    $an        = substr($zi, 0, 4);
    $tinta     = '/plan-de-citire?' . ($an < substr($azi, 0, 4) ? 'an=' . $an . '&' : '') . 'zi=' . substr($zi, 5);
} else {
    $titlu     = 'Planul de citire';
    $descriere = 'Biserica Speranța Perg';
    $url       = 'https://sperantaperg.at/plan-de-citire';
    $tinta     = '/plan-de-citire';
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
?><!DOCTYPE html>
<html lang="ro">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title><?= htmlspecialchars($titlu) ?> - Biserica Speranța Perg</title>
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#08141b" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Biserica Speranța Perg" />
    <meta property="og:locale" content="ro_RO" />
    <meta property="og:url" content="<?= htmlspecialchars($url) ?>" />
    <meta property="og:title" content="<?= htmlspecialchars($titlu) ?>" />
    <meta property="og:description" content="<?= htmlspecialchars($descriere) ?>" />
    <meta property="og:image" content="https://sperantaperg.at/assets/img/og/biblia.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>location.replace(<?= json_encode($tinta) ?>);</script>
    <style>
      body { margin: 0; padding: 2rem; font-family: sans-serif; color: #f4f5f8; background: #08141b; }
      a { color: inherit; }
    </style>
  </head>
  <body>
    <p><a href="<?= htmlspecialchars($tinta) ?>"><?= htmlspecialchars($titlu) ?></a></p>
  </body>
</html>
