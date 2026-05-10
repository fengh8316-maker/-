// ====== Data Layer ======
var APP_PREFIX = 'tt_';

function loadData(key, defaults) {
  try {
    var raw = localStorage.getItem(APP_PREFIX + key);
    if (raw) return JSON.parse(raw);
  } catch(e) {}
  return defaults !== undefined ? defaults : [];
}

function saveData(key, data) {
  try { localStorage.setItem(APP_PREFIX + key, JSON.stringify(data)); } catch(e) {}
}

function logActivity(type, message) {
  var log = loadData('activity_log', []);
  log.unshift({ id: genId('log'), type: type, message: message, timestamp: Date.now() });
  if (log.length > 200) log = log.slice(0, 200);
  saveData('activity_log', log);
}

function getActivityLog() { return loadData('activity_log', []); }

// ====== Rooms ======
function loadRooms() { return loadData('rooms', []); }
function saveRooms(d) { saveData('rooms', d); }
function getRoomById(id) {
  var rooms = loadRooms();
  for (var i = 0; i < rooms.length; i++) { if (rooms[i].id === id) return rooms[i]; }
  return null;
}

// ====== Schedules ======
function loadSchedules() { return loadData('schedules', []); }
function saveSchedules(d) { saveData('schedules', d); }
function getScheduleById(id) {
  var list = loadSchedules();
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
  return null;
}

// ====== Products ======
function loadProducts() { return loadData('products', []); }
function saveProducts(d) { saveData('products', d); }
function getProductById(id) {
  var list = loadProducts();
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
  return null;
}

// ====== Room-Product Mappings ======
function loadRoomProducts() { return loadData('room_products', []); }
function saveRoomProducts(d) { saveData('room_products', d); }
function getProductsForRoom(roomId) {
  var all = loadRoomProducts();
  return all.filter(function(rp) { return rp.roomId === roomId; }).sort(function(a,b) { return a.displayOrder - b.displayOrder; });
}
function getRoomsForProduct(productId) {
  var all = loadRoomProducts();
  return all.filter(function(rp) { return rp.productId === productId; });
}

// ====== Playlists ======
function loadPlaylists() { return loadData('playlists', []); }
function savePlaylists(d) { saveData('playlists', d); }
function getPlaylistForRoom(roomId) {
  return loadPlaylists().filter(function(p) { return p.roomId === roomId; }).sort(function(a,b) { return a.order - b.order; });
}

// ====== API Config ======
function loadApiConfig() {
  return loadData('api_config', { appKey: '', appSecret: '', accessToken: '', shopRegion: 'US', isConnected: false, lastSyncAt: null });
}
function saveApiConfigData(d) { saveData('api_config', d); }

// ====== Settings ======
function loadSettings() {
  return loadData('settings', { rotationInterval: 15, defaultRegion: 'US', language: 'zh-CN' });
}
function saveSettingsData(d) { saveData('settings', d); }

// ====== 紫鸟 Stores ======
function loadZiniaoStores() { return loadData('ziniao_stores', []); }
function saveZiniaoStores(d) { saveData('ziniao_stores', d); }
function getZiniaoStoreById(id) {
  var stores = loadZiniaoStores();
  for (var i = 0; i < stores.length; i++) { if (stores[i].id === id) return stores[i]; }
  return null;
}

// ====== AI Config ======
function loadAiConfig() {
  return loadData('ai_config', { provider: 'deepseek', apiKey: '', model: 'deepseek-chat', apiUrl: 'https://api.deepseek.com/v1', temperature: 0.7, maxTokens: 2000, promptTemplate: '', isEnabled: false });
}
function saveAiConfigData(d) { saveData('ai_config', d); }

// ====== AI Scripts ======
function loadAiScripts() { return loadData('ai_scripts', []); }
function saveAiScripts(d) { saveData('ai_scripts', d); }

