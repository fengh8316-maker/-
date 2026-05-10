// ====== Live Control ======
var LIVE_STATE = {
  activeRoomId: null,
  isPlaying: false,
  isAutoRotating: true,
  currentProductIndex: 0,
  rotationTimer: null,
};

function renderLiveControl() {
  var sel = document.getElementById('lcRoomSelect');
  var roomId = sel.value;
  if (!roomId) {
    document.getElementById('lcPanel').innerHTML = '<div class="empty-state"><div class="icon">🎮</div><p>请先选择一个直播间</p></div>';
    return;
  }

  LIVE_STATE.activeRoomId = roomId;
  var room = getRoomById(roomId);
  if (!room) {
    document.getElementById('lcPanel').innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><p>直播间不存在</p></div>';
    return;
  }

  var assigned = getProductsForRoom(roomId);
  var activeProducts = assigned.filter(function(rp) { return rp.isActive; });

  // Reset index if out of bounds
  if (LIVE_STATE.currentProductIndex >= activeProducts.length) LIVE_STATE.currentProductIndex = 0;

  var productMap = {};
  var allProducts = loadProducts();
  allProducts.forEach(function(p) { productMap[p.id] = p; });

  var currentProd = activeProducts.length > 0 ? productMap[activeProducts[LIVE_STATE.currentProductIndex]?.productId] : null;

  var statusClass = room.status === 'live' ? 'success' : 'text-muted';
  var statusText = room.status === 'live' ? '直播中' : '离线';
  var dotColor = room.status === 'live' ? 'var(--success)' : 'var(--text-muted)';
  if (LIVE_STATE.isPlaying) { statusClass = 'success'; statusText = '模拟直播中'; dotColor = 'var(--success)'; }

  var html = '';
  html += '<div class="control-panel">';
  html += '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:16px;">';
  html += '<span style="font-size:16px;font-weight:600;">' + safeStr(room.name) + '</span>';
  html += '<span class="text-' + statusClass + '" style="display:flex;align-items:center;gap:5px;font-size:13px;"><span class="status-dot" style="background:' + dotColor + ';' + (room.status === 'live' ? 'box-shadow:0 0 6px ' + dotColor + ';' : '') + '"></span>' + statusText + '</span>';
  html += '</div>';

  // Current product carousel
  if (currentProd) {
    html += '<div class="current-product">';
    html += '<div>' + (currentProd.imageUrl ? '<img src="' + safeStr(currentProd.imageUrl) + '" style="width:80px;height:80px;object-fit:cover;border-radius:8px;margin-bottom:8px;">' : '📦') + '</div>';
    html += '<div style="font-size:16px;">' + safeStr(currentProd.productName) + '</div>';
    html += '<div style="color:var(--accent);font-size:20px;font-weight:700;margin-top:4px;">$' + (currentProd.price || 0).toFixed(2) + '</div>';
    html += '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">SKU: ' + safeStr(currentProd.sku || '') + '</div>';
    html += '</div>';

    // Navigation
    html += '<div class="control-buttons">';
    html += '<button class="btn" onclick="prevProduct()">◀ 上一个</button>';
    html += '<button class="btn ' + (LIVE_STATE.isPlaying ? 'btn-danger' : 'btn-success') + '" onclick="togglePlay()">' + (LIVE_STATE.isPlaying ? '⏹ 停止' : '▶ 开始轮播') + '</button>';
    html += '<button class="btn" onclick="nextProduct()">下一个 ▶</button>';
    html += '</div>';

    // Auto-rotate toggle
    html += '<div style="margin-top:12px;display:flex;align-items:center;justify-content:center;gap:10px;">';
    html += '<label style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--text-secondary);cursor:pointer;">';
    html += '<input type="checkbox" ' + (LIVE_STATE.isAutoRotating ? 'checked' : '') + ' onchange="toggleAutoRotate()" style="accent-color:var(--accent);"> 自动轮播';
    html += '</label>';
    html += '<span style="font-size:12px;color:var(--text-muted);">间隔: <input type="number" id="rotationInterval" value="' + (loadSettings().rotationInterval || 15) + '" min="5" max="120" style="width:50px;background:var(--bg-tertiary);border:1px solid var(--border);color:var(--text-primary);padding:2px 6px;border-radius:4px;font-size:12px;text-align:center;" onchange="updateRotationInterval()"> 秒</span>';
    html += '</div>';

    // Progress
    html += '<div class="rotation-status">';
    html += '商品 ' + (LIVE_STATE.currentProductIndex + 1) + ' / ' + activeProducts.length + ' | ';
    html += '自动轮播: ' + (LIVE_STATE.isAutoRotating ? '开启' : '关闭') + ' | ';
    html += '状态: ' + (LIVE_STATE.isPlaying ? '运行中' : '已暂停');
    html += '</div>';
  } else {
    html += '<div class="current-product" style="font-size:14px;color:var(--text-muted);">暂无活动商品<br>请先到「商品分配」页面分配商品到此直播间</div>';
  }

  html += '</div>';

  // AI Commentary section
  var aiConfig = loadAiConfig();
  if (aiConfig.isEnabled && currentProd) {
    html += '<div class="live-card" style="padding:16px;margin-bottom:16px;">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">';
    html += '<h3 style="font-size:14px;font-weight:600;">🤖 AI 直播解说</h3>';
    html += '<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary);cursor:pointer;">';
    html += '<input type="checkbox" ' + (AI_COMMENTARY.enabled ? 'checked' : '') + ' onchange="toggleAiCommentary()" style="accent-color:var(--accent);"> AI 自动解说';
    html += '</label></div>';
    html += '<div id="aiCommentaryText" style="background:var(--bg-tertiary);border-radius:var(--radius);padding:14px;font-size:13px;line-height:1.8;min-height:60px;color:var(--text-secondary);">';
    if (AI_COMMENTARY.enabled && AI_COMMENTARY.currentScript) {
      html += AI_COMMENTARY.currentScript.replace(/\n/g, '<br>');
    } else if (AI_COMMENTARY.enabled) {
      html += '⏳ 正在生成 AI 解说...';
    } else {
      html += '开启「AI 自动解说」后，切换商品时自动生成直播话术';
    }
    html += '</div>';
    if (AI_COMMENTARY.enabled) {
      html += '<div style="margin-top:6px;display:flex;gap:6px;">';
      html += '<button class="btn btn-sm" onclick="generateAiCommentaryForCurrent()">🔄 刷新解说</button>';
      html += '</div>';
    }
    html += '</div>';
    // Start AI commentary if enabled and not running
    if (AI_COMMENTARY.enabled && !AI_COMMENTARY.intervalTimer) {
      startAiCommentary();
    }
  }

  // Playlist section
  var playlist = getPlaylistForRoom(roomId);
  html += '<div class="live-card" style="padding:16px;">';
  html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">';
  html += '<h3 style="font-size:14px;font-weight:600;">📋 播放列表</h3>';
  html += '<div style="display:flex;gap:6px;">';
  html += '<button class="btn btn-sm" onclick="addPlaylistItem()">➕ 添加</button>';
  html += '<label style="display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text-secondary);cursor:pointer;"><input type="checkbox" id="loopToggle" checked onchange="savePlaylistSettings()" style="accent-color:var(--accent);"> 循环</label>';
  html += '</div></div>';

  if (playlist.length === 0) {
    html += '<div class="empty-state" style="padding:16px;"><p>暂无播放内容，点击"添加"按钮</p></div>';
  } else {
    html += '<div style="display:flex;flex-direction:column;gap:4px;">';
    playlist.forEach(function(item, idx) {
      html += '<div class="list-item">';
      html += '<div class="order-btn"><button onclick="reorderPlaylist(\'' + item.id + '\',-1)">▲</button><button onclick="reorderPlaylist(\'' + item.id + '\',1)">▼</button></div>';
      html += '<span style="flex:1;">' + (item.mediaType === 'video' ? '🎬' : '🖼️') + ' ' + safeStr(item.title) + ' <span class="text-muted">(' + item.duration + 's)</span></span>';
      html += '<button class="btn btn-sm btn-danger" onclick="removePlaylistItem(\'' + item.id + '\')">✕</button>';
      html += '</div>';
    });
    html += '</div>';
  }
  html += '</div>';

  document.getElementById('lcPanel').innerHTML = html;
}

