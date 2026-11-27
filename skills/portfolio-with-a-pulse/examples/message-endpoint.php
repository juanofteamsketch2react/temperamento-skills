<?php
// A message box for a static portfolio: POST message (+ optional "from") → an email to the owner.
// Put it at /api/message.php on any host with PHP mail(). Set TO and SENDER below.
//
// Guards: a hidden field bots fill ("website"), a minimum time on the page ("t", ms),
// at most 3 links, 5 messages per visitor a day and 60 a day in all. Visitors are counted
// by a salted hash of their IP for that day only. Messages are not stored unless mail fails.
//
// Local test without sending real mail:
//   printf '#!/bin/sh\ncat >> /tmp/outbox.txt\n' > /tmp/fake-sendmail && chmod +x /tmp/fake-sendmail
//   MSG_DIR=/tmp/msg-counts php -d sendmail_path=/tmp/fake-sendmail -S localhost:8097 -t .
//   curl -F message='Hi!' -F t=9000 -F 'from=Eve <eve@example.com>' localhost:8097/api/message.php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

const TO = 'you@example.com';          // where messages go
const SENDER = 'you@example.com';      // a real mailbox on your own domain, or hosts drop the mail
const NAME = 'Your mascot';            // shown as the sender's name

function out(int $code, array $data): void { http_response_code($code); echo json_encode($data); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['error' => 'method']);

if (($_POST['website'] ?? '') !== '') out(200, ['ok' => true]);            // bots: pretend it worked
if ((int)($_POST['t'] ?? 0) < 3000) out(429, ['error' => 'fast']);

$msg = trim(strip_tags(str_replace("\r", '', (string)($_POST['message'] ?? ''))));
$msg = mb_substr(preg_replace("/\n{3,}/", "\n\n", $msg), 0, 2000);
if (mb_strlen($msg) < 2) out(400, ['error' => 'empty']);
if (preg_match_all('~https?://|www\.~i', $msg) > 3) out(400, ['error' => 'links']);

// "from" is free text ("Eve <eve@example.com>"). Angle brackets become spaces so the address
// survives, control characters (the newline trick) become spaces, and only a validated
// address is ever used in a header.
$from = str_replace(['<', '>'], ' ', (string)($_POST['from'] ?? ''));
$from = mb_substr(trim(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $from))), 0, 120);
$email = '';
if (preg_match('/[^\s<>]+@[^\s<>]+\.[^\s<>]+/u', $from, $m) && filter_var($m[0], FILTER_VALIDATE_EMAIL)) $email = $m[0];

// counts (and unsent mail) live outside the web root when the host allows it
$home = dirname(__DIR__, 3);
$dir = getenv('MSG_DIR') ?: (@is_writable($home) ? $home . '/messages-private' : __DIR__ . '/.messages');
if (!is_dir($dir)) @mkdir($dir, 0700, true);
if (!is_dir($dir)) out(503, ['error' => 'jammed']);
if (str_starts_with($dir, __DIR__) && !is_file($dir . '/.htaccess')) file_put_contents($dir . '/.htaccess', "Require all denied\n");

$day = gmdate('Y-m-d');
$who = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $day . '|' . __FILE__), 0, 16);
$lock = fopen($dir . '/.lock', 'c');
flock($lock, LOCK_EX);
foreach (glob($dir . '/counts-*.json') ?: [] as $old) if ($old !== "$dir/counts-$day.json") @unlink($old);
$countsF = "$dir/counts-$day.json";
$counts = is_file($countsF) ? (json_decode((string)file_get_contents($countsF), true) ?: []) : [];
if (($counts['_all'] ?? 0) >= 60) out(429, ['error' => 'full']);
if (($counts[$who] ?? 0) >= 5) out(429, ['error' => 'plenty']);

$subject = NAME . ' took a message' . ($from !== '' ? ' from ' . $from : '');
$body = 'Left on ' . ($_SERVER['HTTP_HOST'] ?? 'the site') . ', ' . gmdate('Y-m-d H:i') . " UTC\n"
      . 'From: ' . ($from !== '' ? $from : '(no name or email given)') . "\n\n" . $msg . "\n";
$headers = 'From: ' . NAME . ' <' . SENDER . ">\r\nMIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n"
         . ($email !== '' ? "Reply-To: $email\r\n" : '');

if (!@mail(TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers)) {
    file_put_contents("$dir/unsent.txt", "---\n" . $body, FILE_APPEND | LOCK_EX);   // not lost
    out(502, ['error' => 'mail']);                                                // and not faked
}
$counts['_all'] = ($counts['_all'] ?? 0) + 1;
$counts[$who] = ($counts[$who] ?? 0) + 1;
file_put_contents($countsF, json_encode($counts));
out(200, ['ok' => true]);
