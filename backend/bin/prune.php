<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__) . '/src/bootstrap.php';
$days = gate_config()['message_retention_days'];
$cutoff = gmdate('Y-m-d H:i:s', time() - $days * 86400);
$db = gate_db();
$db->exec('BEGIN IMMEDIATE');
try {
    $counts = [];
    foreach ([
        'relay_messages' => 'content',
        'response_drafts' => 'content',
        'message_translations' => 'decoded_text',
        'message_revisions' => 'replacement_text',
    ] as $table => $field) {
        $replacement = in_array($table, ['relay_messages','response_drafts'], true) ? '[removed after 90 days]' : null;
        $query = $db->prepare("UPDATE {$table} SET {$field}=?,redacted_at=datetime('now') WHERE created_at < ? AND redacted_at IS NULL");
        $query->execute([$replacement, $cutoff]);
        $counts[$table] = $query->rowCount();
    }
    $query = $db->prepare("UPDATE message_translations SET interpretation=NULL WHERE redacted_at IS NOT NULL AND created_at < ?");
    $query->execute([$cutoff]);
    $db->commit();
} catch (Throwable $error) {
    if ($db->inTransaction()) $db->rollBack();
    throw $error;
}
$db->exec('PRAGMA wal_checkpoint(TRUNCATE)');
$db->exec('VACUUM');
fwrite(STDOUT, 'Pruned private text older than ' . $days . ' days: ' . json_encode($counts, JSON_UNESCAPED_SLASHES) . "\n");
