<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
$admin = require_admin();
$pdo = db();
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') json_out($pdo->query('SELECT * FROM settings ORDER BY setting_key')->fetchAll());

if ($m === 'PATCH') {
    require_role($admin, ['owner','editor']);
    $in = json_in();
    $key = (string)($in['key'] ?? '');
    if ($key === '') fail('key required');
    $val = $in['value'] ?? null;
    $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?,?)
                   ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)')
        ->execute([$key, (string)$val]);
    log_price_history($pdo, 'setting', 0, $key, null, (string)$val, $admin['id']);
    bump_catalog_version($pdo);
    json_out(['key' => $key, 'value' => $val]);
}
fail('Method not allowed', 405);
