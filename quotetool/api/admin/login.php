<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('POST required', 405);
$in = json_in();
$u = trim((string)($in['username'] ?? ''));
$p = (string)($in['password'] ?? '');
if ($u === '' || $p === '') fail('username and password required');
$pdo = db();
$ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
$s = $pdo->prepare('SELECT COUNT(*) FROM admin_login_attempts
    WHERE ip = ? AND success = 0 AND attempted_at > (NOW() - INTERVAL 15 MINUTE)');
$s->execute([$ip]);
if ((int)$s->fetchColumn() >= 10) fail('Too many failed attempts. Try again later.', 429);

$s = $pdo->prepare('SELECT * FROM admin_users WHERE username = ? AND active = 1');
$s->execute([$u]);
$user = $s->fetch();
$ok = $user && password_verify($p, $user['password_hash']);

$log = $pdo->prepare('INSERT INTO admin_login_attempts (username, ip, success) VALUES (?,?,?)');
$log->execute([$u, $ip, $ok ? 1 : 0]);
if (!$ok) {
    if ($user) $pdo->prepare('UPDATE admin_users SET failed_logins = failed_logins + 1 WHERE id = ?')
                    ->execute([$user['id']]);
    fail('Invalid username or password', 401);
}
$pdo->prepare('UPDATE admin_users SET failed_logins = 0, last_login_at = NOW() WHERE id = ?')
    ->execute([$user['id']]);
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($p, PASSWORD_DEFAULT), $user['id']]);
}
session_name(config()['session_name']);
session_start();
session_regenerate_id(true);
$_SESSION['admin_id'] = (int)$user['id'];
$_SESSION['admin_username'] = $user['username'];
$_SESSION['admin_role'] = $user['role'];
json_out(['id'=>(int)$user['id'],'username'=>$user['username'],'role'=>$user['role']]);
