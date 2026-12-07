<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
json_out(require_admin());
