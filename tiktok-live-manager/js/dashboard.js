// ====== Dashboard ======
function renderDashboard() {
  var rooms = loadRooms();
  var schedules = loadSchedules();
  var products = loadProducts();
  var rp = loadRoomProducts();

  var today = getTodayStr();
  var todayScheds = schedules.filter(function(s) { return s.date === today && s.status !== 'cancelled'; });
  var activeProducts = 0;
  products.forEach(function(p) { if (p.status === 'active') activeProducts++; });

  var liveRooms = 0;
  rooms.forEach(function(r) { if (r.status === 'live') liveRooms++; });
  var assignedProducts = {};
  rp.forEach(function(r) { if (r.isActive) assignedProducts[r.productId] = true; });

  document.getElementById('dashStats').innerHTML =
    '<div class="stat-card"><div class="num">' + rooms.length + '</div><div class="label">直播间</div></div>' +
    '<div class="stat-card"><div class="num live">' + liveRooms + '</div><div class="label">直播中</div></div>' +
    '<div class="stat-card"><div class="num warning">' + todayScheds.length + '</div><div class="label">今日排期</div></div>' +
    '<div class="stat-card"><div class="num success">' + products.length + '</div><div class="label">商品总数</div></div>' +
    '<div class="stat-card"><div class="num info">' + Object.keys(assignedProducts).length + '</div><div class="label">活动商品</div></div>';

  document.getElementById('dashActions').innerHTML =
    '<button class="btn btn-primary" onclick="switchTab(\'rooms\');openRoomModal()">➕ 添加直播间</button>' +
    '<button class="btn" onclick="switchTab(\'products\');openProductModal()">📦 添加商品</button>' +
    '<button class="btn" onclick="switchTab(\'schedule\')">🗓️ 查看排期</button>';

  // Region chart
  var regionCount = {};
  rooms.forEach(function(r) { regionCount[r.region] = (regionCount[r.region] || 0) + 1; });
  var regionHtml = '<h4 style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">🌍 地区分布</h4><div style="display:flex;flex-wrap:wrap;gap:8px;">';
  var regionNames = { US: '🇺🇸 美国', UK: '🇬🇧 英国', MY: '🇲🇾 马来西亚', MX: '🇲🇽 墨西哥', TH: '🇹🇭 泰国', ID: '🇮🇩 印尼', VN: '🇻🇳 越南' };
  Object.keys(regionCount).forEach(function(r) {
    regionHtml += '<div class="stat-card" style="min-width:100px;flex:0 1 auto;"><div class="num" style="font-size:18px;">' + regionCount[r] + '</div><div class="label">' + (regionNames[r] || r) + '</div></div>';
  });
  regionHtml += '</div>';
  document.getElementById('dashRegionChart').innerHTML = regionHtml;

  // Activity log
  var log = getActivityLog().slice(0, 20);
  if (log.length === 0) {
    document.getElementById('dashLog').innerHTML = '<div class="empty-state" style="padding:20px;"><p>暂无活动记录</p></div>';
  } else {
    document.getElementById('dashLog').innerHTML = log.map(function(l) {
      return '<div class="entry"><span class="time">' + formatRelative(l.timestamp) + '</span><span class="msg">' + safeStr(l.message) + '</span></div>';
    }).join('');
  }
}
