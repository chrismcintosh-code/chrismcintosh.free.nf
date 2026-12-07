<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';

function json_out($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
function json_in(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $d = json_decode($raw, true);
    return is_array($d) ? $d : [];
}
function fail(string $msg, int $status = 400): void { json_out(['error' => $msg], $status); }

function cors(): void {
    $origin = config()['allowed_origin'];
    if ($origin !== '') {
        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type');
        header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
    }
}

function require_admin(): array {
    $c = config();
    session_name($c['session_name']);
    session_start();
    if (empty($_SESSION['admin_id'])) fail('Not authenticated', 401);
    return [
        'id' => (int)$_SESSION['admin_id'],
        'username' => $_SESSION['admin_username'] ?? '',
        'role' => $_SESSION['admin_role'] ?? 'editor',
    ];
}
function require_role(array $a, array $roles): void {
    if (!in_array($a['role'], $roles, true)) fail('Forbidden', 403);
}

function bump_catalog_version(PDO $pdo): void {
    $pdo->exec('UPDATE catalog_meta SET version = version + 1 WHERE id = 1');
    if ((int)$pdo->query('SELECT ROW_COUNT()')->fetchColumn() === 0) {
        $pdo->exec('INSERT INTO catalog_meta (id, version) VALUES (1, 1)
                    ON DUPLICATE KEY UPDATE version = version + 1');
    }
}

function log_price_history(PDO $pdo, string $entity, int $entity_id,
                           ?string $field, $old, $new, int $admin_id): void {
    $s = $pdo->prepare(
        'INSERT INTO price_history (entity, entity_id, field, old_value, new_value, changed_by)
         VALUES (?,?,?,?,?,?)');
    $s->execute([$entity, $entity_id, $field,
        $old === null ? null : (string)$old,
        $new === null ? null : (string)$new,
        $admin_id]);
}
