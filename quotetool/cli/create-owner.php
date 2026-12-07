<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/db.php';
$user = $argv[1] ?? null;
$pass = $argv[2] ?? null;
$role = $argv[3] ?? 'owner';
if (!$user || !$pass) {
    fwrite(STDERR, "Usage: php create-owner.php <username> <password> [role]\n");
    exit(1);
}
$s = db()->prepare('INSERT INTO admin_users (username, password_hash, role, active)
    VALUES (?,?,?,1)
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = VALUES(role)');
$s->execute([$user, password_hash($pass, PASSWORD_DEFAULT), $role]);
echo "OK: $user ($role)\n";
