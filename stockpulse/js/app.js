/**
 * StockPulse — app.js
 * Vanilla ES6+  |  No dependencies
 *
 * Covers:
 *  - SPA routing / navigation
 *  - Full CRUD via Fetch API  (Create · Read · Update · Delete)
 *  - Form validation (required, numeric, SKU format)
 *  - Dynamic content (KPI cards, filterable table, alerts table)
 *  - Conditions, loops, arrays, functions
 *  - Interactive features (debounced search, confirm dialog, toasts)
 *  - Responsive mobile sidebar
 */

'use strict';

// ══════════════════════════════════════════════════════════════
//  CONFIG
//  Change BASE to match your XAMPP path
// ══════════════════════════════════════════════════════════════
const BASE = 'http://localhost/stockpulse/api';

// ══════════════════════════════════════════════════════════════
//  APP STATE
// ══════════════════════════════════════════════════════════════
const App = {
  categories:  [],
  products:    [],
  currentView: 'dashboard',
  editingId:   null,
};

// ══════════════════════════════════════════════════════════════
//  BOOT
// ══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
  initNav();
  initModal();
  initFilters();
  initMobileMenu();

  await fetchCategories();   // load categories first
  navigateTo('dashboard');   // then show dashboard
});

// ══════════════════════════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════════════════════════
function initNav() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(link.dataset.view);
      closeMobileSidebar();
    });
  });
}

function navigateTo(viewName) {
  App.currentView = viewName;

  // Active nav link
  document.querySelectorAll('.nav-link').forEach(l =>
    l.classList.toggle('active', l.dataset.view === viewName)
  );

  // Show/hide view sections
  document.querySelectorAll('.view').forEach(v =>
    v.classList.toggle('active', v.id === `view-${viewName}`)
  );

  // Topbar title
  const titleMap = {
    dashboard: 'Dashboard',
    products:  'Products',
    alerts:    'Stock Alerts',
  };
  document.getElementById('topbarTitle').textContent = titleMap[viewName] || '';

  // Add Product button
  document.getElementById('btnAddProduct').style.display =
    viewName === 'products' ? 'inline-flex' : 'none';

  // Load the view
  if (viewName === 'dashboard') loadDashboard();
  if (viewName === 'products')  loadProducts();
  if (viewName === 'alerts')    loadAlerts();
}

// ══════════════════════════════════════════════════════════════
//  MOBILE SIDEBAR
// ══════════════════════════════════════════════════════════════
function initMobileMenu() {
  const burger  = document.getElementById('burgerBtn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobOverlay');

  burger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('show');
  });
  overlay.addEventListener('click', closeMobileSidebar);
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('mobOverlay').classList.remove('show');
}

