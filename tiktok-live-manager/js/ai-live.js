// ====== AI Live Selling Engine (DeepSeek) ======
var AI_SCRIPT_TYPES = {
  intro: { label: '产品介绍', prompt: '请为以下商品生成一段吸引人的直播带货开场介绍脚本，包含吸引人的开场白、产品核心亮点、使用场景。要求口语化、有感染力。' },
  promo: { label: '促销话术', prompt: '请为以下商品生成一段促销话术，包含限时优惠强调、紧迫感营造、价格对比、促单话术。要求有煽动性。' },
  qa: { label: 'QA问答', prompt: '请为以下商品生成5个客户常见问题及回答，针对产品的质量、价格、物流、售后等方面。' },
  lifestyle: { label: '场景种草', prompt: '请为以下商品生成一段场景种草文案，描述用户使用产品的美好场景和效果，引发购买欲望。' },
};

// ====== AI Config UI ======
function renderAiConfig() {
  var config = loadAiConfig();
  document.getElementById('aiProvider').value = config.provider || 'deepseek';
  document.getElementById('aiApiKey').value = config.apiKey || '';
  document.getElementById('aiModel').value = config.model || 'deepseek-chat';
  document.getElementById('aiApiUrl').value = config.apiUrl || 'https://api.deepseek.com/v1';
  document.getElementById('aiTemperature').value = config.temperature || 0.7;
  document.getElementById('aiMaxTokens').value = config.maxTokens || 2000;
  document.getElementById('aiPromptTemplate').value = config.promptTemplate || '';
  document.getElementById('aiEnabled').checked = config.isEnabled || false;
}

function saveAiConfig() {
  var config = {
    provider: document.getElementById('aiProvider').value,
    apiKey: document.getElementById('aiApiKey').value.trim(),
    model: document.getElementById('aiModel').value.trim(),
    apiUrl: document.getElementById('aiApiUrl').value.trim(),
    temperature: parseFloat(document.getElementById('aiTemperature').value) || 0.7,
    maxTokens: parseInt(document.getElementById('aiMaxTokens').value) || 2000,
    promptTemplate: document.getElementById('aiPromptTemplate').value.trim(),
    isEnabled: document.getElementById('aiEnabled').checked,
  };
  saveAiConfigData(config);
  toast('AI 配置已保存');
}

var aiScriptBeingGenerated = false;

function callDeepSeek(promptText, callback) {
  var config = loadAiConfig();
  if (!config.apiKey) {
    // Demo mode
    toast('⚠️ 未配置 API Key，使用模拟数据', 'warning');
    setTimeout(function() {
      callback('【模拟 AI 回复】\n\n' + promptText.slice(0, 100) + '...\n\n✨ 这是 AI 生成的直播话术示例。\n配置 DeepSeek API Key 后即可生成真实内容。\n\n🔥 限时优惠，错过今天再等一年！\n点击下方链接立即购买！');
    }, 1500);
    return;
  }

  var url = (config.apiUrl || 'https://api.deepseek.com/v1').replace(/\/+$/, '') + '/chat/completions';
  var body = {
    model: config.model || 'deepseek-chat',
    messages: [
      { role: 'system', content: '你是一个专业的 TikTok 直播带货主播，擅长用有感染力的语言推销商品。使用' + (config.promptTemplate || '中文') + '风格。' },
      { role: 'user', content: promptText }
    ],
    temperature: config.temperature || 0.7,
    max_tokens: config.maxTokens || 2000,
    stream: false,
  };

  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + config.apiKey },
    body: JSON.stringify(body),
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.error) { throw new Error(data.error.message || 'API Error'); }
    var text = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '生成失败';
    callback(text);
  })
  .catch(function(err) {
    toast('API 调用失败: ' + err.message, 'error');
    callback(null);
  });
}

// ====== Script Generator ======
function renderScriptGenerator() {
  var sel = document.getElementById('aiProductSelect');
  if (!sel) return;
  var products = loadProducts();
  sel.innerHTML = '<option value="">请选择商品</option>' + products.map(function(p) {
    return '<option value="' + p.id + '">' + safeStr(p.productName) + '</option>';
  }).join('');

  var typeSel = document.getElementById('aiScriptType');
  if (typeSel && typeSel.options.length === 0) {
    Object.keys(AI_SCRIPT_TYPES).forEach(function(k) {
      var opt = document.createElement('option');
      opt.value = k; opt.textContent = AI_SCRIPT_TYPES[k].label;
      typeSel.appendChild(opt);
    });
  }

  renderAiScriptHistory();
}

