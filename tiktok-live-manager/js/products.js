// ====== Products ======
var editingProdId = null;
var csvImportData = null;

function renderProducts() {
  var products = loadProducts();
  var search = (document.getElementById('prodSearch').value || '').toLowerCase();
  var cat = document.getElementById('prodCatFilter').value;
  var status = document.getElementById('prodStatusFilter').value;

  var filtered = products.filter(function(p) {
    if (search && p.productName.toLowerCase().indexOf(search) === -1 && (p.sku || '').toLowerCase().indexOf(search) === -1) return false;
    if (cat && p.tiktokCategory !== cat) return false;
    if (status && p.status !== status) return false;
    return true;
  });

  var stats = { total: products.length, active: 0, inactive: 0, draft: 0 };
  products.forEach(function(p) { if (stats[p.status] !== undefined) stats[p.status]++; });

  document.getElementById('prodStats').innerHTML =
    '<div class="stat-card"><div class="num">' + stats.total + '</div><div class="label">商品总数</div></div>' +
    '<div class="stat-card"><div class="num success">' + stats.active + '</div><div class="label">上架中</div></div>' +
    '<div class="stat-card"><div class="num" style="color:var(--text-muted)">' + stats.inactive + '</div><div class="label">已下架</div></div>' +
    '<div class="stat-card"><div class="num warning">' + stats.draft + '</div><div class="label">草稿</div></div>';

  if (filtered.length === 0) {
    document.getElementById('prodGrid').innerHTML = '<div class="empty-state"><div class="icon">📦</div><p>暂无商品' + (products.length > 0 ? '，尝试调整筛选条件' : '，点击上方按钮添加') + '</p></div>';
    return;
  }
  document.getElementById('prodGrid').innerHTML = filtered.map(function(p) { return renderProductCard(p); }).join('');
}

function getStatusTag(status) {
  return { active: '<span class="tag tag-active">上架</span>', inactive: '<span class="tag tag-inactive">下架</span>', draft: '<span class="tag tag-draft">草稿</span>' }[status] || '<span class="tag tag-offline">未知</span>';
}

function renderProductCard(p) {
  var imgHtml = p.imageUrl ? '<img src="' + safeStr(p.imageUrl) + '" alt="" onerror="this.parentNode.innerHTML=\'📦\'">' : '📦';
  return '<div class="prod-card">' +
    '<div class="prod-card__img">' + imgHtml + '</div>' +
    '<div class="prod-card__info">' +
      '<div class="prod-card__name">' + safeStr(p.productName) + ' ' + getStatusTag(p.status) + '</div>' +
      '<div class="prod-card__sku">SKU: ' + safeStr(p.sku || '-') + ' | ' + safeStr(p.tiktokCategory || '') + '</div>' +
      '<div class="prod-card__price">$' + (p.price || 0).toFixed(2) + '</div>' +
      '<div class="prod-card__meta">库存: ' + (p.stock || 0) + (p.description ? ' | ' + safeStr(p.description).slice(0, 40) + (p.description.length > 40 ? '...' : '') : '') + '</div>' +
    '</div>' +
    '<div class="prod-card__actions">' +
      '<button class="btn btn-sm btn-ghost" onclick="openProductModal(\'' + p.id + '\')">✏️</button>' +
      '<button class="btn btn-sm btn-danger" onclick="confirmAction(\'确定删除商品「' + safeStr(p.productName) + '」吗？\',function(){deleteProduct(\'' + p.id + '\');})">🗑️</button>' +
    '</div>' +
  '</div>';
}

