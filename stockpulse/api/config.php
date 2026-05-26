<?php
/**
 * api/config.php
 * Database connection + shared response helpers
 * Edit DB_USER / DB_PASS to match your XAMPP setup.
 */

define('DB_HOST', 'localhost');
define('DB_USER', 'root');   // default XAMPP user
define('DB_PASS', '');       // default XAMPP password (blank)
define('DB_NAME', 'stockpulse_db');

/* ── CORS + JSON headers ── */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* ── Singleton DB connection ── */
function db(): mysqli {
    static $conn = null;
    if ($conn !== null) return $conn;

    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($conn->connect_error) {
        send(500, ['error' => 'Database connection failed: ' . $conn->connect_error]);
    }
    $conn->set_charset('utf8mb4');
    return $conn;
}

/* ── Response helpers ── */
function send(int $code, mixed $data): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function ok(mixed $data = [], int $code = 200): never   { send($code, $data); }
function fail(string $msg, int $code = 400): never       { send($code, ['error' => $msg]); }

/* ── Parse JSON body ── */
function body(): array {
    $raw = file_get_contents('php://input');
    return json_decode($raw, true) ?? [];
}