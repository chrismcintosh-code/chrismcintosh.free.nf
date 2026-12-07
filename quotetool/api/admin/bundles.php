<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
$admin = require_admin();
$pdo = db();
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') json_out($pdo->query('SELECT * FROM v_bundle_totals ORDER BY name')->fetchAll());

if ($m === 'PATCH') {
    require_role($admin, ['owner','editor']);
    $in = json_in();
    $id = (int)($in['id'] ?? 0);
    if (!$id) fail('id required');
    if (!is_numeric($in['price'] ?? null)) fail('price required');
    $c = $pdo->prepare('SELECT fixed_price FROM bundles WHERE id = ?');
    $c->execute([$id]);
    $old = $c->fetchColumn();
    if ($old === false) fail('Bundle not found', 404);
    $pdo->prepare('UPDATE bundles SET fixed_price = ? WHERE id = ?')
        ->execute([(float)$in['price'], $id]);
    log_price_history($pdo, 'bundle', $id, 'fixed_price', $old, $in['price'], $admin['id']);
    bump_catalog_version($pdo);
    json_out(['id' => $id, 'price' => (float)$in['price']]);
}
fail('Method not allowed', 405);