function initProductFilters() {
  var cats = ['Beauty & Personal Care','Electronics','Fashion','Home & Living','Food & Beverage','Sports & Outdoors','Toys & Hobbies','Other'];
  var sel = document.getElementById('prodCatFilter');
  sel.innerHTML = '<option value="">全部分类</option>' + cats.map(function(c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');

  var statusSel = document.getElementById('prodStatusFilter');
  statusSel.innerHTML = '<option value="">全部状态</option><option value="active">上架</option><option value="inactive">下架</option><option value="draft">草稿</option>';
}

function openProductModal(id) {
  editingProdId = id || null;
  document.getElementById('prodModalTitle').textContent = id ? '编辑商品' : '添加商品';
  if (id) {
    var p = getProductById(id);
    if (!p) return;
    document.getElementById('prodEditId').value = p.id;
    document.getElementById('prodName').value = p.productName || '';
    document.getElementById('prodSku').value = p.sku || '';
    document.getElementById('prodPrice').value = p.price || '';
    document.getElementById('prodImage').value = p.imageUrl || '';
    document.getElementById('prodCategory').value = p.tiktokCategory || 'Other';
    document.getElementById('prodStock').value = p.stock || 0;
    document.getElementById('prodStatus').value = p.status || 'draft';
    document.getElementById('prodDesc').value = p.description || '';
  } else {
    ['prodEditId','prodName','prodSku','prodPrice','prodImage','prodDesc'].forEach(function(f) { document.getElementById(f).value = ''; });
    document.getElementById('prodCategory').value = 'Beauty & Personal Care';
    document.getElementById('prodStock').value = 100;
    document.getElementById('prodStatus').value = 'active';
  }
  openModal('prodModal');
}

function saveProduct() {
  var id = document.getElementById('prodEditId').value;
  var name = document.getElementById('prodName').value.trim();
  if (!name) { toast('请输入商品名称', 'error'); return; }

  var data = {
    productName: name,
    sku: document.getElementById('prodSku').value.trim(),
    price: parseFloat(document.getElementById('prodPrice').value) || 0,
    imageUrl: document.getElementById('prodImage').value.trim(),
    tiktokCategory: document.getElementById('prodCategory').value,
    stock: parseInt(document.getElementById('prodStock').value) || 0,
    status: document.getElementById('prodStatus').value,
    description: document.getElementById('prodDesc').value.trim(),
  };

  var products = loadProducts();
  if (id) {
    for (var i = 0; i < products.length; i++) { if (products[i].id === id) { data.id = id; data.createdAt = products[i].createdAt; data.updatedAt = Date.now(); products[i] = data; break; } }
    logActivity('product_updated', '更新了商品 "' + name + '"');
  } else {
    data.id = genId('prod');
    data.createdAt = Date.now();
    data.updatedAt = Date.now();
    products.push(data);
    logActivity('product_created', '添加了商品 "' + name + '"');
  }
  saveProducts(products);
  closeModal('prodModal');
  renderProducts();
  toast(id ? '商品已更新' : '商品已创建');
}

function deleteProduct(id) {
  var products = loadProducts().filter(function(p) { return p.id !== id; });
  saveProducts(products);
  var rp = loadRoomProducts().filter(function(r) { return r.productId !== id; });
  saveRoomProducts(rp);
  logActivity('product_deleted', '删除了商品');
  renderProducts();
  toast('商品已删除');
}

// ====== CSV Import ======
function importCSV() {
  csvImportData = null;
  document.getElementById('csvPreview').innerHTML = '';
  document.getElementById('csvCount').textContent = '';
  document.getElementById('csvConfirmBtn').style.display = 'none';
  document.getElementById('csvFileInput').value = '';
  openModal('csvModal');
}

function handleCSVFile(event) {
  var file = event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    var text = e.target.result;
    var result = parseCSV(text);
    csvImportData = result.data;
    renderCSVPreview(result.data, result.errors);
    document.getElementById('csvCount').textContent = '解析完成: ' + result.data.length + ' 条有效, ' + result.errors.length + ' 条错误';
    document.getElementById('csvConfirmBtn').style.display = result.data.length > 0 ? 'inline-flex' : 'none';
  };
  reader.readAsText(file);
}

function parseCSV(text) {
  var lines = text.split(/\r?\n/).filter(function(l) { return l.trim().length > 0; });
  var data = [];
  var errors = [];
  var headers = [];

  if (lines.length > 0) {
    headers = parseCSVLine(lines[0]);
    // try to detect header row
    if (headers[0] && (headers[0].toLowerCase().indexOf('name') >= 0 || headers[0].toLowerCase().indexOf('product') >= 0)) {
      lines = lines.slice(1);
    }
  }

  for (var i = 0; i < lines.length; i++) {
    try {
      var fields = parseCSVLine(lines[i]);
      if (fields.length < 1 || !fields[0].trim()) { errors.push('第' + (i+2) + '行: 名称为空'); continue; }
      data.push({
        productName: fields[0].trim(),
        sku: (fields[1] || '').trim(),
        price: parseFloat(fields[2]) || 0,
        imageUrl: (fields[3] || '').trim(),
        tiktokCategory: (fields[4] || 'Other').trim(),
        stock: parseInt(fields[5]) || 0,
        description: (fields[6] || '').trim(),
        status: (fields[7] || 'active').trim(),
      });
    } catch(e) {
      errors.push('第' + (i+2) + '行: 解析失败');
    }
  }
  return { data: data, errors: errors };
}

function parseCSVLine(line) {
  var result = [];
  var current = '';
  var inQuotes = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i+1] === '"') { current += '"'; i++; }
        else { inQuotes = false; }
      } else { current += ch; }
    } else {
      if (ch === '"') { inQuotes = true; }
      else if (ch === ',') { result.push(current); current = ''; }
      else { current += ch; }
    }
  }
  result.push(current);
  return result;
}

