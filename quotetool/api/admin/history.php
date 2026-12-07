<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
require_admin();
json_out(db()->query(
    'SELECT h.*, a.username FROM price_history h
     LEFT JOIN admin_users a ON a.id = h.changed_by
     ORDER BY h.changed_at DESC LIMIT 200')->fetchAll());
