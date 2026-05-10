// ====================================================
// TikTok Shop API Integration Stubs
// TODO: Replace stubs with real TikTok Shop API v2.0 calls
// API Documentation: https://developers.tiktokglobalshop.com/
// ====================================================

var TikTokAPI = {
  config: { appKey: '', appSecret: '', accessToken: '', shopRegion: 'US', baseUrl: 'https://open-api.tiktokglobalshop.com' },

  init: function(config) {
    if (config) {
      for (var k in config) { if (config.hasOwnProperty(k)) this.config[k] = config[k]; }
    }
  },

  isConfigured: function() {
    return !!(this.config.appKey && this.config.appSecret && this.config.accessToken);
  },

  getAuthUrl: function() {
    var state = genId('auth');
    return this.config.baseUrl + '/auth/authorize?app_key=' + this.config.appKey + '&state=' + state + '&response_type=code';
  },

  // ====== Product APIs ======
  // GET /product/products - Get product list
  fetchProducts: function(params) {
    // TODO: Implement real API call
    // return this._request('GET', '/product/products', params);
    throw new Error('TODO: TikTok Product API not yet integrated');
  },

  // POST /product/products - Create product
  createProduct: function(data) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Product API not yet integrated');
  },

  // PUT /product/products - Update product
  updateProduct: function(id, data) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Product API not yet integrated');
  },

  // ====== Live Streaming APIs ======
  // GET /live/rooms - Get live room list
  fetchLiveRooms: function() {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live API not yet integrated');
  },

  // POST /live/stream/start - Start live stream
  startLiveStream: function(roomId, params) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live API not yet integrated');
  },

  // POST /live/stream/end - End live stream
  endLiveStream: function(roomId) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live API not yet integrated');
  },

  // GET /live/rooms/:id/status - Get live status
  getLiveStatus: function(roomId) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live API not yet integrated');
  },

  // ====== Live Shopping APIs ======
  addProductToLive: function(roomId, productId) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live Shopping API not yet integrated');
  },

  removeProductFromLive: function(roomId, productId) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Live Shopping API not yet integrated');
  },

  // ====== Analytics ======
  getRealtimeAnalytics: function(roomId) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Analytics API not yet integrated');
  },

  getHistoricalAnalytics: function(roomId, params) {
    // TODO: Implement real API call
    throw new Error('TODO: TikTok Analytics API not yet integrated');
  },

  // ====== Internal ======
  _request: function(method, path, body) {
    // TODO: Implement fetch wrapper with auth headers
    // var url = this.config.baseUrl + path + '?app_key=' + this.config.appKey + '&access_token=' + this.config.accessToken;
    // var options = { method: method, headers: { 'Content-Type': 'application/json' } };
    // if (body) options.body = JSON.stringify(body);
    // return fetch(url, options).then(function(r) { return r.json(); });
    throw new Error('TODO: HTTP request helper not yet implemented');
  },

  _getHeaders: function() {
    return {
      'Content-Type': 'application/json',
      'x-tts-access-token': this.config.accessToken,
    };
  }
};

// ====== API Settings UI ======
var API_METHODS = [
  { method: 'GET /product/list', status: 'todo', desc: '获取商品列表' },
  { method: 'POST /product/create', status: 'todo', desc: '创建商品' },
  { method: 'PUT /product/update', status: 'todo', desc: '更新商品' },
  { method: 'DELETE /product/delete', status: 'todo', desc: '删除商品' },
  { method: 'GET /live/room/list', status: 'todo', desc: '获取直播间列表' },
  { method: 'POST /live/stream/start', status: 'todo', desc: '开始直播' },
  { method: 'POST /live/stream/end', status: 'todo', desc: '结束直播' },
  { method: 'GET /live/room/status', status: 'todo', desc: '获取直播间状态' },
  { method: 'POST /live/product/add', status: 'todo', desc: '添加商品到直播' },
  { method: 'POST /live/product/remove', status: 'todo', desc: '从直播移除商品' },
  { method: 'GET /analytics/realtime', status: 'todo', desc: '获取实时数据' },
  { method: 'GET /analytics/historical', status: 'todo', desc: '获取历史数据' },
];

function renderApiSettings() {
  var config = loadApiConfig();
  document.getElementById('apiAppKey').value = config.appKey || '';
  document.getElementById('apiAppSecret').value = config.appSecret || '';
  document.getElementById('apiAccessToken').value = config.accessToken || '';
  document.getElementById('apiShopRegion').value = config.shopRegion || 'US';
  updateApiStatus();
  renderApiMethodsTable();
}

function updateApiStatus() {
  var el = document.getElementById('apiStatus');
  if (!el) return;
  var config = loadApiConfig();
  if (config.isConnected) {
    el.innerHTML = '<span class="status-dot" style="background:var(--success);box-shadow:0 0 6px var(--success);"></span> 已连接（离线模拟模式）';
  } else {
    el.innerHTML = '<span class="status-dot" style="background:var(--text-muted);"></span> 未连接（离线模拟模式）';
  }
}

function renderApiMethodsTable() {
  var tbody = document.getElementById('apiMethodTable');
  if (!tbody) return;
  tbody.innerHTML = API_METHODS.map(function(m) {
    return '<tr><td><code class="method">' + m.method + '</code></td><td><span class="status-todo">TODO</span></td><td class="desc">' + m.desc + '</td></tr>';
  }).join('');
}

function saveApiConfig() {
  var config = {
    appKey: document.getElementById('apiAppKey').value.trim(),
    appSecret: document.getElementById('apiAppSecret').value.trim(),
    accessToken: document.getElementById('apiAccessToken').value.trim(),
    shopRegion: document.getElementById('apiShopRegion').value,
    isConnected: !!document.getElementById('apiAccessToken').value.trim(),
    lastSyncAt: Date.now(),
  };
  saveApiConfigData(config);
  TikTokAPI.init(config);
  updateApiStatus();
  toast('API 配置已保存');
}

function testApiConnection() {
  var config = loadApiConfig();
  if (!config.appKey || !config.appSecret) {
    toast('请先填写 App Key 和 App Secret', 'error');
    return;
  }
  // Simulated connection test
  toast('🔌 正在测试连接...（模拟模式）', 'info');
  setTimeout(function() {
    toast('连接成功（模拟模式，真实 API 待接入）', 'success');
  }, 1500);
}
