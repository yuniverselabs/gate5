<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__) . '/src/bootstrap.php';
$db = gate_db();
foreach (['relay_messages','message_translations','response_drafts','message_revisions'] as $table) {
    $db->exec("UPDATE {$table} SET created_at=datetime('now','-91 days')");
}