function generateAiScript() {
  if (aiScriptBeingGenerated) { toast('正在生成中，请稍候', 'warning'); return; }

  var productId = document.getElementById('aiProductSelect').value;
  var type = document.getElementById('aiScriptType').value;
  var roomId = document.getElementById('aiScriptRoom').value;

  if (!productId) { toast('请选择商品', 'error'); return; }
  if (!type) { toast('请选择脚本类型', 'error'); return; }

  var product = getProductById(productId);
  if (!product) { toast('商品不存在', 'error'); return; }

  aiScriptBeingGenerated = true;
  document.getElementById('aiGenerateBtn').disabled = true;
  document.getElementById('aiGenerateBtn').textContent = '⏳ 生成中...';
  document.getElementById('aiScriptResult').innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted);">🤖 AI 正在创作中...</div>';

  var productInfo = '商品名称: ' + product.productName + '\n价格: $' + (product.price || 0).toFixed(2) + '\n描述: ' + (product.description || '') + '\n分类: ' + (product.tiktokCategory || '') + '\nSKU: ' + (product.sku || '');
  var typeInfo = AI_SCRIPT_TYPES[type] || AI_SCRIPT_TYPES.intro;
  var promptText = typeInfo.prompt + '\n\n商品信息:\n' + productInfo;

  callDeepSeek(promptText, function(result) {
    aiScriptBeingGenerated = false;
    document.getElementById('aiGenerateBtn').disabled = false;
    document.getElementById('aiGenerateBtn').textContent = '🎯 生成脚本';

    if (result) {
      var formatted = result.replace(/\n/g, '<br>');
      document.getElementById('aiScriptResult').innerHTML =
        '<div style="background:var(--bg-tertiary);border-radius:var(--radius);padding:16px;font-size:13px;line-height:1.8;">' +
        formatted + '</div>' +
        '<div style="margin-top:8px;display:flex;gap:8px;">' +
        '<button class="btn btn-sm btn-primary" onclick="saveGeneratedScript()">💾 保存脚本</button>' +
        '<button class="btn btn-sm btn-ghost" onclick="copyScriptResult()">📋 复制</button>' +
        '</div>';

      // Store for save
      window._lastAiScript = { productId: productId, roomId: roomId, type: type, script: result };
    } else {
      document.getElementById('aiScriptResult').innerHTML = '<div style="color:var(--danger);padding:16px;">生成失败，请重试</div>';
    }
  });
}

function saveGeneratedScript() {
  if (!window._lastAiScript) { toast('没有可保存的脚本', 'error'); return; }
  var s = window._lastAiScript;
  var scripts = loadAiScripts();
  scripts.push({
    id: genId('ai_script'),
    productId: s.productId,
    roomId: s.roomId,
    script: s.script,
    type: s.type,
    language: 'zh',
    createdAt: Date.now(),
  });
  saveAiScripts(scripts);
  logActivity('script_created', '保存了 AI 脚本');
  toast('脚本已保存');
  renderAiScriptHistory();
}

function copyScriptResult() {
  if (!window._lastAiScript) { toast('没有可复制的内容', 'error'); return; }
  copyText(window._lastAiScript.script);
}

