<?php
declare(strict_types=1);

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
if (is_string($path) && str_starts_with($path, '/gatefive/gallery/')) require dirname(__DIR__) . '/public-gallery/index.php';
else require dirname(__DIR__) . '/public/index.php';
