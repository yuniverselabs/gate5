<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__) . '/src/bootstrap.php';
$db = gate_db();
$db->exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
foreach (glob(dirname(__DIR__) . '/migrations/*.sql') ?: [] as $path) {
    $version = basename($path, '.sql');
    $query = $db->prepare('SELECT 1 FROM schema_migrations WHERE version=?');
    $query->execute([$version]);
    if ($query->fetchColumn()) continue;
    $sql = file_get_contents($path);
    if (!is_string($sql)) throw new RuntimeException('Migration could not be read.');
    $db->exec($sql);
    $db->prepare('INSERT INTO schema_migrations (version) VALUES (?)')->execute([$version]);
    fwrite(STDOUT, "Applied {$version}\n");
}