// ====== Script History ======
function renderAiScriptHistory() {
  var scripts = loadAiScripts();
  var typeFilter = document.getElementById('aiScriptFilter') ? document.getElementById('aiScriptFilter').value : '';
  if (typeFilter) scripts = scripts.filter(function(s) { return s.type === typeFilter; });

  var productMap = {};
  loadProducts().forEach(function(p) { productMap[p.id] = p; });
  var roomMap = {};
  loadRooms().forEach(function(r) { roomMap[r.id] = r; });

  var container = document.getElementById('aiScriptHistory');
  if (!container) return;

  if (scripts.length === 0) {
    container.innerHTML = '<div class="empty-state" style="padding:16px;"><p>暂无脚本</p></div>';
    return;
  }

  scripts.sort(function(a,b) { return b.createdAt - a.createdAt; });

  container.innerHTML = scripts.map(function(s) {
    var pName = productMap[s.productId] ? safeStr(productMap[s.productId].productName) : '已删除商品';
    var rName = s.roomId && roomMap[s.roomId] ? safeStr(roomMap[s.roomId].name) : '';
    var typeLabel = AI_SCRIPT_TYPES[s.type] ? AI_SCRIPT_TYPES[s.type].label : s.type;
    return '<div class="live-card" style="margin-bottom:8px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<span style="font-weight:600;font-size:13px;">' + safeStr(pName) + ' <span class="tag tag-scheduled" style="font-size:10px;">' + typeLabel + '</span></span>' +
        '<span style="font-size:11px;color:var(--text-muted);">' + formatDate(s.createdAt) + '</span>' +
      '</div>' +
      (rName ? '<div style="font-size:11px;color:var(--text-muted);margin-bottom:4px;">🎤 ' + rName + '</div>' : '') +
      '<div style="font-size:12px;color:var(--text-secondary);line-height:1.6;max-height:80px;overflow:hidden;position:relative;">' +
        s.script.slice(0, 200) + (s.script.length > 200 ? '...' : '') +
      '</div>' +
      '<div style="margin-top:6px;display:flex;gap:4px;">' +
        '<button class="btn btn-sm btn-ghost" onclick="previewAiScript(\'' + s.id + '\')">👁️ 查看</button>' +
        '<button class="btn btn-sm btn-ghost" onclick="copyAiScript(\'' + s.id + '\')">📋 复制</button>' +
        '<button class="btn btn-sm btn-danger" onclick="deleteAiScript(\'' + s.id + '\')">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function previewAiScript(id) {
  var scripts = loadAiScripts();
  var script = null;
  for (var i = 0; i < scripts.length; i++) { if (scripts[i].id === id) { script = scripts[i]; break; } }
  if (!script) return;
  document.getElementById('scriptPreviewContent').innerHTML = '<pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.8;color:var(--text-secondary);">' + safeStr(script.script) + '</pre>';
  document.getElementById('scriptPreviewTitle').textContent = '脚本预览';
  openModal('scriptPreviewModal');
}

function copyAiScript(id) {
  var scripts = loadAiScripts();
  for (var i = 0; i < scripts.length; i++) {
    if (scripts[i].id === id) { copyText(scripts[i].script); return; }
  }
}

function deleteAiScript(id) {
  var scripts = loadAiScripts().filter(function(s) { return s.id !== id; });
  saveAiScripts(scripts);
  renderAiScriptHistory();
  toast('脚本已删除');
}

function testAiConnection() {
  var config = loadAiConfig();
  if (!config.apiKey) { toast('请先填写 API Key', 'error'); return; }
  document.getElementById('aiTestResult').innerHTML = '<span style="color:var(--warning);">⏳ 测试中...</span>';
  callDeepSeek('回复"连接成功！DeepSeek API 工作正常。"', function(result) {
    if (result) {
      document.getElementById('aiTestResult').innerHTML = '<span style="color:var(--success);">✅ ' + result + '</span>';
      toast('API 连接正常');
    } else {
      document.getElementById('aiTestResult').innerHTML = '<span style="color:var(--danger);">❌ 连接失败，请检查配置</span>';
    }
  });
}

// ====== AI Commentary in Live Control ======
var AI_COMMENTARY = {
  enabled: false,
  currentScript: null,
  intervalTimer: null,
};

function toggleAiCommentary() {
  AI_COMMENTARY.enabled = !AI_COMMENTARY.enabled;
  if (AI_COMMENTARY.enabled) {
    toast('🤖 AI 评论已开启', 'info');
    if (!LIVE_STATE.activeRoomId) return;
  } else {
    toast('AI 评论已关闭', 'info');
    stopAiCommentary();
  }
  renderLiveControl();
}

function generateAiCommentaryForCurrent() {
  if (!LIVE_STATE.activeRoomId) return;
  var assigned = getProductsForRoom(LIVE_STATE.activeRoomId).filter(function(rp) { return rp.isActive; });
  if (assigned.length === 0 || LIVE_STATE.currentProductIndex >= assigned.length) return;
  var rp = assigned[LIVE_STATE.currentProductIndex];
  var product = getProductById(rp.productId);
  if (!product) return;

  var promptText = '请为以下商品生成一段15秒的直播带货口播词，要简短有感染力：\n\n商品: ' + product.productName + '\n价格: $' + (product.price || 0).toFixed(2);

  callDeepSeek(promptText, function(result) {
    if (result) {
      AI_COMMENTARY.currentScript = result;
      updateAiCommentaryDisplay();
    }
  });
}

function updateAiCommentaryDisplay() {
  var el = document.getElementById('aiCommentaryText');
  if (el && AI_COMMENTARY.currentScript) {
    el.innerHTML = AI_COMMENTARY.currentScript.replace(/\n/g, '<br>');
  }
}

function startAiCommentary() {
  stopAiCommentary();
  generateAiCommentaryForCurrent();
  AI_COMMENTARY.intervalTimer = setInterval(function() {
    generateAiCommentaryForCurrent();
  }, 30000); // New commentary every 30s
}

function stopAiCommentary() {
  if (AI_COMMENTARY.intervalTimer) {
    clearInterval(AI_COMMENTARY.intervalTimer);
    AI_COMMENTARY.intervalTimer = null;
  }
}
