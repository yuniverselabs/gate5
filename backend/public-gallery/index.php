<?php
declare(strict_types=1);

$backendRoot = getenv('GATEFIVE_BACKEND_ROOT') ?: dirname(__DIR__, 3) . '/.gatefive-backend';
if (!is_string($backendRoot) || !is_file($backendRoot . '/src/gallery-page.php')) {
    http_response_code(503);
    exit('Gallery temporarily unavailable.');
}
require $backendRoot . '/src/gallery-page.php';
gate_gallery_page();
