// ====== App Entry ======
var PAGE_TITLES = {
  dashboard: { title: '总览看板', sub: 'TikTok 无人带货运营数据总览' },
  rooms: { title: '直播间管理', sub: '管理所有 TikTok 海外直播间' },
  schedule: { title: '直播排期', sub: '管理直播日程安排' },
  products: { title: '商品管理', sub: '管理 TikTok Shop 商品目录' },
  'room-products': { title: '商品分配', sub: '将商品分配到各直播间并排序' },
  'live-control': { title: '直播控制台', sub: '无人直播模拟与商品轮播控制' },
  ziniao: { title: '紫鸟店铺', sub: '紫鸟跨境电商店铺对接与商品同步' },
  'ai-live': { title: 'AI 直播', sub: 'DeepSeek AI 直播带货脚本生成与解说' },
  'api-settings': { title: 'API 设置', sub: 'TikTok API 集成配置' },
};

function switchTab(name) {
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  var navItem = document.querySelector('.nav-item[data-tab="' + name + '"]');
  if (navItem) navItem.classList.add('active');

  document.querySelectorAll('.tab').forEach(function(t) { t.classList.remove('active'); });
  var tab = document.getElementById('tab-' + name);
  if (tab) tab.classList.add('active');

  var pageInfo = PAGE_TITLES[name] || { title: name, sub: '' };
  document.getElementById('pageTitle').textContent = pageInfo.title;
  document.getElementById('pageSub').textContent = pageInfo.sub;

  // Render on switch
  switch(name) {
    case 'dashboard': renderDashboard(); break;
    case 'rooms': renderRooms(); break;
    case 'schedule': renderSchedules(); break;
    case 'products': renderProducts(); break;
    case 'room-products': renderRoomProducts(); break;
    case 'live-control': renderLiveControl(); break;
    case 'ziniao': renderZiniaoStores(); break;
    case 'ai-live': renderAiConfig(); renderScriptGenerator(); break;
    case 'api-settings': renderApiSettings(); break;
  }
}

function initApp() {
  seedIfEmpty();

  initRoomFilters();
  initProductFilters();
  initScheduleFilter();
  refreshRoomSelects();

  renderDashboard();
  renderAiConfig();
  updateApiStatus();
  renderApiMethodsTable();
  initZiniaoAutoSync();

  // Initialize room selects in modals
  var editRoomSelect = document.getElementById('schedRoom');
  if (editRoomSelect) {
    var rooms = loadRooms();
    editRoomSelect.innerHTML = rooms.map(function(r) { return '<option value="' + r.id + '">' + safeStr(r.name) + '</option>'; }).join('');
  }
}

// Init on DOM ready
document.addEventListener('DOMContentLoaded', initApp);