function togglePlay() {
  LIVE_STATE.isPlaying = !LIVE_STATE.isPlaying;
  if (LIVE_STATE.isPlaying) {
    startRotation();
    logActivity('live_started', '启动了直播模拟 - ' + (getRoomById(LIVE_STATE.activeRoomId) || {}).name);
  } else {
    stopRotation();
    logActivity('live_ended', '停止了直播模拟');
  }
  renderLiveControl();
}

function startRotation() {
  stopRotation();
  if (!LIVE_STATE.isAutoRotating) return;
  var interval = (loadSettings().rotationInterval || 15) * 1000;
  LIVE_STATE.rotationTimer = setInterval(function() {
    nextProduct();
  }, interval);
}

function stopRotation() {
  if (LIVE_STATE.rotationTimer) { clearInterval(LIVE_STATE.rotationTimer); LIVE_STATE.rotationTimer = null; }
}

function nextProduct() {
  var assigned = getProductsForRoom(LIVE_STATE.activeRoomId).filter(function(rp) { return rp.isActive; });
  if (assigned.length === 0) return;
  LIVE_STATE.currentProductIndex = (LIVE_STATE.currentProductIndex + 1) % assigned.length;
  renderLiveControl();
}

function prevProduct() {
  var assigned = getProductsForRoom(LIVE_STATE.activeRoomId).filter(function(rp) { return rp.isActive; });
  if (assigned.length === 0) return;
  LIVE_STATE.currentProductIndex = (LIVE_STATE.currentProductIndex - 1 + assigned.length) % assigned.length;
  renderLiveControl();
}

