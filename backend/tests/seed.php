<?php
declare(strict_types=1);

require dirname(__DIR__) . '/src/bootstrap.php';
$db = gate_db();
foreach ([['owner','owner'], ['viewer','viewer'], ['curator','curator']] as [$username, $role]) {
    $query = $db->prepare('INSERT INTO observatory_members (id,username,password_hash,role,can_approve) VALUES (?,?,?,?,0)');
    $query->execute([gate_id(), $username, password_hash('test-password-long-enough', PASSWORD_DEFAULT), $role]);
}