// ══════════════════════════════════════════════════════════════
//  API — shared fetch helper
// ══════════════════════════════════════════════════════════════
async function api(url, options = {}) {
  try {
    const res  = await fetch(url, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  } catch (err) {
    toast(err.message, 'error');
    throw err;
  }
}

// ══════════════════════════════════════════════════════════════
//  CATEGORIES
// ══════════════════════════════════════════════════════════════
async function fetchCategories() {
  App.categories = await api(`${BASE}/categories.php`);
  fillCategoryDropdowns();
}

function fillCategoryDropdowns() {
  // Filter bar
  const filterEl = document.getElementById('filterCat');
  filterEl.innerHTML = '<option value="">All Categories</option>';

  // Form select
  const formEl = document.getElementById('fCategory');
  formEl.innerHTML = '<option value="">— None —</option>';

  App.categories.forEach(c => {
    const opt = `<option value="${c.id}">${esc(c.name)}</option>`;
    filterEl.insertAdjacentHTML('beforeend', opt);
    formEl.insertAdjacentHTML('beforeend', opt);
  });
}

// ══════════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════════
async function loadDashboard() {
  // ── KPI cards ──
  try {
    const s = await api(`${BASE}/stats.php`);

    document.getElementById('k-total').textContent  = s.total_products;
    document.getElementById('k-active').textContent = s.active_products;
    document.getElementById('k-low').textContent    = s.low_stock;
    document.getElementById('k-out').textContent    = s.out_of_stock;
    document.getElementById('k-value').textContent  = '₱' + fmtNum(s.inventory_value);
    document.getElementById('k-profit').textContent = '₱' + fmtNum(s.potential_profit);

    // Update alert badge
    const badge = document.getElementById('alertBadge');
    if (s.low_stock > 0) {
      badge.textContent = s.low_stock;
      badge.style.display = '';
    } else {
      badge.style.display = 'none';
    }
  } catch (_) {}

  // ── Recent products table ──
  const wrap = document.getElementById('dashTable');
  wrap.innerHTML = '<div class="spinner"></div>';
  try {
    const products = await api(`${BASE}/products.php`);
    App.products = products;

    // Show only the 8 most recent (array already ordered by created_at DESC)
    const recent = products.slice(0, 8);
    wrap.innerHTML = recent.length
      ? buildTable(recent, false)   // no action buttons on dashboard
      : emptyState('📦', 'No products yet — add one from the Products page.');
  } catch (_) {
    wrap.innerHTML = emptyState('⚠️', 'Could not load products.');
  }
}

// ══════════════════════════════════════════════════════════════
//  PRODUCTS  (main CRUD table)
// ══════════════════════════════════════════════════════════════
async function loadProducts(params = {}) {
  const wrap = document.getElementById('productsTable');
  wrap.innerHTML = '<div class="spinner"></div>';

  const qs = Object.keys(params).length
    ? '?' + new URLSearchParams(params).toString()
    : '';

  try {
    const products = await api(`${BASE}/products.php${qs}`);
    App.products = products;

    if (products.length === 0) {
      wrap.innerHTML = emptyState('🔍', 'No products match your search. Try different filters.');
    } else {
      wrap.innerHTML = buildTable(products, true);  // with action buttons
      attachRowActions(wrap);
    }

    document.getElementById('tableMeta').textContent =
      `${products.length} product${products.length !== 1 ? 's' : ''} found`;
  } catch (_) {
    wrap.innerHTML = emptyState('⚠️', 'Could not load products.');
  }
}

// ══════════════════════════════════════════════════════════════
//  ALERTS
// ══════════════════════════════════════════════════════════════
async function loadAlerts() {
  const wrap = document.getElementById('alertsTable');
  wrap.innerHTML = '<div class="spinner"></div>';
  try {
    const all   = await api(`${BASE}/products.php`);
    const low   = all.filter(p => parseInt(p.stock) <= parseInt(p.reorder_level));

    if (low.length === 0) {
      wrap.innerHTML = emptyState('✅', 'All products are well-stocked — no alerts!');
    } else {
      wrap.innerHTML = buildTable(low, true);
      attachRowActions(wrap);
    }
  } catch (_) {
    wrap.innerHTML = emptyState('⚠️', 'Could not load alerts.');
  }
}

// ══════════════════════════════════════════════════════════════
//  TABLE BUILDER  (shared across all views)
// ══════════════════════════════════════════════════════════════
function buildTable(rows, showActions = true) {
  const trs = rows.map(p => {
    const stock    = parseInt(p.stock);
    const reorder  = parseInt(p.reorder_level);
    const stockCls = stock === 0 ? 'zero' : stock <= reorder ? 'low' : 'ok';

    const stockBadge = stock === 0
      ? ' <span class="pill pill-out">Out</span>'
      : stock <= reorder
        ? ' <span class="pill pill-low">Low</span>'
        : '';

    const statusPill = `<span class="pill pill-${esc(p.status)}">${esc(p.status)}</span>`;

    const actions = showActions
      ? `<td><div class="act-wrap">
           <button class="btn-edit-sm" data-action="edit"   data-id="${p.id}">Edit</button>
           <button class="btn-del-sm"  data-action="delete" data-id="${p.id}">Delete</button>
         </div></td>`
      : '';

    return `<tr data-id="${p.id}">
      <td class="td-name">${esc(p.name)}</td>
      <td class="td-sku">${esc(p.sku)}</td>
      <td class="hide-sm">${esc(p.category_name || '—')}</td>
      <td class="td-price">₱${fmtNum(p.price)}</td>
      <td class="td-stock ${stockCls}">${stock}${stockBadge}</td>
      <td class="hide-sm">${statusPill}</td>
      ${actions}
    </tr>`;
  }).join('');

  const actionHeader = showActions ? '<th>Actions</th>' : '';

  return `<table>
    <thead>
      <tr>
        <th>Name</th>
        <th>SKU</th>
        <th class="hide-sm">Category</th>
        <th>Price</th>
        <th>Stock</th>
        <th class="hide-sm">Status</th>
        ${actionHeader}
      </tr>
    </thead>
    <tbody>${trs}</tbody>
  </table>`;
}

function attachRowActions(container) {
  container.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id     = parseInt(btn.dataset.id);
      const action = btn.dataset.action;
      if (action === 'edit')   openEdit(id);
      if (action === 'delete') openConfirmDelete(id);
    });
  });
}

