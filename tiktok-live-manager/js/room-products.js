// ====== Room-Product Assignment ======
function renderRoomProducts() {
  var sel = document.getElementById('rpRoomSelect');
  var roomId = sel.value;
  if (!roomId) {
    document.getElementById('rpAvailable').innerHTML = '<div class="empty-state"><p>请先选择直播间</p></div>';
    document.getElementById('rpAssigned').innerHTML = '';
    return;
  }

  var assigned = getProductsForRoom(roomId);
  var allProducts = loadProducts();
  var assignedIds = {};
  assigned.forEach(function(rp) { assignedIds[rp.productId] = true; });
  var available = allProducts.filter(function(p) { return !assignedIds[p.id]; });

  renderAssignedList(roomId, assigned);
  renderAvailableList(roomId, available);
}

function renderAvailableList(roomId, available) {
  if (available.length === 0) {
    document.getElementById('rpAvailable').innerHTML = '<div class="empty-state" style="padding:20px;"><p>全部已分配</p></div>';
    return;
  }
  document.getElementById('rpAvailable').innerHTML = available.map(function(p) {
    return '<div class="list-item">' +
      '<span>' + safeStr(p.productName) + ' <span class="text-muted">(' + safeStr(p.sku || '') + ')</span></span>' +
      '<button class="btn btn-sm btn-success" onclick="doAssign(\'' + roomId + '\',\'' + p.id + '\')">+</button>' +
    '</div>';
  }).join('');
}

function renderAssignedList(roomId, assigned) {
  if (assigned.length === 0) {
    document.getElementById('rpAssigned').innerHTML = '<div class="empty-state" style="padding:20px;"><p>暂无已分配商品</p></div>';
    return;
  }

  var productMap = {};
  var allProducts = loadProducts();
  allProducts.forEach(function(p) { productMap[p.id] = p; });

  document.getElementById('rpAssigned').innerHTML = assigned.map(function(rp, idx) {
    var p = productMap[rp.productId];
    var pName = p ? safeStr(p.productName) : '<span class="text-muted">已删除</span>';
    var activeToggle = '<button class="btn btn-sm ' + (rp.isActive ? 'btn-success' : 'btn-ghost') + '" onclick="toggleProductActive(\'' + roomId + '\',\'' + rp.productId + '\')">' + (rp.isActive ? 'ON' : 'OFF') + '</button>';
    return '<div class="list-item" draggable="true" data-room="' + roomId + '" data-prod="' + rp.productId + '">' +
      '<div class="order-btn">' +
        '<button onclick="moveOrder(\'' + roomId + '\',\'' + rp.productId + '\',-1)">▲</button>' +
        '<button onclick="moveOrder(\'' + roomId + '\',\'' + rp.productId + '\',1)">▼</button>' +
      '</div>' +
      '<span style="flex:1;"><strong>#' + (idx + 1) + '</strong> ' + pName + '</span>' +
      activeToggle +
      '<button class="btn btn-sm btn-danger" onclick="doUnassign(\'' + roomId + '\',\'' + rp.productId + '\')">✕</button>' +
    '</div>';
  }).join('');
}

function doAssign(roomId, productId) {
  var all = loadRoomProducts();
  var maxOrder = 0;
  all.forEach(function(rp) { if (rp.roomId === roomId && rp.displayOrder > maxOrder) maxOrder = rp.displayOrder; });
  all.push({ id: genId('rp'), roomId: roomId, productId: productId, displayOrder: maxOrder + 1, isActive: true });
  saveRoomProducts(all);
  var p = getProductById(productId);
  if (p) logActivity('product_assigned', '将 "' + p.productName + '" 分配到直播间');
  renderRoomProducts();
}

function doUnassign(roomId, productId) {
  var all = loadRoomProducts().filter(function(rp) { return !(rp.roomId === roomId && rp.productId === productId); });
  saveRoomProducts(all);
  renderRoomProducts();
}

function moveOrder(roomId, productId, dir) {
  var all = loadRoomProducts();
  var items = all.filter(function(rp) { return rp.roomId === roomId; }).sort(function(a,b) { return a.displayOrder - b.displayOrder; });
  var idx = -1;
  for (var i = 0; i < items.length; i++) { if (items[i].productId === productId) { idx = i; break; } }
  if (idx < 0) return;
  var newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= items.length) return;
  var tmp = items[idx].displayOrder;
  items[idx].displayOrder = items[newIdx].displayOrder;
  items[newIdx].displayOrder = tmp;
  // update in all
  for (var j = 0; j < all.length; j++) {
    if (all[j].id === items[idx].id) all[j].displayOrder = items[idx].displayOrder;
    if (all[j].id === items[newIdx].id) all[j].displayOrder = items[newIdx].displayOrder;
  }
  saveRoomProducts(all);
  renderRoomProducts();
}

function toggleProductActive(roomId, productId) {
  var all = loadRoomProducts();
  for (var i = 0; i < all.length; i++) {
    if (all[i].roomId === roomId && all[i].productId === productId) {
      all[i].isActive = !all[i].isActive;
      break;
    }
  }
  saveRoomProducts(all);
  renderRoomProducts();
}
