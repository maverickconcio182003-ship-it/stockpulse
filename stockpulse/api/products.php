<?php
/**
 * api/products.php  —  RESTful CRUD for Products
 *
 * GET    /api/products.php                   list (supports ?search=&category=&status=)
 * GET    /api/products.php?id=X              single product
 * POST   /api/products.php                   create product
 * PUT    /api/products.php?id=X              update product
 * DELETE /api/products.php?id=X              delete product
 */

ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;

// ══════════════════════════════════════════════
//  READ
// ══════════════════════════════════════════════
if ($method === 'GET') {

    if ($id > 0) {

        /* Single product */
        $st = db()->prepare("
            SELECT p.*, c.name AS category_name
            FROM products p
            LEFT JOIN categories c ON c.id = p.category_id
            WHERE p.id = ?
        ");

        $st->bind_param('i', $id);
        $st->execute();

        $row = $st->get_result()->fetch_assoc();

        $row ? ok($row) : fail('Product not found.', 404);
    }

    /* All products — optional filters */
    $search = trim($_GET['search'] ?? '');
    $catId  = (int) ($_GET['category'] ?? 0);
    $status = trim($_GET['status'] ?? '');

    $where  = ['1=1'];
    $params = [];
    $types  = '';

    if ($search !== '') {
        $where[]  = '(p.name LIKE ? OR p.sku LIKE ?)';
        $like     = "%{$search}%";
        $params[] = $like;
        $params[] = $like;
        $types   .= 'ss';
    }

    if ($catId > 0) {
        $where[]  = 'p.category_id = ?';
        $params[] = $catId;
        $types   .= 'i';
    }

    if ($status !== '') {
        $where[]  = 'p.status = ?';
        $params[] = $status;
        $types   .= 's';
    }

    $sql = "
        SELECT p.*, c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE " . implode(' AND ', $where) . "
        ORDER BY p.created_at DESC
    ";

    $st = db()->prepare($sql);

    if ($params) {
        $st->bind_param($types, ...$params);
    }

    $st->execute();

    ok($st->get_result()->fetch_all(MYSQLI_ASSOC));
}

// ══════════════════════════════════════════════
//  CREATE
// ══════════════════════════════════════════════
if ($method === 'POST') {

    $b = body();

    /* Validate required fields */
    foreach (['name', 'sku', 'price', 'stock'] as $f) {
        if (!isset($b[$f]) || trim((string)$b[$f]) === '') {
            fail("Field '{$f}' is required.");
        }
    }

    if ((float)$b['price'] < 0) {
        fail('Price cannot be negative.');
    }

    if ((int)$b['stock'] < 0) {
        fail('Stock cannot be negative.');
    }

    /* SKU uniqueness */
    $chk = db()->prepare('SELECT id FROM products WHERE sku = ?');

    $sku = strtoupper(trim($b['sku']));

    $chk->bind_param('s', $sku);
    $chk->execute();

    if ($chk->get_result()->num_rows > 0) {
        fail('SKU already exists.', 409);
    }

    /* Prepare values */
    $name    = trim($b['name']);
    $cat     = !empty($b['category_id']) ? (int)$b['category_id'] : null;
    $desc    = trim($b['description'] ?? '');
    $price   = (float)$b['price'];
    $cost    = (float)($b['cost'] ?? 0);
    $stock   = (int)$b['stock'];
    $reorder = (int)($b['reorder_level'] ?? 10);
    $unit    = trim($b['unit'] ?? 'pcs');

    $status  = in_array(
        $b['status'] ?? '',
        ['active', 'inactive', 'discontinued']
    ) ? $b['status'] : 'active';

    /* Insert product */
    $st = db()->prepare("
        INSERT INTO products
        (
            name,
            sku,
            category_id,
            description,
            price,
            cost,
            stock,
            reorder_level,
            unit,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $st->bind_param(
        'ssisddiiss',
        $name,
        $sku,
        $cat,
        $desc,
        $price,
        $cost,
        $stock,
        $reorder,
        $unit,
        $status
    );

    $success = $st->execute();

    if ($success) {
        ok([
            'success' => true,
            'id'      => db()->insert_id,
            'message' => 'Product created.'
        ], 201);
    } else {
        fail('Failed to create product.', 500);
    }
}

// ══════════════════════════════════════════════
//  UPDATE
// ══════════════════════════════════════════════
if ($method === 'PUT') {

    if (!$id) {
        fail('Product ID is required.');
    }

    $b = body();

    /* SKU uniqueness (excluding self) */
    if (!empty($b['sku'])) {

        $sku = strtoupper(trim($b['sku']));

        $chk = db()->prepare('SELECT id FROM products WHERE sku = ? AND id <> ?');

        $chk->bind_param('si', $sku, $id);
        $chk->execute();

        if ($chk->get_result()->num_rows > 0) {
            fail('SKU already used by another product.', 409);
        }
    }

    $name    = trim($b['name'] ?? '');
    $sku     = strtoupper(trim($b['sku'] ?? ''));
    $cat     = !empty($b['category_id']) ? (int)$b['category_id'] : null;
    $desc    = trim($b['description'] ?? '');
    $price   = (float)($b['price'] ?? 0);
    $cost    = (float)($b['cost'] ?? 0);
    $stock   = (int)($b['stock'] ?? 0);
    $reorder = (int)($b['reorder_level'] ?? 10);
    $unit    = trim($b['unit'] ?? 'pcs');

    $status  = in_array(
        $b['status'] ?? '',
        ['active', 'inactive', 'discontinued']
    ) ? $b['status'] : 'active';

    $st = db()->prepare("
        UPDATE products
        SET
            name = ?,
            sku = ?,
            category_id = ?,
            description = ?,
            price = ?,
            cost = ?,
            stock = ?,
            reorder_level = ?,
            unit = ?,
            status = ?
        WHERE id = ?
    ");

    $st->bind_param(
        'ssisddiissi',
        $name,
        $sku,
        $cat,
        $desc,
        $price,
        $cost,
        $stock,
        $reorder,
        $unit,
        $status,
        $id
    );

    $success = $st->execute();

    if ($success) {
        ok([
            'success' => true,
            'message' => 'Product updated.'
        ]);
    } else {
        fail('Failed to update product.', 500);
    }
}

// ══════════════════════════════════════════════
//  DELETE
// ══════════════════════════════════════════════
if ($method === 'DELETE') {

    if (!$id) {
        fail('Product ID is required.');
    }

    $st = db()->prepare('DELETE FROM products WHERE id = ?');

    $st->bind_param('i', $id);
    $st->execute();

    if ($st->affected_rows > 0) {

        ok([
            'success' => true,
            'message' => 'Product deleted.'
        ]);

    } else {

        fail('Product not found.', 404);
    }
}

fail('Method not allowed.', 405);