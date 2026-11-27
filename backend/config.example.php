<?php
declare(strict_types=1);

// Copy outside public_html and replace every placeholder. Never deploy this example as a live config.
return [
    'database_path' => '/absolute/private/path/.gatefive-data/platform.sqlite',
    'public_root' => '/absolute/path/to/public_html/gatefive',
    'site_origin' => 'https://dawnoftalos.com',
    'base_path' => '/gatefive-api',
    'session_name' => 'gatefive_observatory',
    'message_retention_days' => 90,
];
