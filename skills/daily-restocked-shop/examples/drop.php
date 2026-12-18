<?php
// The drop box: takes one identifier and nothing else. The daily run fetches drops.jsonl and screens it.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
function out(int $c, array $d): void { http_response_code($c); echo json_encode($d); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['error' => 'use the form']);

$id = preg_replace('/\D/', '', (string)($_POST['id'] ?? ''));
if (strlen($id) < 3 || strlen($id) > 12) out(400, ['error' => 'That is not an id.']);
if (($_POST['website'] ?? '') !== '') out(200, ['ok' => true]);            // honeypot: bots fill it
if ((int)($_POST['t'] ?? 0) < 2500) out(429, ['error' => 'Slow down a little.']);  // ms spent on the form
$note = mb_substr(trim(preg_replace('/\s+/u', ' ', strip_tags((string)($_POST['note'] ?? '')))), 0, 280);

$dir = __DIR__ . '/.drops';                                                 // keep it unreadable from the web
if (!is_dir($dir)) @mkdir($dir, 0700, true);
if (!is_file($dir . '/.htaccess')) file_put_contents($dir . '/.htaccess', "Require all denied\n");

$day = gmdate('Y-m-d');
$who = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $day . '|' . __FILE__), 0, 16);   // daily, unlinkable
$lock = fopen($dir . '/.lock', 'c'); flock($lock, LOCK_EX);
$cf = $dir . "/counts-$day.json";
$counts = is_file($cf) ? (json_decode((string)file_get_contents($cf), true) ?: []) : [];
if (($counts['_all'] ?? 0) >= 300) out(429, ['error' => 'Full for today.']);
if (($counts[$who] ?? 0) >= 5) out(429, ['error' => 'Plenty for one day. Thank you!']);
$seen = is_file($dir . '/seen.txt') ? file($dir . '/seen.txt', FILE_IGNORE_NEW_LINES) : [];
if (in_array($id, $seen, true)) out(200, ['ok' => true, 'already' => true]);

file_put_contents($dir . '/drops.jsonl', json_encode(['id' => $id, 'note' => $note, 'at' => gmdate('c'), 'who' => $who]) . "\n", FILE_APPEND);
file_put_contents($dir . '/seen.txt', $id . "\n", FILE_APPEND);
$counts['_all'] = ($counts['_all'] ?? 0) + 1; $counts[$who] = ($counts[$who] ?? 0) + 1;
file_put_contents($cf, json_encode($counts));
flock($lock, LOCK_UN);
out(200, ['ok' => true]);
