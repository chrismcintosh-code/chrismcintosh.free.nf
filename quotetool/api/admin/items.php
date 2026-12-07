<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
$admin = require_admin();
$pdo = db();
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') json_out($pdo->query('SELECT * FROM items ORDER BY category_id, name')->fetchAll());

if ($m === 'POST') {
    require_role($admin, ['owner','editor']);
    $in = json_in();
    $s = $pdo->prepare('INSERT INTO items
        (category_id, sku, name, description, price, billing, unit, min_qty, max_qty, site_scope, requires_db)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    $s->execute([
        (int)($in['category_id'] ?? 0),
        $in['sku'] ?? null,
        $in['name'] ?? 'New item',
        $in['description'] ?? '',
        (float)($in['price'] ?? 0),
        $in['billing'] ?? 'one_time',
        $in['unit'] ?? 'each',
        (int)($in['min_qty'] ?? 1),
        isset($in['max_qty']) ? (int)$in['max_qty'] : null,
        $in['site_scope'] ?? 'both',
        !empty($in['requires_db']) ? 1 : 0,
    ]);
    $id = (int)$pdo->lastInsertId();
    bump_catalog_version($pdo);
    log_price_history($pdo, 'item', $id, 'created', null, $in['name'] ?? '', $admin['id']);
    json_out(['id' => $id], 201);
}

if ($m === 'PATCH') {
    require_role($admin, ['owner','editor']);
    $in = json_in();
    $id = (int)($in['id'] ?? 0);
    $new = $in['price'] ?? null;
    if (!$id) fail('id required');
    if (!is_numeric($new) || (float)$new < 0) fail('price must be >= 0');
    $c = $pdo->prepare('SELECT price FROM items WHERE id = ?');
    $c->execute([$id]);
    $old = $c->fetchColumn();
    if ($old === false) fail('Item not found', 404);
    $pdo->prepare('UPDATE items SET price = ? WHERE id = ?')->execute([(float)$new, $id]);
    log_price_history($pdo, 'item', $id, 'price', $old, $new, $admin['id']);
    bump_catalog_version($pdo);
    json_out(['id' => $id, 'price' => (float)$new]);
}

if ($m === 'DELETE') {
    require_role($admin, ['owner']);
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) fail('id required');
    $pdo->prepare('UPDATE items SET active = 0 WHERE id = ?')->execute([$id]);
    log_price_history($pdo, 'item', $id, 'active', '1', '0', $admin['id']);
    bump_catalog_version($pdo);
    json_out(['ok' => true]);
}
fail('Method not allowed', 405);
