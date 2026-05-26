-- =======================================================
--  StockPulse Inventory Management System
--  Database Setup — Run once in phpMyAdmin or MySQL CLI
-- =======================================================

CREATE DATABASE IF NOT EXISTS stockpulse_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stockpulse_db;

-- -------------------------------------------------------
--  TABLE: categories
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------
--  TABLE: products
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name                VARCHAR(200)   NOT NULL,
  sku                 VARCHAR(80)    NOT NULL UNIQUE,
  category_id         INT UNSIGNED   DEFAULT NULL,
  description         TEXT,
  price               DECIMAL(12,2)  NOT NULL DEFAULT 0.00,
  cost                DECIMAL(12,2)  NOT NULL DEFAULT 0.00,
  stock               INT            NOT NULL DEFAULT 0,
  reorder_level       INT            NOT NULL DEFAULT 10,
  unit                VARCHAR(30)    NOT NULL DEFAULT 'pcs',
  status              ENUM('active','inactive','discontinued') DEFAULT 'active',
  image_url           VARCHAR(500)   DEFAULT NULL,
  created_at          TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -------------------------------------------------------
--  SEED: Categories
-- -------------------------------------------------------
INSERT INTO categories (name, description) VALUES
  ('Electronics',     'Gadgets, devices, and electronic components'),
  ('Office Supplies', 'Stationery, paper, and everyday office needs'),
  ('Furniture',       'Desks, chairs, shelving, and storage solutions'),
  ('Clothing',        'Apparel, uniforms, and accessories'),
  ('Food & Beverage', 'Consumables, snacks, and drinks');

-- -------------------------------------------------------
--  SEED: Products
-- -------------------------------------------------------
INSERT INTO products
  (name, sku, category_id, description, price, cost, stock, reorder_level, unit, status)
VALUES
  ('Wireless Ergonomic Mouse',  'ELEC-001', 1, 'Silent 2.4GHz wireless mouse, 6 buttons, DPI adjustable',         599.00,  280.00, 45, 10, 'pcs',  'active'),
  ('Mechanical Keyboard TKL',   'ELEC-002', 1, 'Tenkeyless layout, blue switches, RGB backlight',                1299.00,  620.00, 20,  5, 'pcs',  'active'),
  ('USB-C Hub 7-in-1',          'ELEC-003', 1, 'HDMI 4K, 3×USB-A, SD/TF card reader, PD 100W',                   899.00,  390.00,  8, 10, 'pcs',  'active'),
  ('27" IPS Monitor 144Hz',     'ELEC-004', 1, 'Full HD, ultra-thin bezel, VESA compatible',                    7500.00, 4200.00,  5,  3, 'pcs',  'active'),
  ('Noise-Cancelling Headset',  'ELEC-005', 1, 'Over-ear, 35hr battery, foldable, USB-C charging',              2100.00,  980.00, 12,  5, 'pcs',  'active'),
  ('Ballpoint Pens (12-pack)',   'OFFC-001', 2, 'Medium tip, blue ink, smooth write',                              89.00,   30.00,150, 30, 'pack', 'active'),
  ('A4 Bond Paper 80gsm (Ream)', 'OFFC-002', 2, '500 sheets per ream, acid-free',                                 249.00,  140.00, 80, 20, 'ream', 'active'),
  ('Heavy-Duty Stapler',         'OFFC-003', 2, '50-sheet capacity, includes staple remover',                     320.00,  150.00, 25,  5, 'pcs',  'active'),
  ('Correction Tape 5mm×8m',     'OFFC-004', 2, 'Instant dry, smooth application',                                 49.00,   18.00, 60, 20, 'pcs',  'active'),
  ('Mesh Office Chair',          'FURN-001', 3, 'Lumbar support, adjustable armrests, 150kg rated',              4500.00, 2100.00,  6,  2, 'pcs',  'active'),
  ('Electric Standing Desk',     'FURN-002', 3, 'Dual motor, memory presets, 60×120cm tabletop',               12000.00, 6800.00,  3,  1, 'pcs',  'active'),
  ('3-Drawer Steel Cabinet',     'FURN-003', 3, 'Lockable, powder-coated finish, full-extension drawers',        3200.00, 1700.00,  9,  2, 'pcs',  'active'),
  ('Polo Shirt (Medium)',        'CLTH-001', 4, 'Company-branded, 100% cotton pique',                             450.00,  180.00, 30, 10, 'pcs',  'active'),
  ('Polo Shirt (Large)',         'CLTH-002', 4, 'Company-branded, 100% cotton pique',                             450.00,  180.00, 25, 10, 'pcs',  'active'),
  ('Safety Vest Hi-Vis',         'CLTH-003', 4, 'ANSI Class 2, reflective tape, mesh back',                      280.00,  110.00,  4, 10, 'pcs',  'active'),
  ('Instant Coffee 3-in-1 (30)', 'FOOD-001', 5, 'Box of 30 sachets, 20g each',                                    185.00,   90.00, 40, 10, 'box',  'active'),
  ('Mineral Water 500ml (24)',   'FOOD-002', 5, 'Case of 24 bottles, purified and sealed',                        220.00,  120.00, 20,  8, 'case', 'active'),
  ('Energy Bar Variety (20)',    'FOOD-003', 5, 'Assorted flavors, individually wrapped',                          340.00,  170.00,  0,  5, 'box',  'inactive');