function emptyState(icon, msg) {
  return `<div class="empty">
    <span class="empty-emoji">${icon}</span>
    <p>${msg}</p>
  </div>`;
}

// ══════════════════════════════════════════════════════════════
//  FILTERS
// ══════════════════════════════════════════════════════════════
function initFilters() {
  let debounce;

  function applyFilters() {
    const params = {};
    const q  = document.getElementById('searchInput').value.trim();
    const c  = document.getElementById('filterCat').value;
    const s  = document.getElementById('filterStatus').value;
    if (q) params.search   = q;
    if (c) params.category = c;
    if (s) params.status   = s;
    loadProducts(params);
  }

  document.getElementById('searchInput').addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(applyFilters, 320);
  });
  document.getElementById('filterCat').addEventListener('change', applyFilters);
  document.getElementById('filterStatus').addEventListener('change', applyFilters);

  document.getElementById('btnClear').addEventListener('click', () => {
    document.getElementById('searchInput').value   = '';
    document.getElementById('filterCat').value     = '';
    document.getElementById('filterStatus').value  = '';
    loadProducts();
  });
}

// ══════════════════════════════════════════════════════════════
//  MODAL  (shared for Add + Edit)
// ══════════════════════════════════════════════════════════════
function initModal() {
  document.getElementById('btnAddProduct').addEventListener('click', openAdd);
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('btnCancel').addEventListener('click', closeModal);

  document.getElementById('modalBackdrop').addEventListener('click', e => {
    if (e.target === document.getElementById('modalBackdrop')) closeModal();
  });

  document.getElementById('productForm').addEventListener('submit', handleSubmit);
}

function openAdd() {
  App.editingId = null;
  document.getElementById('modalHeading').textContent = 'Add Product';
  document.getElementById('btnSave').textContent      = 'Save Product';
  resetForm();
  document.getElementById('modalBackdrop').classList.add('open');
}

async function openEdit(id) {
  App.editingId = id;
  document.getElementById('modalHeading').textContent = 'Edit Product';
  document.getElementById('btnSave').textContent      = 'Update Product';
  resetForm();

  try {
    const p = await api(`${BASE}/products.php?id=${id}`);
    document.getElementById('fId').value       = p.id;
    document.getElementById('fName').value     = p.name;
    document.getElementById('fSku').value      = p.sku;
    document.getElementById('fCategory').value = p.category_id || '';
    document.getElementById('fPrice').value    = p.price;
    document.getElementById('fCost').value     = p.cost;
    document.getElementById('fStock').value    = p.stock;
    document.getElementById('fReorder').value  = p.reorder_level;
    document.getElementById('fUnit').value     = p.unit;
    document.getElementById('fStatus').value   = p.status;
    document.getElementById('fDesc').value     = p.description || '';
    document.getElementById('modalBackdrop').classList.add('open');
  } catch (_) {}
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.remove('open');
  resetForm();
}

function resetForm() {
  document.getElementById('productForm').reset();
  document.getElementById('fId').value = '';
  clearErrors();
}

// ══════════════════════════════════════════════════════════════
//  FORM VALIDATION
// ══════════════════════════════════════════════════════════════
function clearErrors() {
  document.querySelectorAll('.fe').forEach(el => el.textContent = '');
  document.querySelectorAll('.fc').forEach(el => el.classList.remove('invalid'));
}

function setErr(inputId, errId, msg) {
  document.getElementById(inputId).classList.add('invalid');
  document.getElementById(errId).textContent = msg;
}

