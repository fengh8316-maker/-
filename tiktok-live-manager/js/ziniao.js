// ====== 紫鸟 (Zinia) Store Integration ======
var editingZiniaoId = null;
var ZINIA_SYNC_TIMERS = {};

function renderZiniaoStores() {
  var stores = loadZiniaoStores();
  var container = document.getElementById('ziniaoStoreList');
  if (!container) return;

  if (stores.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="icon">🏪</div><p>暂无紫鸟店铺，点击上方按钮添加</p></div>';
    return;
  }

  container.innerHTML = stores.map(function(s) {
    var isOnline = s.isConnected;
    return '<div class="live-card">' +
      '<div class="live-card__header">' +
        '<span class="live-card__name">' + safeStr(s.name) + '</span>' +
        '<span class="live-card__status ' + (isOnline ? 'status-live' : 'status-offline') + '"><span class="status-dot"></span>' + (isOnline ? '已连接' : '未连接') + '</span>' +
      '</div>' +
      '<div class="live-card__account">' +
        '<span class="region-badge">' + s.platform.toUpperCase() + '</span> ' +
        (s.region ? '<span class="region-badge">' + s.region + '</span>' : '') +
        ' 店铺ID: ' + safeStr(s.storeId || '-') +
      '</div>' +
      '<div class="live-card__meta">' +
        (isOnline ? '<span>🔄 自动同步: ' + (s.autoSync ? '每' + s.syncInterval + '小时' : '关闭') + '</span>' : '') +
        (s.lastSyncAt ? '<span>📅 上次同步: ' + formatDate(s.lastSyncAt) + '</span>' : '') +
      '</div>' +
      '<div class="live-card__actions">' +
        '<button class="btn btn-sm ' + (isOnline ? 'btn-danger' : 'btn-success') + '" onclick="toggleZiniaoStore(\'' + s.id + '\')">' + (isOnline ? '断开' : '连接') + '</button>' +
        '<button class="btn btn-sm btn-ghost" onclick="openZiniaoStoreModal(\'' + s.id + '\')">✏️ 编辑</button>' +
        (isOnline ? '<button class="btn btn-sm btn-ghost" onclick="importZiniaoProducts(\'' + s.id + '\')">📥 导入商品</button>' : '') +
        '<button class="btn btn-sm btn-danger" onclick="confirmAction(\'确定删除店铺「' + safeStr(s.name) + '」吗？\',function(){deleteZiniaoStore(\'' + s.id + '\');})">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join('');

  updateZiniaoImportPanel();
}

function openZiniaoStoreModal(id) {
  editingZiniaoId = id || null;
  document.getElementById('zstoreModalTitle').textContent = id ? '编辑紫鸟店铺' : '添加紫鸟店铺';
  if (id) {
    var s = getZiniaoStoreById(id);
    if (!s) return;
    document.getElementById('zstoreEditId').value = s.id;
    document.getElementById('zstoreName').value = s.name || '';
    document.getElementById('zstorePlatform').value = s.platform || 'tiktok';
    document.getElementById('zstoreRegion').value = s.region || 'MX';
    document.getElementById('zstoreApiKey').value = s.apiKey || '';
    document.getElementById('zstoreApiSecret').value = s.apiSecret || '';
    document.getElementById('zstoreStoreId').value = s.storeId || '';
    document.getElementById('zstoreAutoSync').checked = s.autoSync || false;
    document.getElementById('zstoreSyncInterval').value = s.syncInterval || 6;
  } else {
    document.getElementById('zstoreEditId').value = '';
    document.getElementById('zstoreName').value = '';
    document.getElementById('zstorePlatform').value = 'tiktok';
    document.getElementById('zstoreRegion').value = 'MX';
    document.getElementById('zstoreApiKey').value = '';
    document.getElementById('zstoreApiSecret').value = '';
    document.getElementById('zstoreStoreId').value = '';
    document.getElementById('zstoreAutoSync').checked = true;
    document.getElementById('zstoreSyncInterval').value = 6;
  }
  openModal('zstoreModal');
}

function saveZiniaoStore() {
  var id = document.getElementById('zstoreEditId').value;
  var data = {
    name: document.getElementById('zstoreName').value.trim(),
    platform: document.getElementById('zstorePlatform').value,
    region: document.getElementById('zstoreRegion').value,
    apiKey: document.getElementById('zstoreApiKey').value.trim(),
    apiSecret: document.getElementById('zstoreApiSecret').value.trim(),
    storeId: document.getElementById('zstoreStoreId').value.trim(),
    autoSync: document.getElementById('zstoreAutoSync').checked,
    syncInterval: parseInt(document.getElementById('zstoreSyncInterval').value) || 6,
  };
  if (!data.name) { toast('请输入店铺名称', 'error'); return; }
  if (!data.storeId) { toast('请输入店铺ID', 'error'); return; }

  var stores = loadZiniaoStores();
  if (id) {
    for (var i = 0; i < stores.length; i++) {
      if (stores[i].id === id) {
        data.id = id;
        data.isConnected = stores[i].isConnected;
        data.lastSyncAt = stores[i].lastSyncAt;
        data.createdAt = stores[i].createdAt;
        data.updatedAt = Date.now();
        stores[i] = data;
        break;
      }
    }
    logActivity('store_updated', '更新了紫鸟店铺 "' + data.name + '"');
  } else {
    data.id = genId('zstore');
    data.isConnected = false;
    data.lastSyncAt = null;
    data.createdAt = Date.now();
    data.updatedAt = Date.now();
    stores.push(data);
    logActivity('store_created', '添加了紫鸟店铺 "' + data.name + '"');
  }
  saveZiniaoStores(stores);
  closeModal('zstoreModal');
  renderZiniaoStores();
  toast(id ? '店铺已更新' : '店铺已添加');
}

function deleteZiniaoStore(id) {
  var stores = loadZiniaoStores().filter(function(s) { return s.id !== id; });
  saveZiniaoStores(stores);
  stopZiniaoSync(id);
  renderZiniaoStores();
  toast('店铺已删除');
}

function toggleZiniaoStore(id) {
  var stores = loadZiniaoStores();
  for (var i = 0; i < stores.length; i++) {
    if (stores[i].id === id) {
      if (stores[i].isConnected) {
        stores[i].isConnected = false;
        stores[i].updatedAt = Date.now();
        stopZiniaoSync(id);
        logActivity('store_disconnected', '断开了紫鸟店铺 "' + stores[i].name + '"');
        toast('已断开连接', 'info');
      } else {
        if (!stores[i].apiKey || !stores[i].apiSecret) {
          toast('请先填写 API Key 和 Secret', 'error');
          return;
        }
        // Simulated connection
        stores[i].isConnected = true;
        stores[i].updatedAt = Date.now();
        if (stores[i].autoSync) startZiniaoSync(id);
        logActivity('store_connected', '连接了紫鸟店铺 "' + stores[i].name + '"');
        toast('✅ 连接成功（模拟模式）');
      }
      break;
    }
  }
  saveZiniaoStores(stores);
  renderZiniaoStores();
}

// ====== Product Import ======
function updateZiniaoImportPanel() {
  var stores = loadZiniaoStores().filter(function(s) { return s.isConnected; });
  var sel = document.getElementById('zimportStoreSelect');
  if (!sel) return;
  sel.innerHTML = stores.map(function(s) { return '<option value="' + s.id + '">' + safeStr(s.name) + '</option>'; }).join('');
}

var ziniaoImportPreview = null;

function previewZiniaoImport() {
  var storeId = document.getElementById('zimportStoreSelect').value;
  if (!storeId) { toast('请选择已连接的店铺', 'error'); return; }

  // Simulated API response from 紫鸟
  var simulatedProducts = [
    { productName: '墨西哥手工编织包', sku: 'MX-BAG-001', price: 35.99, imageUrl: '', tiktokCategory: 'Fashion', stock: 120, description: '传统墨西哥手工编织，独特花纹设计', status: 'active' },
    { productName: '龙舌兰酒礼盒', sku: 'MX-TEQ-002', price: 49.99, imageUrl: '', tiktokCategory: 'Food & Beverage', stock: 80, description: '100%蓝色龙舌兰，陈年12个月', status: 'active' },
    { productName: '墨西哥彩陶花瓶', sku: 'MX-POT-003', price: 22.99, imageUrl: '', tiktokCategory: 'Home & Living', stock: 200, description: '手工彩绘陶艺，墨西哥传统工艺', status: 'active' },
    { productName: '有机奇亚籽 (1kg)', sku: 'MX-CHA-004', price: 12.99, imageUrl: '', tiktokCategory: 'Food & Beverage', stock: 500, description: '墨西哥有机奇亚籽，富含Omega-3', status: 'draft' },
    { productName: '手工银饰耳环', sku: 'MX-SIL-005', price: 28.99, imageUrl: '', tiktokCategory: 'Fashion', stock: 60, description: 'Taxco 手工银饰，925纯银', status: 'active' },
  ];

  ziniaoImportPreview = simulatedProducts;
  var html = '<div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">从紫鸟获取到 ' + simulatedProducts.length + ' 个商品：</div>';
  html += '<div class="csv-preview"><table><thead><tr><th>名称</th><th>SKU</th><th>价格</th><th>分类</th><th>库存</th></tr></thead><tbody>';
  simulatedProducts.forEach(function(p) {
    html += '<tr><td>' + safeStr(p.productName) + '</td><td>' + safeStr(p.sku) + '</td><td>$' + p.price.toFixed(2) + '</td><td>' + p.tiktokCategory + '</td><td>' + p.stock + '</td></tr>';
  });
  html += '</tbody></table></div>';
  html += '<button class="btn btn-primary" onclick="confirmZiniaoImport()">✅ 导入 ' + simulatedProducts.length + ' 个商品</button>';
  document.getElementById('zimportPreview').innerHTML = html;
}

function confirmZiniaoImport() {
  if (!ziniaoImportPreview || ziniaoImportPreview.length === 0) { toast('没有可导入的商品', 'error'); return; }
  var products = loadProducts();
  ziniaoImportPreview.forEach(function(p) {
    p.id = genId('prod');
    p.createdAt = Date.now();
    p.updatedAt = Date.now();
    products.push(p);
  });
  saveProducts(products);
  var storeId = document.getElementById('zimportStoreSelect').value;
  var store = getZiniaoStoreById(storeId);
  logActivity('import_completed', '从紫鸟店铺 "' + (store ? store.name : '') + '" 导入了 ' + ziniaoImportPreview.length + ' 个商品');
  ziniaoImportPreview = null;
  document.getElementById('zimportPreview').innerHTML = '<div style="color:var(--success);font-size:13px;">✅ 导入完成！请在「商品管理」中查看</div>';
  toast('成功导入商品');
}

// ====== Auto Sync ======
function startZiniaoSync(storeId) {
  stopZiniaoSync(storeId);
  var stores = loadZiniaoStores();
  var store = null;
  for (var i = 0; i < stores.length; i++) { if (stores[i].id === storeId) { store = stores[i]; break; } }
  if (!store || !store.autoSync || !store.isConnected) return;
  var intervalMs = (store.syncInterval || 6) * 60 * 60 * 1000;
  ZINIA_SYNC_TIMERS[storeId] = setInterval(function() {
    // Simulated sync
    var s = getZiniaoStoreById(storeId);
    if (s && s.isConnected) {
      s.lastSyncAt = Date.now();
      saveZiniaoStores(loadZiniaoStores().map(function(st) { return st.id === storeId ? s : st; }));
      logActivity('store_synced', '自动同步了紫鸟店铺 "' + s.name + '"');
      toast('🔄 ' + s.name + ' 已自动同步', 'info');
    }
  }, intervalMs);
}

function stopZiniaoSync(storeId) {
  if (ZINIA_SYNC_TIMERS[storeId]) {
    clearInterval(ZINIA_SYNC_TIMERS[storeId]);
    delete ZINIA_SYNC_TIMERS[storeId];
  }
}

function initZiniaoAutoSync() {
  var stores = loadZiniaoStores();
  stores.forEach(function(s) {
    if (s.isConnected && s.autoSync) startZiniaoSync(s.id);
  });
}