// ====== Seed Data ======
function seedIfEmpty() {
  if (loadRooms().length > 0) return;

  var rooms = [
    { id: 'room_seed_1', name: '美国美妆直播间', tiktokAccount: '@beauty_us_live', region: 'US', status: 'live', streamServerUrl: 'rtmp://live.tiktok.com/us/beauty', streamKey: 'sk_us_xxxx', notes: '主打美妆护肤产品，每日晚8点开播', createdAt: Date.now() - 86400000 * 2, updatedAt: Date.now() - 3600000 },
    { id: 'room_seed_2', name: '马来西亚时尚穿搭', tiktokAccount: '@fashion_my', region: 'MY', status: 'scheduled', streamServerUrl: 'rtmp://live.tiktok.com/my/fashion', streamKey: 'sk_my_xxxx', notes: '穆斯林时尚服饰，周三五下午播', createdAt: Date.now() - 86400000 * 5, updatedAt: Date.now() - 7200000 },
    { id: 'room_seed_3', name: '英国科技数码', tiktokAccount: '@tech_uk_live', region: 'UK', status: 'offline', streamServerUrl: 'rtmp://live.tiktok.com/uk/tech', streamKey: 'sk_uk_xxxx', notes: '手机配件/智能家居，周末专场', createdAt: Date.now() - 86400000 * 10, updatedAt: Date.now() - 86400000 },
    { id: 'room_seed_4', name: '墨西哥热销爆品', tiktokAccount: '@hot_mx', region: 'MX', status: 'offline', streamServerUrl: '', streamKey: '', notes: '美客多同步商品', createdAt: Date.now() - 86400000 * 3, updatedAt: Date.now() - 43200000 },
    { id: 'room_seed_5', name: '泰国美妆', tiktokAccount: '@beauty_th', region: 'TH', status: 'scheduled', streamServerUrl: 'rtmp://live.tiktok.com/th/beauty', streamKey: 'sk_th_xxxx', notes: '泰国护肤品牌代购', createdAt: Date.now() - 86400000 * 7, updatedAt: Date.now() - 1800000 },
  ];
  saveRooms(rooms);

  var products = [
    { id: 'prod_seed_1', productName: '玻尿酸保湿精华液', sku: 'HAS-001-US', price: 29.99, imageUrl: '', tiktokCategory: 'Beauty & Personal Care', stock: 500, description: '高浓度玻尿酸保湿精华，适合所有肤质', status: 'active', createdAt: Date.now() - 86400000 * 10, updatedAt: Date.now() - 3600000 },
    { id: 'prod_seed_2', productName: '胶原蛋白面膜 (10片装)', sku: 'COL-002-MY', price: 19.99, imageUrl: '', tiktokCategory: 'Beauty & Personal Care', stock: 300, description: '补水保湿胶原蛋白面膜', status: 'active', createdAt: Date.now() - 86400000 * 8, updatedAt: Date.now() - 7200000 },
    { id: 'prod_seed_3', productName: '无线蓝牙耳机 Pro', sku: 'BT-003-UK', price: 49.99, imageUrl: '', tiktokCategory: 'Electronics', stock: 200, description: '降噪无线蓝牙耳机，续航24小时', status: 'active', createdAt: Date.now() - 86400000 * 15, updatedAt: Date.now() - 86400000 },
    { id: 'prod_seed_4', productName: '智能运动手环', sku: 'FT-004-US', price: 39.99, imageUrl: '', tiktokCategory: 'Electronics', stock: 150, description: '心率监测/步数计数/睡眠分析', status: 'active', createdAt: Date.now() - 86400000 * 12, updatedAt: Date.now() - 43200000 },
    { id: 'prod_seed_5', productName: '穆斯林头巾 Premium', sku: 'SC-005-MY', price: 14.99, imageUrl: '', tiktokCategory: 'Fashion', stock: 800, description: '高品质柔软面料，多色可选', status: 'active', createdAt: Date.now() - 86400000 * 6, updatedAt: Date.now() - 1800000 },
    { id: 'prod_seed_6', productName: '墨西哥辣椒酱礼盒', sku: 'SAU-006-MX', price: 24.99, imageUrl: '', tiktokCategory: 'Food & Beverage', stock: 400, description: '6种口味辣椒酱礼盒装', status: 'active', createdAt: Date.now() - 86400000 * 4, updatedAt: Date.now() - 900000 },
    { id: 'prod_seed_7', productName: '便携式补光灯', sku: 'LIGHT-007-US', price: 15.99, imageUrl: '', tiktokCategory: 'Electronics', stock: 600, description: '三档亮度可调，直播必备', status: 'active', createdAt: Date.now() - 86400000 * 20, updatedAt: Date.now() - 600000 },
    { id: 'prod_seed_8', productName: '泰国草本按摩油', sku: 'OIL-008-TH', price: 12.99, imageUrl: '', tiktokCategory: 'Beauty & Personal Care', stock: 350, description: '天然草本配方，放松肌肉', status: 'draft', createdAt: Date.now() - 86400000 * 2, updatedAt: Date.now() - 300000 },
  ];
  saveProducts(products);

  var rp = [
    { id: 'rp_seed_1', roomId: 'room_seed_1', productId: 'prod_seed_1', displayOrder: 1, isActive: true },
    { id: 'rp_seed_2', roomId: 'room_seed_1', productId: 'prod_seed_2', displayOrder: 2, isActive: true },
    { id: 'rp_seed_3', roomId: 'room_seed_1', productId: 'prod_seed_7', displayOrder: 3, isActive: true },
    { id: 'rp_seed_4', roomId: 'room_seed_2', productId: 'prod_seed_5', displayOrder: 1, isActive: true },
    { id: 'rp_seed_5', roomId: 'room_seed_3', productId: 'prod_seed_3', displayOrder: 1, isActive: true },
    { id: 'rp_seed_6', roomId: 'room_seed_3', productId: 'prod_seed_4', displayOrder: 2, isActive: true },
    { id: 'rp_seed_7', roomId: 'room_seed_4', productId: 'prod_seed_6', displayOrder: 1, isActive: true },
    { id: 'rp_seed_8', roomId: 'room_seed_5', productId: 'prod_seed_8', displayOrder: 1, isActive: true },
  ];
  saveRoomProducts(rp);

  var today = getTodayStr();
  var schedules = [
    { id: 'sched_seed_1', roomId: 'room_seed_1', title: '晚间护肤专场', date: today, startTime: '20:00', duration: 120, status: 'upcoming' },
    { id: 'sched_seed_2', roomId: 'room_seed_2', title: '时尚穿搭春季新款', date: today, startTime: '15:00', duration: 90, status: 'upcoming' },
    { id: 'sched_seed_3', roomId: 'room_seed_3', title: '科技周末特惠', date: today, startTime: '10:00', duration: 180, status: 'completed' },
    { id: 'sched_seed_4', roomId: 'room_seed_5', title: '泰国美妆专场', date: today, startTime: '14:00', duration: 120, status: 'upcoming' },
  ];
  saveSchedules(schedules);

  var logs = [
    { id: 'log_seed_1', type: 'room_created', message: '创建了直播间 "美国美妆直播间"', timestamp: Date.now() - 86400000 * 2 },
    { id: 'log_seed_2', type: 'product_created', message: '添加了商品 "玻尿酸保湿精华液"', timestamp: Date.now() - 86400000 * 10 },
    { id: 'log_seed_3', type: 'product_assigned', message: '将 "玻尿酸保湿精华液" 分配到 "美国美妆直播间"', timestamp: Date.now() - 86400000 },
    { id: 'log_seed_4', type: 'schedule_created', message: '创建了排期 "晚间护肤专场"', timestamp: Date.now() - 3600000 },
    { id: 'log_seed_5', type: 'room_status', message: '"美国美妆直播间" 状态变更为直播中', timestamp: Date.now() - 1800000 },
  ];
  saveData('activity_log', logs);

  // Seed 紫鸟 store
  if (loadZiniaoStores().length === 0) {
    saveZiniaoStores([{ id: 'zstore_seed_1', name: 'TikTok Shop 墨西哥店', platform: 'tiktok', region: 'MX', apiKey: '', apiSecret: '', storeId: 'mx_store_001', isConnected: false, autoSync: false, syncInterval: 6, lastSyncAt: null, createdAt: Date.now() - 86400000 * 3, updatedAt: Date.now() - 86400000 }]);
  }

  // Seed AI config
  if (!loadAiConfig().apiKey) {
    saveAiConfigData({ provider: 'deepseek', apiKey: '', model: 'deepseek-chat', apiUrl: 'https://api.deepseek.com/v1', temperature: 0.7, maxTokens: 2000, promptTemplate: '请为以下商品生成一段吸引人的直播带货脚本，包括开场白、产品亮点介绍、使用场景和促销话术。', isEnabled: false });
  }

  // Seed AI scripts
  if (loadAiScripts().length === 0) {
    saveAiScripts([
      { id: 'ai_script_seed_1', productId: 'prod_seed_1', roomId: 'room_seed_1', script: '✨ 宝宝们看过来！今天给大家带来的是我们的王牌产品——玻尿酸保湿精华液！ 💧\n\n这款精华液含有高浓度玻尿酸，一抹化水，秒吸收！不管你是干皮、油皮还是混合皮，通通适用！\n\n🌟 三大亮点：\n1️⃣ 24小时长效锁水\n2️⃣ 轻盈不黏腻\n3️⃣ 敏感肌也可用\n\n原价$49.99，今天直播间只要$29.99！买2瓶再打8折！还送面膜试用装！\n\n🔗 点击下方链接，手慢无！', type: 'intro', language: 'zh', createdAt: Date.now() - 3600000 },
      { id: 'ai_script_seed_2', productId: 'prod_seed_3', roomId: 'room_seed_3', script: 'Hey guys! 🔥 Today we have the Wireless Bluetooth Earbuds Pro - your perfect companion for music, calls, and gaming!\n\n🎧 Key Features:\n• Active Noise Cancellation\n• 24hr Battery Life\n• Comfortable Fit\n• IPX5 Water Resistant\n\nNormally $79.99, today ONLY $49.99! Free shipping for first 50 orders! 🚀\n\nDon\'t miss out - grab yours now! 💪', type: 'promo', language: 'en', createdAt: Date.now() - 7200000 },
    ]);
  }
}
