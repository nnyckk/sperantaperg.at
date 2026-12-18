<?php
/**
 * Sitemap-ul siteului, facut la fiecare cerere: /sitemap.xml ajunge aici
 * (regula din .htaccess). Paginile fixe sunt in lista de mai jos, iar
 * articolele se iau singure din noutati/noutati.json. O stire noua apare deci
 * in sitemap fara sa umbli aici.
 *
 * lastmod: la pagini, data ultimei modificari a fisierului .html; la
 * articole, "data" din noutati.json; la /noutati, cea mai noua dintre ele.
 *
 * O pagina noua in site: adaug-o in $PAGINI.
 */

$SITE      = 'https://sperantaperg.at';
$JSON_FILE = __DIR__ . '/noutati/noutati.json';

// adresa => [fisierul paginii, prioritate]
$PAGINI = [
    '/'                => ['index.html',           '1.0'],
    '/sunt-nou'        => ['sunt-nou.html',        '0.9'],
    '/noutati/'        => ['noutati.html',         '0.8'],
    '/ce-credem'       => ['ce-credem.html',       '0.8'],
    '/echipa-speranta' => ['echipa-speranta.html', '0.8'],
    '/hopeyouth'       => ['hopeyouth.html',       '0.8'],
    '/kids'            => ['kids.html',            '0.8'],
    '/daruieste'       => ['daruieste.html',       '0.8'],
    '/biblia'          => ['biblia.html',          '0.7'],
    '/plan-de-citire'  => ['plan-de-citire.html',  '0.7'],
    '/impressum'       => ['impressum.html',       '0.3'],
    '/data-consent'    => ['data-consent.html',    '0.3'],
];

function e($s) {
    return htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

$articole = is_file($JSON_FILE) ? json_decode(file_get_contents($JSON_FILE), true) : null;
if (!is_array($articole)) $articole = [];

// Data unui articol ("2026-12-12"), sau null daca lipseste ori e scrisa altfel.
function data_articol($art) {
    $d = (string) ($art['data'] ?? '');
    return preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) ? $d : null;
}

$urls = [];
foreach ($PAGINI as $adresa => [$fisier, $prioritate]) {
    $cale = __DIR__ . '/' . $fisier;
    if (!is_file($cale)) continue;
    $lastmod = date('Y-m-d', filemtime($cale));
    if ($adresa === '/noutati/') {
        // Lista de noutati se schimba cand apare un articol nou.
        foreach ($articole as $art) {
            $d = data_articol($art);
            if ($d && $d > $lastmod) $lastmod = $d;
        }
    }
    $urls[] = [$SITE . $adresa, $lastmod, $prioritate];
}

// Articolele, cele mai noi primele. Aceeasi adresa ca in canonical-ul
// din noutati/articol.php, ca Google sa nu le vada de doua ori.
usort($articole, function ($a, $b) {
    return strcmp((string) ($b['data'] ?? ''), (string) ($a['data'] ?? ''));
});
foreach ($articole as $art) {
    $id = (int) ($art['id'] ?? 0);
    if ($id <= 0) continue;
    $urls[] = [$SITE . '/articol.html?id=' . $id, data_articol($art), '0.6'];
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as [$loc, $lastmod, $prioritate]) {
    echo "  <url>\n";
    echo '    <loc>' . e($loc) . "</loc>\n";
    if ($lastmod) echo '    <lastmod>' . $lastmod . "</lastmod>\n";
    echo '    <priority>' . $prioritate . "</priority>\n";
    echo "  </url>\n";
}
echo "</urlset>\n";
