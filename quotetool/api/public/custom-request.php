<?php
declare(strict_types=1);
require_once __DIR__ . '/../helpers.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('POST required', 405);
$in = json_in();
$name = trim((string)($in['name'] ?? ''));
$email = trim((string)($in['email'] ?? ''));
$desc = trim((string)($in['description'] ?? ''));
$phone = trim((string)($in['phone'] ?? ''));
if ($name === '' || $email === '' || $desc === '') fail('name, email, description required');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('invalid email');
if (strlen($desc) > 4000) fail('description too long');
$stmt = db()->prepare(
    'INSERT INTO custom_requests (name, email, phone, description, status)
     VALUES (?,?,?,?,"new")');
$stmt->execute([$name, $email, $phone ?: null, $desc]);
$id = (int)db()->lastInsertId();
$to = config()['custom_request_email'] ?? '';
if ($to !== '') {
    @mail($to, "New custom request #$id",
        "From: $name <$email> $phone\n\n$desc",
        "From: noreply@{$_SERVER['HTTP_HOST']}");
}
json_out(['id'=>$id,'message'=>'Thanks — we’ll reply within 2 business days.'], 201);