function validate() {
  clearErrors();
  let valid = true;

  const name  = document.getElementById('fName').value.trim();
  const sku   = document.getElementById('fSku').value.trim();
  const price = document.getElementById('fPrice').value;
  const stock = document.getElementById('fStock').value;

  // Name: required, min 2 chars
  if (!name) {
    setErr('fName', 'e-name', 'Product name is required.');
    valid = false;
  } else if (name.length < 2) {
    setErr('fName', 'e-name', 'Must be at least 2 characters.');
    valid = false;
  }

  // SKU: required, alphanumeric + hyphens/underscores
  if (!sku) {
    setErr('fSku', 'e-sku', 'SKU is required.');
    valid = false;
  } else if (!/^[A-Za-z0-9\-_]+$/.test(sku)) {
    setErr('fSku', 'e-sku', 'Only letters, numbers, hyphens, underscores.');
    valid = false;
  }

  // Price: required, non-negative number
  if (price === '' || isNaN(parseFloat(price))) {
    setErr('fPrice', 'e-price', 'Enter a valid price.');
    valid = false;
  } else if (parseFloat(price) < 0) {
    setErr('fPrice', 'e-price', 'Price cannot be negative.');
    valid = false;
  }

  // Stock: required, non-negative integer
  if (stock === '' || isNaN(parseInt(stock))) {
    setErr('fStock', 'e-stock', 'Enter a valid stock quantity.');
    valid = false;
  } else if (parseInt(stock) < 0) {
    setErr('fStock', 'e-stock', 'Stock cannot be negative.');
    valid = false;
  }

  return valid;
}

// ══════════════════════════════════════════════════════════════
//  CREATE  &  UPDATE
// ══════════════════════════════════════════════════════════════
async function handleSubmit(e) {
  e.preventDefault();
  if (!validate()) return;

  const payload = {
    name:         document.getElementById('fName').value.trim(),
    sku:          document.getElementById('fSku').value.trim().toUpperCase(),
    category_id:  document.getElementById('fCategory').value || null,
    price:        parseFloat(document.getElementById('fPrice').value),
    cost:         parseFloat(document.getElementById('fCost').value)  || 0,
    stock:        parseInt(document.getElementById('fStock').value),
    reorder_level:parseInt(document.getElementById('fReorder').value) || 10,
    unit:         document.getElementById('fUnit').value,
    status:       document.getElementById('fStatus').value,
    description:  document.getElementById('fDesc').value.trim(),
  };

  const btn = document.getElementById('btnSave');
  btn.disabled    = true;
  btn.textContent = App.editingId ? 'Updating…' : 'Saving…';

  try {
    if (App.editingId) {
      // ── UPDATE ──
      await api(`${BASE}/products.php?id=${App.editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      toast('Product updated successfully!', 'success');
    } else {
      // ── CREATE ──
      await api(`${BASE}/products.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      toast('Product added successfully!', 'success');
    }

    closeModal();
    refreshCurrentView();

  } catch (_) {
    // error already toasted inside api()
  } finally {
    btn.disabled    = false;
    btn.textContent = App.editingId ? 'Update Product' : 'Save Product';
  }
}

// ══════════════════════════════════════════════════════════════
//  DELETE
// ══════════════════════════════════════════════════════════════
function openConfirmDelete(id) {
  const product = App.products.find(p => parseInt(p.id) === id);
  const name    = product ? `"${product.name}"` : `Product #${id}`;

  document.getElementById('confirmMsg').textContent = `${name} will be permanently removed.`;
  document.getElementById('confirmBackdrop').classList.add('open');

  // Re-attach click handler cleanly
  const yesBtn = document.getElementById('confirmYes');
  const clone  = yesBtn.cloneNode(true);
  yesBtn.replaceWith(clone);

  clone.addEventListener('click', async () => {
    document.getElementById('confirmBackdrop').classList.remove('open');
    try {
      await api(`${BASE}/products.php?id=${id}`, { method: 'DELETE' });
      toast('Product deleted.', 'info');
      refreshCurrentView();
    } catch (_) {}
  });

  document.getElementById('confirmNo').onclick = () =>
    document.getElementById('confirmBackdrop').classList.remove('open');

  document.getElementById('confirmBackdrop').onclick = e => {
    if (e.target === document.getElementById('confirmBackdrop'))
      document.getElementById('confirmBackdrop').classList.remove('open');
  };
}

function refreshCurrentView() {
  if (App.currentView === 'dashboard') loadDashboard();
  if (App.currentView === 'products')  loadProducts();
  if (App.currentView === 'alerts')    loadAlerts();
}

// ══════════════════════════════════════════════════════════════
//  TOAST NOTIFICATIONS
// ══════════════════════════════════════════════════════════════
function toast(msg, type = 'info') {
  const shelf = document.getElementById('toastShelf');
  const el    = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-dot"></span>${esc(msg)}`;
  shelf.appendChild(el);

  setTimeout(() => {
    el.classList.add('dying');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, 3400);
}

// ══════════════════════════════════════════════════════════════
//  UTILITIES
// ══════════════════════════════════════════════════════════════

/** Escape HTML to prevent XSS */
function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format number as Philippine locale currency */
function fmtNum(n) {
  return parseFloat(n || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}