function toggleAutoRotate() {
  LIVE_STATE.isAutoRotating = !LIVE_STATE.isAutoRotating;
  if (LIVE_STATE.isPlaying) {
    if (LIVE_STATE.isAutoRotating) startRotation();
    else stopRotation();
  }
  renderLiveControl();
}

function updateRotationInterval() {
  var val = parseInt(document.getElementById('rotationInterval').value) || 15;
  var settings = loadSettings();
  settings.rotationInterval = Math.max(5, Math.min(120, val));
  saveSettingsData(settings);
  if (LIVE_STATE.isPlaying && LIVE_STATE.isAutoRotating) { startRotation(); }
}

// ====== Playlist ======
function addPlaylistItem() {
  if (!LIVE_STATE.activeRoomId) { toast('请先选择直播间', 'error'); return; }
  var title = prompt('输入播放内容名称:', '产品展示视频');
  if (!title || !title.trim()) return;
  var type = prompt('类型 (video/image):', 'video');
  if (type !== 'image') type = 'video';
  var dur = parseInt(prompt('时长(秒):', '30')) || 30;

  var list = loadPlaylists();
  var existing = list.filter(function(p) { return p.roomId === LIVE_STATE.activeRoomId; });
  var maxOrder = 0;
  existing.forEach(function(p) { if (p.order > maxOrder) maxOrder = p.order; });

  list.push({ id: genId('pl'), roomId: LIVE_STATE.activeRoomId, mediaType: type, title: title.trim(), url: '', duration: dur, order: maxOrder + 1 });
  savePlaylists(list);
  renderLiveControl();
}

function removePlaylistItem(id) {
  var list = loadPlaylists().filter(function(p) { return p.id !== id; });
  savePlaylists(list);
  renderLiveControl();
}

function reorderPlaylist(id, dir) {
  var list = loadPlaylists();
  var items = list.filter(function(p) { return p.roomId === LIVE_STATE.activeRoomId; }).sort(function(a,b) { return a.order - b.order; });
  var idx = -1;
  for (var i = 0; i < items.length; i++) { if (items[i].id === id) { idx = i; break; } }
  if (idx < 0) return;
  var newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= items.length) return;
  var tmp = items[idx].order;
  items[idx].order = items[newIdx].order;
  items[newIdx].order = tmp;
  for (var j = 0; j < list.length; j++) {
    if (list[j].id === items[idx].id) list[j].order = items[idx].order;
    if (list[j].id === items[newIdx].id) list[j].order = items[newIdx].order;
  }
  savePlaylists(list);
  renderLiveControl();
}

function savePlaylistSettings() {
  renderLiveControl();
}
