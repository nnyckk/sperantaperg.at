<?php
/**
 * Pagina linkului trimis cu „Distribuie” la versetul zilei
 * (https://sperantaperg.at/verset/2026-12-18, prin .htaccess; si cele vechi,
 * /versetul-zilei?zi=2026-12-18, vezi assets/js/versetul-zilei.js). Cine il deschide ajunge imediat la versetul
 * zilei de pe prima pagina, la ziua trimisa (/?zi=...#versetul-zilei).
 *
 * Aici sunt doar etichetele pentru previzualizarea din WhatsApp, Facebook
 * etc.: poza zilei cu versetul, in picioare (api/versetul-imagine.php, prin
 * adresa /versetul-zilei/2026-12-18-portret.jpg), aceeasi ca la „Descarca
 * poza”. Daca WhatsApp o taie prea mult, se poate pune varianta lata
 * (/versetul-zilei/2026-12-18.jpg, 1200x630). Ziua e in adresa, ca fiecare zi sa aiba
 * linkul ei: WhatsApp tine minte previzualizarea pe adresa.
 *
 * og:url trebuie sa ramana adresa asta (/verset/ cu ziua), altfel Facebook
 * ia previzualizarea primei pagini, cu alta poza. Anul ramane in adresa, ca
 * 18 decembrie de anul viitor sa nu primeasca previzualizarea de acum.
 */

$TZ  = new DateTimeZone('Europe/Vienna');
$azi = (new DateTime('now', $TZ))->format('Y-m-d');
$zi  = isset($_GET['zi']) ? (string) $_GET['zi'] : $azi;
$d   = preg_match('/^\d{4}-\d{2}-\d{2}$/', $zi) ? DateTime::createFromFormat('!Y-m-d', $zi, $TZ) : false;
if (!$d || $d->format('Y-m-d') !== $zi || $zi > $azi) {
    $zi = $azi;
    $d  = DateTime::createFromFormat('!Y-m-d', $zi, $TZ);
}

$luni = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie',
         'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
$data  = (int) $d->format('j') . ' ' . $luni[(int) $d->format('n') - 1];
$titlu = 'Versetul zilei · ' . $data;
$url   = 'https://sperantaperg.at/verset/' . $zi;
$poza  = 'https://sperantaperg.at/versetul-zilei/' . $zi . '-portret.jpg';
// Prima pagina deschide ziua trimisa (assets/js/versetul-zilei.js citeste
// ?zi=); pentru azi nu e nevoie de ea in adresa
$tinta = ($zi === $azi ? '/' : '/?zi=' . $zi) . '#versetul-zilei';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=3600');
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
    <meta property="og:description" content="Biserica Speranța Perg" />
    <meta property="og:image" content="<?= htmlspecialchars($poza) ?>" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1350" />
    <meta property="og:image:height" content="1920" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>location.replace(<?= json_encode($tinta) ?>);</script>
    <style>
      body { margin: 0; padding: 2rem; font-family: sans-serif; color: #f4f5f8; background: #08141b; }
      a { color: inherit; }
    </style>
  </head>
  <body>
    <p><a href="<?= htmlspecialchars($tinta) ?>">Versetul zilei e pe prima pagină.</a></p>
  </body>
</html>
