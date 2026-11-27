<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__) . '/src/bootstrap.php';
$username = $argv[1] ?? '';
if (!is_string($username) || !preg_match('/^[A-Za-z0-9._-]{3,80}$/', $username)) {
    fwrite(STDERR, "Usage: php backend/bin/create-owner.php <username>\n");
    exit(1);
}
fwrite(STDOUT, 'New owner password (16+ characters): ');
$password = trim((string) fgets(STDIN), "\r\n");
if (strlen($password) < 16 || strlen($password) > 256) {
    fwrite(STDERR, "Password length must be 16–256 characters.\n");
    exit(1);
}
fwrite(STDOUT, 'Repeat password: ');
$repeat = trim((string) fgets(STDIN), "\r\n");
if (!hash_equals($password, $repeat)) {
    fwrite(STDERR, "Passwords do not match.\n");
    exit(1);
}
$hash = password_hash($password, PASSWORD_DEFAULT);
$query = gate_db()->prepare("INSERT INTO observatory_members (id,username,password_hash,role,can_approve) VALUES (?,?,?,'owner',1)");
$query->execute([gate_id(), $username, $hash]);
fwrite(STDOUT, "Owner created. Password hash is stored only in the private database.\n");
