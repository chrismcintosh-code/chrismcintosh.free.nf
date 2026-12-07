<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('POST required', 405);

$in = json_in();
$lines = $in['lines'] ?? [];
$rushId = isset($in['rush_option_id']) ? (int)$in['rush_option_id'] : null;
if (!is_array($lines)) fail('lines must be an array');

$pdo = db();
$catalog = [];
foreach ($pdo->query('SELECT * FROM v_catalog_items')->fetchAll() as $row) {
    $catalog[(int)$row['id']] = $row;
}
$bundles = [];
foreach ($pdo->query('SELECT * FROM v_bundle_totals')->fetchAll() as $row) {
    $bundles[(int)$row['id']] = $row;
}
$requirements = [];
foreach ($pdo->query('SELECT item_id, requires_item_id FROM item_requirements')->fetchAll() as $r) {
    $requirements[(int)$r['item_id']][] = (int)$r['requires_item_id'];
}
$dbFee = (float)($pdo->query("SELECT price FROM items WHERE sku = 'DB_SETUP' LIMIT 1")->fetchColumn() ?: 0);

$out = []; $oneTime = 0.0; $monthly = 0.0; $seen = []; $needsDb = false;

foreach ($lines as $line) {
    $qty = max(1, (int)($line['qty'] ?? 1));
    if (isset($line['bundle_id'])) {
        $bid = (int)$line['bundle_id'];
        if (!isset($bundles[$bid])) fail("Unknown bundle $bid");
        if (isset($seen["b$bid"])) continue;
        $seen["b$bid"] = true;
        $b = $bundles[$bid];
        $amount = (float)$b['price'] * $qty;
        $oneTime += $amount;
        if (!empty($b['includes_db'])) $needsDb = true;
        $out[] = ['type'=>'bundle','id'=>$bid,'name'=>$b['name'],'qty'=>$qty,
                  'unit_price'=>(float)$b['price'],'amount'=>$amount,'billing'=>'one_time'];
        continue;
    }
    $iid = (int)($line['item_id'] ?? 0);
    if (!isset($catalog[$iid])) fail("Unknown item $iid");
    if (isset($seen["i$iid"])) continue;
    $seen["i$iid"] = true;

    $stack = $requirements[$iid] ?? [];
    while ($stack) {
        $rid = array_pop($stack);
        if (!isset($catalog[$rid]) || isset($seen["i$rid"])) continue;
        $seen["i$rid"] = true;
        $r = $catalog[$rid];
        $amt = (float)$r['price'];
        if (($r['billing'] ?? 'one_time') === 'monthly') $monthly += $amt;
        else $oneTime += $amt;
        if (!empty($r['requires_db'])) $needsDb = true;
        $out[] = ['type'=>'item','id'=>$rid,'name'=>$r['name'],'qty'=>1,
                  'unit_price'=>(float)$r['price'],'amount'=>$amt,
                  'billing'=>$r['billing'] ?? 'one_time','auto_added'=>true];
        $stack = array_merge($stack, $requirements[$rid] ?? []);
    }

    $it = $catalog[$iid];
    $amt = (float)$it['price'] * $qty;
    $billing = $it['billing'] ?? 'one_time';
    if ($billing === 'monthly') $monthly += $amt; else $oneTime += $amt;
    if (!empty($it['requires_db'])) $needsDb = true;
    $out[] = ['type'=>'item','id'=>$iid,'name'=>$it['name'],'qty'=>$qty,
              'unit_price'=>(float)$it['price'],'amount'=>$amt,
              'billing'=>$billing,'auto_added'=>false];
}

if ($needsDb && $dbFee > 0 && !isset($seen['db_fee'])) {
    $seen['db_fee'] = true;
    $oneTime += $dbFee;
    $out[] = ['type'=>'fee','id'=>0,'name'=>'Database setup (required)',
              'qty'=>1,'unit_price'=>$dbFee,'amount'=>$dbFee,
              'billing'=>'one_time','auto_added'=>true];
}

$mult = 1.0; $rushLabel = null;
if ($rushId !== null) {
    $s = $pdo->prepare('SELECT * FROM rush_options WHERE id = ?');
    $s->execute([$rushId]);
    if ($r = $s->fetch()) { $mult = 1.0 + (float)$r['multiplier']; $rushLabel = $r['name']; }
}
$surcharge = round($oneTime * ($mult - 1.0), 2);
$total = round($oneTime + $surcharge, 2);

$settings = [];
foreach ($pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll() as $s) {
    $settings[$s['setting_key']] = $s['setting_value'];
}

json_out([
    'lines' => $out,
    'one_time_subtotal' => round($oneTime, 2),
    'rush' => $rushLabel,
    'rush_multiplier' => $mult,
    'rush_surcharge' => $surcharge,
    'one_time_total' => $total,
    'monthly_total' => round($monthly, 2),
    'needs_database' => $needsDb,
    'pricing_version' => (int)$pdo->query('SELECT version FROM catalog_meta WHERE id = 1')->fetchColumn(),
    'settings' => $settings,
]);
