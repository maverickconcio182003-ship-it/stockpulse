<?php
/**
 * api/categories.php  —  Read all categories
 * GET /api/categories.php
 */
require_once __DIR__ . '/config.php';
$rows = db()->query('SELECT * FROM categories ORDER BY name ASC')->fetch_all(MYSQLI_ASSOC);
ok($rows);