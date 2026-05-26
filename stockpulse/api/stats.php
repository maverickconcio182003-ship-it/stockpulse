<?php
/**
 * api/stats.php  —  Dashboard KPI summary
 * GET /api/stats.php
 */
require_once __DIR__ . '/config.php';

$d   = db();
$out = [];

$q = fn(string $sql) => $d->query($sql)->fetch_assoc();

$out['total_products']   = (int)   $q("SELECT COUNT(*) v FROM products")['v'];
$out['active_products']  = (int)   $q("SELECT COUNT(*) v FROM products WHERE status='active'")['v'];
$out['inactive_products']= (int)   $q("SELECT COUNT(*) v FROM products WHERE status<>'active'")['v'];
$out['low_stock']        = (int)   $q("SELECT COUNT(*) v FROM products WHERE stock <= reorder_level AND status='active'")['v'];
$out['out_of_stock']     = (int)   $q("SELECT COUNT(*) v FROM products WHERE stock = 0")['v'];
$out['total_categories'] = (int)   $q("SELECT COUNT(*) v FROM categories")['v'];
$out['inventory_value']  = (float) ($q("SELECT SUM(price*stock) v FROM products WHERE status='active'")['v'] ?? 0);
$out['inventory_cost']   = (float) ($q("SELECT SUM(cost*stock)  v FROM products WHERE status='active'")['v'] ?? 0);
$out['potential_profit'] = round($out['inventory_value'] - $out['inventory_cost'], 2);

ok($out);