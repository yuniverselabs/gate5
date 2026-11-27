<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function gallery_escape(mixed $value): string { return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function gallery_start(string $title, string $description, string $canonical, string $image): void
{
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-cache');
    header('X-Content-Type-Options: nosniff');
    $root = gate_config()['public_root'];
    $home = @file_get_contents($root . '/index.html');
    preg_match('#href="(/gatefive/_next/static/css/[^"?]+\.css)"#', is_string($home) ? $home : '', $match);
    $css = $match[1] ?? '';
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>' . gallery_escape($title) . '</title><meta name="description" content="' . gallery_escape($description) . '">';
    echo '<link rel="canonical" href="' . gallery_escape($canonical) . '">';
    echo '<meta property="og:type" content="website"><meta property="og:title" content="' . gallery_escape($title) . '"><meta property="og:description" content="' . gallery_escape($description) . '"><meta property="og:image" content="' . gallery_escape($image) . '">';
    if ($css !== '') echo '<link rel="stylesheet" href="' . gallery_escape($css) . '">';
    echo '<style>body{margin:0;background:#121918;color:#f5f0e8;font-family:system-ui,sans-serif}a{color:#efdab9}main{max-width:1400px;margin:auto;padding:55px 21px 100px}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:clamp(50px,8vw,105px);letter-spacing:-.05em;margin:20px 0}p{line-height:1.6}.eyebrow{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#adc7bc}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:21px;margin-top:50px}.card{display:block;border:1px solid #526b60;padding:13px;text-decoration:none}.card img{display:block;width:100%;aspect-ratio:1.25;object-fit:cover}.card h2{font-size:24px;margin:18px 0 8px}.card p{color:#c6d6ca}.filters,.pages{display:flex;flex-wrap:wrap;gap:18px;margin:30px 0}.detail{max-width:1000px}.detail img{display:block;max-width:100%;height:auto;margin:35px 0;border:1px solid #526b60}.empty{padding:70px 24px;border:1px solid #526b60;background:#1b2923}@media(max-width:1000px){.grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:700px){.grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:480px){.grid{grid-template-columns:1fr}}</style></head><body><main><nav aria-label="Breadcrumb"><a href="/gatefive/">The Span Between</a> / <a href="/gatefive/gallery/">Gallery</a></nav>';
}

function gallery_end(): never { echo '</main></body></html>'; exit; }

function gate_gallery_page(): void
{
    try {
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' && ($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') { http_response_code(405); exit; }
        $path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
        $prefix = '/gatefive/gallery/';
        if (!is_string($path) || !str_starts_with($path, $prefix)) { http_response_code(404); exit; }
        $tail = trim(substr($path, strlen($prefix)), '/');
        if ($tail === 'sitemap.xml') {
            header('Content-Type: application/xml; charset=utf-8');
            header('Cache-Control: no-cache');
            $items = gate_db()->query("SELECT slug,published_at FROM gallery_artworks WHERE status='published' AND visibility='public' ORDER BY published_at DESC,id DESC LIMIT 10000")->fetchAll();
            echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
            foreach ($items as $item) echo '<url><loc>' . gallery_escape(gate_config()['site_origin'] . $prefix . $item['slug'] . '/') . '</loc><lastmod>' . gallery_escape(substr($item['published_at'], 0, 10)) . '</lastmod></url>';
            echo '</urlset>';
            exit;
        }
        if ($tail !== '') {
            if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $tail)) { http_response_code(404); exit; }
            $query = gate_db()->prepare("SELECT slug,title,description,installation,image_path,alt_text,method_summary,published_at FROM gallery_artworks WHERE slug=? AND status='published' AND visibility='public'");
            $query->execute([$tail]);
            $item = $query->fetch();
            if (!$item) { http_response_code(404); header('X-Robots-Tag: noindex'); exit('Artwork not found.'); }
            gallery_start($item['title'] . ' — The Gallery', $item['description'], gate_config()['site_origin'] . $prefix . $tail . '/', gate_config()['site_origin'] . $item['image_path']);
            $structured = ['@context' => 'https://schema.org', '@type' => 'VisualArtwork', 'name' => $item['title'], 'description' => $item['description'], 'image' => gate_config()['site_origin'] . $item['image_path'], 'url' => gate_config()['site_origin'] . $prefix . $tail . '/', 'datePublished' => substr($item['published_at'], 0, 10), 'artMedium' => $item['method_summary']];
            echo '<script type="application/ld+json">' . str_replace('<', '\\u003c', json_encode($structured, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)) . '</script>';
            echo '<article class="detail"><p class="eyebrow">' . gallery_escape($item['installation']) . ' · Published ' . gallery_escape(substr($item['published_at'], 0, 10)) . '</p><h1>' . gallery_escape($item['title']) . '</h1><p>' . gallery_escape($item['description']) . '</p><img src="' . gallery_escape($item['image_path']) . '" alt="' . gallery_escape($item['alt_text']) . '"><h2>How it was made</h2><p>' . gallery_escape($item['method_summary']) . '</p><p><a href="/gatefive/gallery/">Return to the Gallery</a></p></article>';
            gallery_end();
        }
        $raw = $_GET['page'] ?? '1';
        $filter = $_GET['installation'] ?? 'all';
        if (!is_string($raw) || !preg_match('/^[1-9][0-9]{0,5}$/', $raw) || !is_string($filter) || !in_array($filter, ['all','gate-five','other-shore'], true)) { http_response_code(400); header('X-Robots-Tag: noindex'); exit('Invalid gallery page.'); }
        $page = (int) $raw;
        $where = "status='published' AND visibility='public'" . ($filter === 'all' ? '' : ' AND installation=?');
        $params = $filter === 'all' ? [] : [$filter];
        $count = gate_db()->prepare('SELECT COUNT(*) FROM gallery_artworks WHERE ' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $pages = max(1, (int) ceil($total / 24));
        if ($page > $pages) { http_response_code(404); header('X-Robots-Tag: noindex'); exit('Gallery page not found.'); }
        $query = gate_db()->prepare('SELECT slug,title,description,installation,thumbnail_path,alt_text,published_at FROM gallery_artworks WHERE ' . $where . ' ORDER BY published_at DESC,id DESC LIMIT 24 OFFSET ?');
        $index = 1;
        foreach ($params as $param) $query->bindValue($index++, $param, PDO::PARAM_STR);
        $query->bindValue($index, ($page - 1) * 24, PDO::PARAM_INT);
        $query->execute();
        $items = $query->fetchAll();
        $queryString = ($page > 1 || $filter !== 'all') ? '?' . http_build_query(array_filter(['page' => $page, 'installation' => $filter === 'all' ? null : $filter])) : '';
        gallery_start('The Gallery — The Span Between', 'Curated, explicitly approved generative artworks from Gate Five and The Other Shore.', gate_config()['site_origin'] . $prefix . $queryString, gate_config()['site_origin'] . '/gatefive/social-card.png');
        echo '<p class="eyebrow">Public collection · ' . $total . ' works</p><h1>The Gallery</h1><p>Structures left behind by questions, decisions, and encounters.</p>';
        echo '<nav class="filters" aria-label="Filter artworks"><a href="/gatefive/gallery/">All artworks</a><a href="?installation=gate-five">Gate Five</a><a href="?installation=other-shore">The Other Shore</a></nav>';
        if (!$items) echo '<section class="empty"><h2>The collection has not begun.</h2><p>The first structures are still taking shape. Completed private artwork is never published automatically.</p></section>';
        else {
            echo '<div class="grid">';
            foreach ($items as $item) {
                echo '<a class="card" href="/gatefive/gallery/' . gallery_escape($item['slug']) . '/"><img loading="lazy" src="' . gallery_escape($item['thumbnail_path']) . '" alt="' . gallery_escape($item['alt_text']) . '"><h2>' . gallery_escape($item['title']) . '</h2><p>' . gallery_escape($item['installation']) . ' · ' . gallery_escape(substr($item['published_at'], 0, 10)) . '</p></a>';
            }
            echo '</div>';
        }
        if ($pages > 1) {
            echo '<nav class="pages" aria-label="Gallery pages">';
            for ($number = 1; $number <= $pages; $number++) {
                $href = '?' . http_build_query(array_filter(['page' => $number, 'installation' => $filter === 'all' ? null : $filter]));
                echo '<a ' . ($number === $page ? 'aria-current="page" ' : '') . 'href="' . gallery_escape($href) . '">' . $number . '</a>';
            }
            echo '</nav>';
        }
        gallery_end();
    } catch (Throwable $error) {
        error_log('Gate Five gallery error: ' . get_class($error));
        http_response_code(503);
        header('Cache-Control: no-store');
        exit('Gallery temporarily unavailable.');
    }
}
