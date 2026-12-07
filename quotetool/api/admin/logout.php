<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
session_name(config()['session_name']);
session_start();
$_SESSION = [];
session_destroy();
json_out(['ok' => true]);