function renderCSVPreview(data, errors) {
  var html = '<table><thead><tr><th>名称</th><th>SKU</th><th>价格</th><th>分类</th><th>库存</th><th>状态</th></tr></thead><tbody>';
  data.forEach(function(p) {
    html += '<tr><td>' + safeStr(p.productName) + '</td><td>' + safeStr(p.sku) + '</td><td>$' + (p.price||0).toFixed(2) + '</td><td>' + safeStr(p.tiktokCategory) + '</td><td>' + (p.stock||0) + '</td><td>' + p.status + '</td></tr>';
  });
  html += '</tbody></table>';
  if (errors.length > 0) {
    html += '<div style="color:var(--danger);font-size:12px;margin-top:8px;">' + errors.join('<br>') + '</div>';
  }
  document.getElementById('csvPreview').innerHTML = html;
}

function confirmCSVImport() {
  if (!csvImportData || csvImportData.length === 0) { toast('没有可导入的数据', 'error'); return; }
  var products = loadProducts();
  csvImportData.forEach(function(p) {
    p.id = genId('prod');
    p.createdAt = Date.now();
    p.updatedAt = Date.now();
    products.push(p);
  });
  saveProducts(products);
  logActivity('import_completed', '通过 CSV 导入了 ' + csvImportData.length + ' 个商品');
  closeModal('csvModal');
  renderProducts();
  toast('成功导入 ' + csvImportData.length + ' 个商品');
}

// ====== CSV Export ======
function exportCSV() {
  var products = loadProducts();
  if (products.length === 0) { toast('没有商品可导出', 'error'); return; }
  var lines = ['productName,sku,price,imageUrl,tiktokCategory,stock,description,status'];
  products.forEach(function(p) {
    var row = [
      escapeCSV(p.productName),
      escapeCSV(p.sku || ''),
      p.price || 0,
      escapeCSV(p.imageUrl || ''),
      escapeCSV(p.tiktokCategory || ''),
      p.stock || 0,
      escapeCSV(p.description || ''),
      p.status || 'draft',
    ];
    lines.push(row.join(','));
  });
  downloadFile('tiktok-products.csv', '﻿' + lines.join('\n'), 'text/csv');
  logActivity('export_completed', '导出了 ' + products.length + ' 个商品的 CSV');
  toast('CSV 导出完成');
}

function escapeCSV(str) {
  if (str == null) return '';
  var s = String(str);
  if (s.indexOf(',') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
