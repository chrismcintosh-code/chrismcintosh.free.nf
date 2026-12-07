<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
$pdo = db();

$version = (int)($pdo->query('SELECT version FROM catalog_meta WHERE id = 1')->fetchColumn() ?: 0);
if (isset($_GET['v']) && (int)$_GET['v'] === $version) {
    json_out(['unchanged' => true, 'version' => $version]);
}

$categories = $pdo->query('SELECT id, slug, name, sort_order FROM categories ORDER BY sort_order, name')->fetchAll();
$items = $pdo->query('SELECT * FROM v_catalog_items')->fetchAll();
$bundles = $pdo->query('SELECT * FROM v_bundle_totals')->fetchAll();
$allowances = $pdo->query('SELECT * FROM allowances')->fetchAll();
$rush = $pdo->query('SELECT id, option_key, label, surcharge_percent, sort_order
                     FROM rush_options WHERE is_active = 1
                     ORDER BY sort_order, id')->fetchAll();
$settings = [];
foreach ($pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll() as $s) {
    $settings[$s['setting_key']] = $s['setting_value'];
}
$reqs = [];
foreach ($pdo->query('SELECT item_id, requires_item_id FROM item_requirements')->fetchAll() as $r) {
    $reqs[(int)$r['item_id']][] = (int)$r['requires_item_id'];
}

json_out([
    'version' => $version,
    'categories' => $categories,
    'items' => array_map(fn($r) => [
        'id' => (int)$r['id'],
        'category_id' => (int)$r['category_id'],
        'sku' => $r['sku'],
        'name' => $r['name'],
        'description' => $r['description'] ?? '',
        'price' => (float)$r['price'],
        'billing' => $r['billing'],
        'unit' => $r['unit'] ?? 'each',
        'min_qty' => isset($r['min_qty']) ? (int)$r['min_qty'] : 1,
        'max_qty' => isset($r['max_qty']) ? (int)$r['max_qty'] : null,
        'site_scope' => $r['site_scope'] ?? 'both',
        'requires_db' => (bool)($r['requires_db'] ?? false),
        'requirements' => $reqs[(int)$r['id']] ?? [],
    ], $items),
    'bundles' => array_map(fn($r) => [
        'id' => (int)$r['id'],
        'slug' => $r['slug'],
        'name' => $r['name'],
        'price' => (float)$r['price'],
        'a_la_carte' => (float)$r['a_la_carte'],
        'savings' => (float)$r['savings'],
    ], $bundles),
    'allowances' => $allowances,
    'rush_options' => $rush,
    'settings' => $settings,
]);
