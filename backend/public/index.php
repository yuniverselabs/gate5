<?php
declare(strict_types=1);

$backendRoot = getenv('GATEFIVE_BACKEND_ROOT') ?: dirname(__DIR__, 2) . '/.gatefive-backend';
if (!is_string($backendRoot) || !is_file($backendRoot . '/src/app.php')) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo '{"error":"Service unavailable."}';
    exit;
}
require $backendRoot . '/src/app.php';
gate_dispatch();
