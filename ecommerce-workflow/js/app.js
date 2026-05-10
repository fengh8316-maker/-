// ===== 电商运营工作台 — 完整逻辑 =====

// ==========================================
// 1. 导航切换
// ==========================================
function switchTab(name) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-tab="${name}"]`).classList.add('active');
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById(`tab-${name}`).classList.add('active');
  if (name === 'stats') renderStats();
  if (name === 'influencer') renderInfluencers();
}

// ==========================================
// 2. 标签选择
// ==========================================
function tagPick(el, group) {
  el.parentNode.querySelectorAll('.tag').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.getElementById(group).value = el.dataset.v;
  // Auto-generate
  const tab = document.querySelector('.tab.active');
  if (!tab) return;
  const id = tab.id;
  if (id === 'tab-title') genTitle();
  if (id === 'tab-desc') genDesc();
}

// ==========================================
// 3. Toast 通知
// ==========================================
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}

// ==========================================
// 4. 看板系统 (Kanban)
// ==========================================
const KANBAN_COLS = [
  { id: 'todo', label: '📋 待处理' },
  { id: 'doing', label: '🔄 处理中' },
  { id: 'done', label: '✅ 已完成' },
];

const DEFAULT_TASKS = [
  { id: 't1', col: 'todo', title: '优化产品标题', desc: '检查 Amazon US 标题关键词覆盖率', platform: 'amazon', createdAt: Date.now() },
  { id: 't2', col: 'todo', title: 'TikTok 商品上架', desc: '墨西哥站点新品发布 5 件', platform: 'tiktok', createdAt: Date.now() },
  { id: 't3', col: 'todo', title: 'Shopee 关键词优化', desc: '更新马来西亚站搜索词', platform: 'shopee', createdAt: Date.now() },
  { id: 't4', col: 'todo', title: 'Mercado Libre 描述更新', desc: '优化 MX 站点产品描述', platform: 'mercadolibre', createdAt: Date.now() },
  { id: 't5', col: 'doing', title: '批量生成文案', desc: '10 个新品标题+描述批量生成', platform: 'general', createdAt: Date.now() },
  { id: 't6', col: 'doing', title: 'Lazada 促销标题', desc: '撰写月促活动标题', platform: 'lazada', createdAt: Date.now() },
];

function loadTasks() {
  try {
    const data = localStorage.getItem('ew_tasks');
    return data ? JSON.parse(data) : null;
  } catch { return null; }
}

function saveTasks(tasks) {
  localStorage.setItem('ew_tasks', JSON.stringify(tasks));
}

function getTasks() {
  const saved = loadTasks();
  if (saved && Array.isArray(saved) && saved.length) return saved;
  // First time — seed defaults
  saveTasks(DEFAULT_TASKS);
  return DEFAULT_TASKS;
}

function renderKanban() {
  const board = document.getElementById('kanbanBoard');
  const filter = document.getElementById('kanbanFilter').value;
  let tasks = getTasks();

  if (filter !== 'all') tasks = tasks.filter(t => t.platform === filter);

  board.innerHTML = KANBAN_COLS.map(col => {
    const colTasks = tasks.filter(t => t.col === col.id);
    return `
      <div class="kanban-col" data-col="${col.id}">
        <h4>${col.label} <span class="count">${colTasks.length}</span></h4>
        ${colTasks.map(t => renderTaskCard(t)).join('')}
        ${col.id !== 'done' ? `<button class="btn btn-sm" style="width:100%;margin-top:6px;opacity:0.6;" onclick="addTask('${col.id}')">+ 添加任务</button>` : ''}
      </div>
    `;
  }).join('');

  updateProgress();
  renderWorkflowMini();
}

function renderTaskCard(t) {
  const platformLabel = {
    amazon: 'Amazon', tiktok: 'TikTok', shopee: 'Shopee',
    lazada: 'Lazada', mercadolibre: 'Mercado Libre', general: '通用'
  }[t.platform] || t.platform;

  return `
    <div class="kanban-task" draggable="true" data-id="${t.id}" data-col="${t.col}"
         ondragstart="dragTask(event)" ondrop="dropTask(event)" ondragover="allowDrop(event)">
      <div class="task-title">${t.title}</div>
      ${t.desc ? `<div class="task-desc">${t.desc}</div>` : ''}
      <div class="task-meta"><span class="task-tag tag-${t.platform}">${platformLabel}</span></div>
      <div class="task-actions">
        ${t.col === 'todo' ? `<button class="btn-done" onclick="moveTask('${t.id}','doing')">→ 处理中</button>` : ''}
        ${t.col === 'doing' ? `<button class="btn-done" onclick="moveTask('${t.id}','done')">✅ 完成</button>` : ''}
        ${t.col === 'doing' ? `<button onclick="moveTask('${t.id}','todo')">← 退回</button>` : ''}
        ${t.col === 'done' ? `<button onclick="moveTask('${t.id}','todo')">↩ 重做</button>` : ''}
        <button class="btn-del" onclick="deleteTask('${t.id}')">🗑</button>
      </div>
    </div>
  `;
}

function addTask(col) {
  const title = prompt('任务名称:');
  if (!title) return;
  const desc = prompt('任务描述 (可选):') || '';
  const platform = prompt('平台 (amazon/tiktok/shopee/lazada/mercadolibre/general):') || 'general';
  const tasks = getTasks();
  tasks.push({
    id: 't' + Date.now(),
    col,
    title: title.trim(),
    desc: desc.trim(),
    platform: platform.toLowerCase(),
    createdAt: Date.now(),
  });
  saveTasks(tasks);
  renderKanban();
  updateProgress();
}

function moveTask(id, toCol) {
  const tasks = getTasks();
  const t = tasks.find(t => t.id === id);
  if (t) { t.col = toCol; saveTasks(tasks); renderKanban(); updateProgress(); }
}

function deleteTask(id) {
  if (!confirm('删除此任务?')) return;
  let tasks = getTasks();
  tasks = tasks.filter(t => t.id !== id);
  saveTasks(tasks);
  renderKanban();
  updateProgress();
}

function resetAllTasks() {
  if (!confirm('重置所有任务到初始状态?')) return;
  localStorage.removeItem('ew_tasks');
  renderKanban();
  updateProgress();
  toast('已重置所有任务');
}

// --- Drag & Drop ---
function allowDrop(e) { e.preventDefault(); }
function dragTask(e) {
  const card = e.target.closest('.kanban-task');
  if (card) e.dataTransfer.setData('text/plain', JSON.stringify({ id: card.dataset.id, from: card.dataset.col }));
}
function dropTask(e) {
  e.preventDefault();
  const col = e.target.closest('.kanban-col');
  if (!col) return;
  try {
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    const toCol = col.dataset.col;
    if (data.from !== toCol) moveTask(data.id, toCol);
  } catch {}
}

// --- Progress ---
function updateProgress() {
  const tasks = getTasks();
  const total = tasks.length;
  const done = tasks.filter(t => t.col === 'done').length;
  const pct = total ? Math.round(done / total * 100) : 0;
  document.getElementById('sideProgress').style.width = pct + '%';
  document.getElementById('sideProgressText').textContent = pct + '%';
}

// --- Workflow Mini ---
function renderWorkflowMini() {
  const el = document.getElementById('workflowMini');
  const tasks = getTasks();
  const todo = tasks.filter(t => t.col === 'todo').length;
  const doing = tasks.filter(t => t.col === 'doing').length;
  const done = tasks.filter(t => t.col === 'done').length;
  const currentStep = doing > 0 ? 'doing' : (todo > 0 ? 'todo' : 'done');

  el.innerHTML = `
    <div class="workflow-steps">
      <div class="workflow-step ${currentStep === 'todo' ? 'current' : (todo === 0 ? 'done' : '')}">
        <span class="step-icon">📋</span> 待处理 (${todo})
      </div>
      <span class="workflow-arrow">→</span>
      <div class="workflow-step ${currentStep === 'doing' ? 'current' : (doing === 0 && todo === 0 ? '' : '')}">
        <span class="step-icon">🔄</span> 处理中 (${doing})
      </div>
      <span class="workflow-arrow">→</span>
      <div class="workflow-step ${done > 0 ? 'done' : ''}">
        <span class="step-icon">✅</span> 已完成 (${done})
      </div>
    </div>
  `;
}

// ==========================================
// 5. 标题生成
// ==========================================
function genTitle() {
  const product = document.getElementById('t_product').value.trim();
  const features = document.getElementById('t_features').value.trim();
  const brand = document.getElementById('t_brand').value.trim();
  const platform = document.getElementById('t_platform').value;
  const style = document.getElementById('t_style').value;

  const container = document.getElementById('titleResults');
  if (!product) {
    container.innerHTML = '<div class="empty-state">输入产品信息后自动生成</div>';
    return;
  }

  const featList = features ? features.split(/[,，、]/).map(s => s.trim()).filter(Boolean) : [];
  const titles = genTitleVariants(product, featList, brand, platform, style);
  container.innerHTML = titles.map((t, i) => renderResultItem(t, i)).join('');
}

function genTitleVariants(product, features, brand, platform, style) {
  const variants = [];
  const maxLen = platform.includes('amazon') ? 200 : platform.includes('shopee') ? 120 : platform.includes('tiktok') ? 150 : 150;

  function make(text) { return text.length > maxLen ? text.slice(0, maxLen - 3) + '...' : text; }

  // Platform prefix/suffix helpers
  const pf = platform; // platform full code

  const templates = {
    standard: [
      () => [brand, product].filter(Boolean).join(' ') + (features.length ? ' - ' + features.slice(0, 3).join(' | ') : ''),
      () => product + (features.length ? ' with ' + features.slice(0, 2).join(' & ') : '') + (brand ? ' by ' + brand : ''),
      () => (features.length ? '[' + features.slice(0, 2).join('] [') + '] ' : '') + product + ' ' + (brand || ''),
    ],
    luxury: [
      () => `${brand || 'Premium'} ${product} — ${features.length ? features.slice(0, 2).join(', ') : 'Premium Quality'}`,
      () => `Luxury ${product} | ${features.length ? features[0] : 'Premium'} | ${brand || 'Top Brand'}`,
      () => `${brand ? brand + ' ' : ''}${product} – ${features.length ? features[0] : 'Premium Edition'} for Discerning Customers`,
    ],
    promo: [
      () => `🔥 ${features.length ? features[0] + ' ' : ''}${product} — ${features.length > 1 ? features[1] + ' ' : ''}Limited Time Offer!`,
      () => `⚡ Sale! ${brand ? brand + ' ' : ''}${product} | ${features.length ? features.slice(0, 2).join(' | ') : 'Best Price'}`,
      () => `🎉 ${product} Deal! ${features.length ? '✓' + features.slice(0, 3).join(' ✓') : ''}`,
    ],
    simple: [
      () => `${brand ? brand + ' ' : ''}${product}`,
      () => `${product} — ${features.length ? features[0] : 'High Quality'}`,
      () => `${product} | ${brand || ''} ${features.length ? features[0] : ''}`.trim(),
    ],
    trendy: [
      () => `🔥Trending: ${product} ${features.length ? '✨' + features[0] : ''} — ${brand || 'Hot Item'}`,
      () => `Must-Have! ${product} ${features.length ? features.slice(0, 2).map(f => '✔' + f).join(' ') : ''}`,
      () => `⚡Viral ${product} ${features.length ? '| ' + features[0] : ''} ${brand ? '| ' + brand : ''}`,
    ],
  };

  const selected = templates[style] || templates.standard;
  const results = selected.map(fn => make(fn()));

  // --- Platform-specific additions ---
  const pfGroup = pf.includes('amazon') ? 'amazon' : pf.includes('shopee') ? 'shopee' : pf.includes('tiktok') ? 'tiktok' : pf.includes('mercadolibre') ? 'mercadolibre' : pf.includes('lazada') ? 'lazada' : '';

  if (pfGroup === 'amazon') {
    if (pf === 'amazon_us') {
      results.push(make(`${product} ${features.join(' ')} ${brand || ''} - ${features[0] || 'Premium'} for Daily Use, Perfect Gift Idea`));
      results.push(make(`${brand || ''} ${product} ${features.slice(0, 2).join(' ')} - [Feature1] [Feature2] for [Scene1] [Scene2]`));
    } else if (pf === 'amazon_mx') {
      results.push(make(`${product} ${features.length ? 'con ' + features.slice(0, 2).join(' y ') : ''} - ${brand || 'Alta Calidad'}`));
      results.push(make(`${brand || ''} ${product} ${features.length ? features.slice(0, 2).join(' ') : ''} - [Característica] para [Escenario] - Envío Rápido`));
      results.push(make(`【Oferta】${product} ${features.length ? features[0] : ''} | ${brand || 'Marca Premium'} | Envío MX`));
    }
  } else if (pfGroup === 'tiktok') {
    if (pf === 'tiktok_us') {
      results.push(make(`🔥TikTok Shop — ${product} ${features.length ? '✨' + features[0] : ''} #tiktokmademebuyit`));
      results.push(make(`⚡Viral on TikTok! ${product} ${features.length ? features.slice(0, 2).map(f => '✔' + f).join(' ') : ''} Link in bio!`));
      results.push(make(`💥 ${product} — ${features.length ? features[0] + ' | ' + (features[1] || '') : 'TikTok Viral'} ⭐Fast Shipping`));
    } else if (pf === 'tiktok_my') {
      results.push(make(`🔥TikTok Shop MY — ${product} ${features.length ? '✨' + features[0] : ''} #tiktokmademebuyit #malaysia`));
      results.push(make(`${product} ${features.length ? features.slice(0, 2).join(' | ') : ''} — Viral di TikTok! 🚀 Fast Shipping MY`));
      results.push(make(`⚡${product} Promo Eksklusif! ${features.length ? '✔' + features.slice(0, 2).join(' ✔') : ''} #fyp`));
    }
  } else if (pfGroup === 'shopee') {
    if (pf === 'shopee_my') {
      results.push(make(`🔥HOT ${product} ✨${features.length ? features[0] : 'Best Seller'} 🇲🇾Ready Stock Fast Shipping`));
      results.push(make(`【Sale】${product} 🌟${features.length ? features.join('🌟') : ''} Free Shipping⚡`));
      results.push(make(`${product} — ${features.length ? features.slice(0, 2).join(' | ') : 'Best Seller'} ✅COD 🇲🇾Malaysia`));
    } else if (pf === 'shopee_mx') {
      results.push(make(`🔥Oferta ${product} ✨${features.length ? features[0] : 'Más Vendido'} 🇲🇽Envío Rápido`));
      results.push(make(`【Promo】${product} 🌟${features.length ? features.join('🌟') : ''} Envío Gratis⚡`));
      results.push(make(`${product} — ${features.length ? features.slice(0, 2).join(' | ') : 'Mejor Precio'} ✅Pago Seguro 🇲🇽`));
    }
  } else if (pfGroup === 'mercadolibre') {
    results.push(make(`${product} ${features.length ? features.slice(0, 2).join(' | ') : ''} — ${brand || 'Mejor Calidad'} 🇲🇽Envío Rápido`));
    results.push(make(`【Envío Gratis】${product} ${features.length ? features[0] : ''} | ${brand || 'Marca Premium'} | Mercado Libre MX`));
    results.push(make(`${brand || ''} ${product} ${features.length ? 'con ' + features.slice(0, 2).join(' y ') : ''} - ¡Compra Ahora!`));
    results.push(make(`⚡${product} en Oferta! ${features.length ? '✔' + features.slice(0, 3).join(' ✔') : ''} — Mercado Libre`));
  } else if (pfGroup === 'lazada') {
    results.push(make(`${product} | ${features.length ? features.slice(0, 2).join(' | ') : ''} | ${brand || ''} | 🇲🇾Local Seller`));
    results.push(make(`【Best Seller】${product} ${features.length ? '✔' + features[0] : ''} Fast Shipping Lazada`));
  }

  return [...new Set(results)].filter(Boolean).slice(0, 6);
}

// ==========================================
// 6. 描述生成
// ==========================================
function genDesc() {
  const product = document.getElementById('d_product').value.trim();
  const features = document.getElementById('d_features').value.trim();
  const scene = document.getElementById('d_scene').value.trim();
  const platform = document.getElementById('d_platform').value;
  const lang = document.getElementById('d_lang').value;
  const tone = document.getElementById('d_tone').value;

  const container = document.getElementById('descResults');
  if (!product) {
    container.innerHTML = '<div class="empty-state">输入产品信息后自动生成</div>';
    return;
  }

  const featList = features ? features.split('\n').map(s => s.trim()).filter(Boolean) : [];
  const sceneList = scene ? scene.split(/[,，、]/).map(s => s.trim()).filter(Boolean) : [];
  const results = genDescVariants(product, featList, sceneList, platform, lang, tone);
  container.innerHTML = results.map((r, i) => renderResultItem(r, i)).join('');
}

function genDescVariants(product, features, scenes, platform, lang, tone) {
  const results = [];
  const hasFeats = features.length > 0;
  const hasScenes = scenes.length > 0;

  // Language helpers
  const l = lang;

  if (platform === 'amazon') {
    const bullets = hasFeats ? features : ['High-quality materials', 'Exquisite craftsmanship', 'Durable and long-lasting'];
    const bulletText = bullets.map(f => `• ${f}`).join('\n');
    const intro = getAmazonIntro(product, tone, l);
    const scenesText = hasScenes ? getScenesText(scenes, l, 'Amazon') : (l === 'es' ? 'Perfecto para uso diario' : 'Perfect for everyday use');
    results.push(`${intro}\n\n${l === 'es' ? 'Características:' : l === 'zh' ? '产品特点:' : l === 'ms' ? 'Ciri-ciri:' : 'Features:'}\n${bulletText}\n\n${scenesText}`);
    results.push(`${l === 'es' ? 'Descripción del Producto' : l === 'zh' ? '产品描述' : l === 'ms' ? 'Penerangan Produk' : 'Product Description'}:\n\n${product}\n\n${l === 'es' ? 'Características principales:' : 'Key Features:'}\n${bullets.map(f => `✓ ${f}`).join('\n')}\n\n${scenesText}`);

  } else if (platform === 'shopee') {
    const emojis = ['✨', '🌟', '💫', '⭐', '🔥'];
    const featText = hasFeats ? features.map((f, i) => `${emojis[i % emojis.length]} ${f}`).join('\n') : '🌟 ' + (l === 'es' ? 'Producto de alta calidad' : 'High quality product');

    const shipping = l === 'ms' ? '\n💯 Jaminan Kualiti ⚡ Penghantaran Cepat 💬 Sila Tanya' :
                     l === 'es' ? '\n💯 Garantía de Calidad ⚡ Envío Rápido 💬 Consulta' :
                     '\n💯 Quality Guarantee ⚡ Fast Shipping 💬 Contact Us';
    results.push(`🔥 ${product} 🔥\n\n${featText}\n\n📌 ${hasScenes ? scenes.join(' | ') : (l === 'es' ? 'Varios escenarios' : 'Multiple scenarios')}${shipping}`);
    results.push(`【${product}】\n\n${hasFeats ? features.map(f => `✔️ ${f}`).join('\n') : '✔️ ' + (l === 'es' ? 'Garantía de calidad' : 'Quality assurance')}\n\n${l === 'ms' ? '📦 Stok Sedia\n💰 Harga Terbaik\n💬 Perkhidmatan' : l === 'es' ? '📦 Envío Rápido\n💰 Mejor Precio\n💬 Consulta' : '📦 Fast Shipping\n💰 Best Price\n💬 24/7 Support'}`);

  } else if (platform === 'lazada') {
    const checkItems = hasFeats ? features : (l === 'es' ? ['100% Auténtico'] : ['100% Authentic']);
    results.push(`${product}\n\n${checkItems.map(f => `✅ ${f}`).join('\n')}\n\n${l === 'ms' ? '📦 Penghantaran Cepat | 💯 Jaminan Kualiti | 🔄 Pulangan Mudah' : l === 'es' ? '📦 Envío Rápido | 💯 Garantía de Calidad | 🔄 Devoluciones Fáciles' : '📦 Fast Shipping | 💯 Quality Guaranteed | 🔄 Easy Returns'}`);

  } else if (platform === 'tiktok') {
    const hashtags = l === 'ms' ? '#tiktokmademebuyit #malaysia #fyp' :
                     l === 'es' ? '#tiktokmademebuyit #mexico #compras' :
                     '#tiktokmademebuyit #fyp #viral';
    results.push(`🔥🔥 ${product} 🔥🔥\n\n${hasFeats ? features.map(f => `✨ ${f}`).join('\n') : '✨ ' + (l === 'es' ? 'Producto Viral' : 'Must-have Item')}\n\n${hasScenes ? '📍 ' + scenes.join(' · ') : ''}\n👇 ${l === 'es' ? 'Compra Ahora' : 'Shop Now'} — Link in Bio!\n${hashtags}`);
    results.push(`⚡️TikTok Shop ⚡️\n\n${product}\n\n${hasFeats ? features.map(f => `✔️ ${f}`).join('\n') : ''}\n\n${l === 'es' ? '🚀 Envío Rápido' : '🚀 Fast Shipping'} | ${l === 'es' ? '💯 Garantía' : '💯 Top Quality'}\n${hashtags}`);
    results.push(`💥 ${l === 'es' ? 'REVIEW' : 'REVIEW'} 💥\n\n${product}\n\n${hasFeats ? features.slice(0, 3).map(f => `⭐ ${f}`).join('\n') : '⭐ ' + (l === 'es' ? 'Producto popular' : 'Popular Product')}\n\n${l === 'es' ? '🔗 Link en la biografía' : '🔗 Link in bio'} #fyp #tiktokshop`);

  } else if (platform === 'mercadolibre') {
    results.push(`${product}\n\n${hasFeats ? features.map(f => `✅ ${f}`).join('\n') : '✅ Producto de alta calidad'}\n\n${l === 'es' ? '📦 Envío Rápido a todo México\n💯 Garantía de Calidad\n🔄 Devolución Gratis\n💰 Mejor Precio Garantizado' : '📦 Fast Shipping to Mexico\n💯 Quality Guarantee\n🔄 Free Returns\n💰 Best Price Guaranteed'}`);
    results.push(`🇲🇽 ${l === 'es' ? 'Mercado Libre México' : 'Mercado Libre Mexico'} 🇲🇽\n\n${product}\n\n${l === 'es' ? 'Características:' : 'Features:'}\n${hasFeats ? features.map((f, i) => `${i + 1}. ${f}`).join('\n') : '1. Alta calidad'}\n\n${l === 'es' ? '⭐ Compra con confianza — Mercado Libre' : '⭐ Buy with confidence — Mercado Libre'}`);
  }

  return results.slice(0, 4);
}

function getAmazonIntro(product, tone, lang) {
  const intros = {
    formal: {
      en: `${product} — High-quality product designed to bring convenience and comfort to your daily life.`,
      es: `${product} — Producto de alta calidad diseñado para brindar comodidad y conveniencia a su vida diaria.`,
      zh: `${product} — 高品质产品，为您的日常生活带来便利与舒适。`,
      ms: `${product} — Produk berkualiti tinggi direka untuk memberikan keselesaan dan kemudahan dalam kehidupan harian anda.`,
    },
    friendly: {
      en: `Hey everyone! Today I'm excited to recommend this ${product} — it's absolutely amazing!`,
      es: `¡Hola a todos! Hoy les recomiendo este ${product} — ¡es realmente increíble!`,
      zh: `大家好！今天给大家推荐这款${product}，真的超级好用！`,
      ms: `Hai semua! Hari ini saya nak recommend ${product} ini — memang awesome!`,
    },
    promo: {
      en: `🔥🔥 ${product} — ON SALE NOW! Grab yours today! 🔥🔥`,
      es: `🔥🔥 ${product} — ¡EN OFERTA AHORA! ¡Consigue el tuyo! 🔥🔥`,
      zh: `🔥🔥 ${product} 火热销售中！赶快入手吧！ 🔥🔥`,
      ms: `🔥🔥 ${product} — SEDANG JUALAN! Dapatkan sekarang! 🔥🔥`,
    },
    trendy: {
      en: `✨ ${product} — The trendsetter's choice! Elevate your style today ✨`,
      es: `✨ ${product} — ¡La elección de los trendsetters! Eleva tu estilo hoy ✨`,
      zh: `✨ ${product} — 潮流之选！今天就来提升你的风格 ✨`,
      ms: `✨ ${product} — Pilihan trendi! Tingkatkan gaya anda hari ini ✨`,
    },
  };
  return intros[tone]?.[lang] || intros.formal.en;
}

function getScenesText(scenes, lang, platform) {
  const prefix = {
    en: 'Perfect for: ',
    es: 'Perfecto para: ',
    zh: '适用场景: ',
    ms: 'Sesuai untuk: ',
  }[lang] || 'Perfect for: ';
  return prefix + scenes.join(lang === 'zh' ? '、' : ', ');
}

// ==========================================
// 7. 关键词工具
// ==========================================
function genKeywords() {
  const core = document.getElementById('k_core').value.trim();
  const related = document.getElementById('k_related').value.trim();
  const platform = document.getElementById('k_platform').value;
  const lang = document.getElementById('k_lang').value;

  const container = document.getElementById('keywordResults');
  if (!core) {
    container.innerHTML = '<div class="empty-state">输入核心词后自动拓展</div>';
    return;
  }

  const relatedList = related ? related.split(/[,，、]/).map(s => s.trim()).filter(Boolean) : [];
  const keywords = genKeywordVariants(core, relatedList, platform, lang);

  container.innerHTML = `
    <div style="margin-bottom:10px;font-size:12px;color:var(--gray-400);">共 ${keywords.length} 个关键词</div>
    <div class="keyword-grid">
      ${keywords.map(k => `<span class="keyword-chip" onclick="copyText(this,'${k.replace(/'/g, "\\'")}')">${k}</span>`).join('')}
    </div>
  `;
}

function genKeywordVariants(core, related, platform, lang) {
  const words = new Set();

  // Base variations
  words.add(core);
  if (lang === 'en') {
    words.add('best ' + core); words.add('cheap ' + core); words.add('top ' + core);
    words.add('new ' + core); words.add(core + ' for sale'); words.add('buy ' + core);
    words.add('affordable ' + core); words.add('premium ' + core);
    words.add(core + ' price'); words.add(core + ' review'); words.add(core + ' near me');
    words.add(core + ' online'); words.add('discount ' + core); words.add('sale ' + core);
    words.add('trending ' + core); words.add('best selling ' + core);
    words.add(core + ' 2024'); words.add(core + ' 2025');
    words.add('where to buy ' + core); words.add(core + ' for beginners');
  } else if (lang === 'es') {
    words.add('mejor ' + core); words.add('barato ' + core); words.add(core + ' barato');
    words.add(core + ' en oferta'); words.add('comprar ' + core); words.add(core + ' precio');
    words.add(core + ' opiniones'); words.add(core + ' cerca de mí');
    words.add(core + ' en línea'); words.add(core + ' envío gratis');
    words.add('nuevo ' + core); words.add('premium ' + core);
    words.add(core + ' original'); words.add('donde comprar ' + core);
    words.add('lo mejor ' + core); words.add(core + ' oferta');
  } else if (lang === 'zh') {
    words.add('最新' + core); words.add('便宜' + core); words.add('优质' + core);
    words.add('推荐' + core); words.add(core + '价格'); words.add(core + '测评');
    words.add(core + '哪款好'); words.add('高性价比' + core);
    words.add(core + '批发'); words.add(core + '品牌'); words.add('热销' + core);
    words.add(core + '官网'); words.add(core + '2025新款');
  }

  // Platform-specific
  if (platform === 'amazon') {
    if (lang === 'en') { words.add(core + ' with fast shipping'); words.add('amazon ' + core); words.add(core + ' prime'); }
    if (lang === 'es') { words.add(core + ' amazon'); words.add(core + ' envío rápido'); }
  } else if (platform === 'shopee') {
    if (lang === 'en') { words.add(core + ' shopee'); words.add(core + ' free shipping'); words.add(core + ' cod'); }
    if (lang === 'ms') { words.add(core + ' murah'); words.add(core + ' original'); }
    if (lang === 'es') { words.add(core + ' shopee'); words.add(core + ' envío gratis'); }
  } else if (platform === 'lazada') {
    words.add(core + ' lazada'); words.add(core + ' free delivery');
  } else if (platform === 'tiktok') {
    if (lang === 'en') { words.add(core + ' tiktok'); words.add('tiktok viral ' + core); words.add(core + ' tiktok shop'); }
    if (lang === 'es') { words.add(core + ' tiktok'); words.add(core + ' viral tiktok'); words.add(core + ' tiktok shop'); }
    if (lang === 'ms') { words.add(core + ' tiktok'); words.add('viral tiktok ' + core); }
  } else if (platform === 'mercadolibre') {
    words.add(core + ' mercadolibre'); words.add(core + ' mercado libre');
    words.add(core + ' méxico'); words.add(core + ' envío méxico');
  }

  // Combine with related
  for (const r of related) {
    words.add(core + ' ' + r); words.add(r + ' ' + core);
    words.add(core + ' with ' + r); words.add('best ' + core + ' ' + r);
  }

  return [...words].filter(Boolean).slice(0, 60);
}

// ==========================================
// 8. 文案模板
// ==========================================
const TEMPLATES = [
  // --- Amazon ---
  { platform: 'amazon', type: 'title', title: 'Amazon US 标准标题格式', content: '[品牌] + [产品名称] + [核心特征] + [适用场景] + [包装信息]' },
  { platform: 'amazon', type: 'title', title: 'Amazon 长尾词标题', content: '[产品] with [Feature1] [Feature2] for [场景1] [场景2] — [卖点] [容量/数量]' },
  { platform: 'amazon', type: 'title', title: 'Amazon Mexico 标题 (ES)', content: '[Marca] [Producto] con [Característica1] y [Característica2] para [Escenario] — [Beneficio Clave]' },
  { platform: 'amazon', type: 'desc', title: 'Amazon 五点描述格式', content: '• [Feature 1]\n• [Feature 2]\n• [Feature 3]\n• [Feature 4]\n• [Feature 5]' },
  { platform: 'amazon', type: 'desc', title: 'Amazon A+ 描述风格', content: '[Product Name]\n\n[一段吸引人的介绍]\n\n✓ 卖点1\n✓ 卖点2\n✓ 卖点3\n\n[适用场景说明]' },

  // --- TikTok ---
  { platform: 'tiktok', type: 'title', title: 'TikTok US 爆款标题', content: '🔥TikTok Shop — [产品] ✨[卖点] #tiktokmademebuyit' },
  { platform: 'tiktok', type: 'title', title: 'TikTok MY 马来语标题', content: '[Produk] — [Ciri1] | [Ciri2] — Viral di TikTok! #fyp #malaysia' },
  { platform: 'tiktok', type: 'desc', title: 'TikTok Shop 描述格式', content: '🔥🔥 [Product] 🔥🔥\n\n✨ Feature 1\n✨ Feature 2\n\n👇 Shop Now — Link in Bio!\n#tiktokshop #viral' },
  { platform: 'tiktok', type: 'desc', title: 'TikTok 种草描述', content: '💥 REVIEW 💥\n\n[Product]\n\n⭐ Feature 1\n⭐ Feature 2\n⭐ Feature 3\n\n🔗 Link in bio #fyp #tiktokshop' },

  // --- Shopee ---
  { platform: 'shopee', type: 'title', title: 'Shopee MY 热卖标题', content: '🔥HOT [产品] ✨[卖点1] 🇲🇾现货 免运⚡' },
  { platform: 'shopee', type: 'title', title: 'Shopee MX 促销标题', content: '🔥Oferta [Producto] ✨[Característica] 🇲🇽Envío Rápido' },
  { platform: 'shopee', type: 'title', title: 'Shopee 促销标题', content: '限时优惠! [产品] [折扣]%OFF 原价[XX] 现价[XX] [地区]现货' },
  { platform: 'shopee', type: 'desc', title: 'Shopee 描述格式', content: '🔥 [产品名称] 🔥\n\n🌟 卖点1\n🌟 卖点2\n🌟 卖点3\n\n📌 适用场景\n\n💯 品质保证\n⚡ 快速发货\n💬 欢迎咨询' },
  { platform: 'shopee', type: 'desc', title: 'Shopee 简洁描述', content: '【产品名称】\n\n✔️ 卖点1\n✔️ 卖点2\n✔️ 卖点3\n\n📦 现货秒发\n💰 价格优惠\n💬 在线客服' },

  // --- Mercado Libre ---
  { platform: 'mercadolibre', type: 'title', title: 'Mercado Libre 标题 (ES)', content: '[Producto] [Característica1] | [Característica2] — [Marca] 🇲🇽Envío Rápido' },
  { platform: 'mercadolibre', type: 'title', title: 'Mercado Libre 促销标题', content: '【Envío Gratis】[Producto] [Característica] | [Marca] | Mercado Libre MX' },
  { platform: 'mercadolibre', type: 'desc', title: 'Mercado Libre 描述格式', content: '[Producto]\n\n✅ Característica 1\n✅ Característica 2\n✅ Característica 3\n\n📦 Envío Rápido a todo México\n💯 Garantía de Calidad\n🔄 Devolución Gratis\n💰 Mejor Precio Garantizado' },
  { platform: 'mercadolibre', type: 'desc', title: 'Mercado Libre 信任描述', content: '🇲🇽 Mercado Libre México\n\n[Producto]\n\nCaracterísticas:\n1. Feature 1\n2. Feature 2\n\n⭐ Compra con confianza — Mercado Libre' },

  // --- Lazada ---
  { platform: 'lazada', type: 'title', title: 'Lazada 标题格式', content: '[产品] | [卖点1] | [卖点2] | [品牌] | 🇲🇾 Local Seller' },
  { platform: 'lazada', type: 'desc', title: 'Lazada 描述格式', content: '[产品名称]\n\n✅ [Feature 1]\n✅ [Feature 2]\n✅ [Feature 3]\n\n📦 Fast Shipping\n💯 Quality Guarantee\n🔄 Easy Returns' },

  // --- General ---
  { platform: 'general', type: 'title', title: '通用标题公式', content: '公式1: [品牌] [产品] — [核心卖点] | [次要卖点]\n公式2: [卖点1] [卖点2] [产品] for [目标人群]\n公式3: [形容词] [产品] with [特征]' },
  { platform: 'general', type: 'desc', title: '通用描述框架', content: '开头: 一句话吸引注意力\n\n中间:\n- 卖点1 (说明+好处)\n- 卖点2 (说明+好处)\n- 卖点3 (说明+好处)\n\n结尾: 行动号召(立即购买/了解更多)' },
];

function renderTemplates() {
  const grid = document.getElementById('templateGrid');
  grid.innerHTML = TEMPLATES.map(t => {
    const badgeClass = t.platform === 'amazon' ? 'amazon' : t.platform === 'shopee' ? 'shopee' : t.platform === 'lazada' ? 'lazada' : t.platform === 'tiktok' ? 'tiktok' : t.platform === 'mercadolibre' ? 'mercadolibre' : 'general';
    const badgeLabel = t.platform === 'amazon' ? 'Amazon' : t.platform === 'shopee' ? 'Shopee' : t.platform === 'lazada' ? 'Lazada' : t.platform === 'tiktok' ? 'TikTok' : t.platform === 'mercadolibre' ? 'Mercado Libre' : '通用';
    return `
      <div class="template-card" data-platform="${t.platform}" data-type="${t.type}">
        <span class="t-badge ${badgeClass}">${badgeLabel}</span>
        <div class="t-title">${t.title}</div>
        <div class="t-content">${t.content}</div>
        <div class="t-footer">
          <span style="font-size:12px;color:var(--gray-400);">${t.type === 'title' ? '🏷️ 标题' : '📝 描述'}</span>
          <button class="copy-btn" onclick="copyText(this, \`${t.content.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`)">📋 复制</button>
        </div>
      </div>
    `;
  }).join('');
}

function filterTpl(el, filter) {
  document.querySelectorAll('#tplFilters .tag').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.template-card').forEach(card => {
    if (filter === 'all') { card.style.display = 'block'; return; }
    const match = card.dataset.platform === filter || card.dataset.type === filter;
    card.style.display = match ? 'block' : 'none';
  });
}

// ==========================================
// 9. 批量生成
// ==========================================
function genBatch() {
  const input = document.getElementById('b_list').value.trim();
  const platform = document.getElementById('b_platform').value;
  const lang = document.getElementById('b_lang').value;

  const container = document.getElementById('batchResults');
  if (!input) {
    container.innerHTML = '<div class="empty-state">输入产品列表后自动批量生成</div>';
    return;
  }

  const lines = input.split('\n').map(s => s.trim()).filter(Boolean);
  let html = `<div style="margin-bottom:10px;font-size:12px;color:var(--gray-400);">${lines.length} 个产品</div>`;

  for (const line of lines) {
    const parts = line.split(',');
    const name = parts[0].trim();
    const feats = parts[1] ? parts[1].split('|').map(s => s.trim()).filter(Boolean) : [];

    const titles = genTitleVariants(name, feats, '', platform, 'standard');
    const descs = genDescVariants(name, feats, [], platform, lang, 'formal');

    let content = `🏷️ ${titles[0] || name}\n`;
    content += `${descs[0] || ''}\n`;

    html += `<div class="batch-item">
      <div class="b-name">📦 ${name}</div>
      <div class="b-content">${content.replace(/\n/g, '<br>')}</div>
      <button class="copy-btn" onclick="copyText(this, \`${content.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`)">📋 复制</button>
    </div>`;
  }

  container.innerHTML = html;
}

// ==========================================
// 10. 数据统计
// ==========================================
function renderStats() {
  const grid = document.getElementById('statsGrid');
  const tasks = getTasks();

  const total = tasks.length;
  const todo = tasks.filter(t => t.col === 'todo').length;
  const doing = tasks.filter(t => t.col === 'doing').length;
  const done = tasks.filter(t => t.col === 'done').length;
  const pct = total ? Math.round(done / total * 100) : 0;

  // Per-platform breakdown
  const platforms = {};
  tasks.forEach(t => {
    platforms[t.platform] = platforms[t.platform] || { total: 0, done: 0 };
    platforms[t.platform].total++;
    if (t.col === 'done') platforms[t.platform].done++;
  });

  const platformLabels = {
    amazon: 'Amazon', tiktok: 'TikTok', shopee: 'Shopee',
    lazada: 'Lazada', mercadolibre: 'Mercado Libre', general: '通用'
  };

  const platformCards = Object.entries(platforms).map(([k, v]) => {
    const p = v.total ? Math.round(v.done / v.total * 100) : 0;
    return `
      <div class="stats-card">
        <div class="stat-value">${p}%</div>
        <div class="stat-label">${platformLabels[k] || k}</div>
        <div class="stat-sub">${v.done}/${v.total} 完成</div>
      </div>
    `;
  }).join('');

  grid.innerHTML = `
    <div class="stats-card">
      <div class="stat-value">${total}</div>
      <div class="stat-label">总任务数</div>
      <div class="stat-sub">所有分类任务</div>
    </div>
    <div class="stats-card">
      <div class="stat-value" style="color:var(--accent);">${todo}</div>
      <div class="stat-label">待处理</div>
      <div class="stat-sub">等待开始</div>
    </div>
    <div class="stats-card">
      <div class="stat-value" style="color:var(--primary);">${doing}</div>
      <div class="stat-label">进行中</div>
      <div class="stat-sub">正在处理</div>
    </div>
    <div class="stats-card">
      <div class="stat-value" style="color:var(--success);">${done}</div>
      <div class="stat-label">已完成</div>
      <div class="stat-sub">完成率 ${pct}%</div>
    </div>
    ${platformCards}
  `;
}

// ==========================================
// 11. 导出报告
// ==========================================
function exportReport() {
  const tasks = getTasks();
  const done = tasks.filter(t => t.col === 'done');
  const lines = ['电商运营工作台 — 任务报告'];
  lines.push(`生成时间: ${new Date().toLocaleString()}`);
  lines.push(`总任务: ${tasks.length} | 已完成: ${done.length} | 完成率: ${tasks.length ? Math.round(done.length/tasks.length*100) : 0}%`);
  lines.push('');
  lines.push('已完成任务:');
  done.forEach(t => {
    lines.push(`  ✅ ${t.title} (${t.platform})`);
    if (t.desc) lines.push(`     描述: ${t.desc}`);
  });
  lines.push('');
  lines.push('待处理/进行中:');
  tasks.filter(t => t.col !== 'done').forEach(t => {
    lines.push(`  ${t.col === 'doing' ? '🔄' : '📋'} ${t.title} (${t.platform})`);
  });

  const text = lines.join('\n');
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  toast('报告已复制到剪贴板');
}

// ==========================================
// 12. 工具函数
// ==========================================
function renderResultItem(text, index) {
  const safe = text.replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<div class="result-item">
    <div class="result-text">${text.replace(/\n/g, '<br>')}</div>
    <div class="result-meta">
      <span>#${index + 1} · ${text.length} 字符</span>
      <button class="copy-btn" onclick="copyText(this, \`${safe}\`)">📋 复制</button>
    </div>
  </div>`;
}

function copyText(el, text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  el.textContent = '✅ 已复制'; el.classList.add('copied');
  setTimeout(() => { el.textContent = '📋 复制'; el.classList.remove('copied'); }, 1500);
}

function copyAll(tab) {
  let text = '';
  const container = document.getElementById(
    tab === 'title' ? 'titleResults' :
    tab === 'desc' ? 'descResults' :
    tab === 'keyword' ? 'keywordResults' : 'batchResults'
  );
  if (tab === 'keyword') {
    const chips = container.querySelectorAll('.keyword-chip');
    text = [...chips].map(c => c.textContent).join('\n');
  } else {
    const items = container.querySelectorAll('.result-item .result-text, .batch-item .b-content');
    text = [...items].map(el => el.textContent.trim()).join('\n\n---\n\n');
  }
  if (!text) return;
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  toast('✅ 已复制全部内容');
}

// ==========================================
// 13. 生成默认示例
// ==========================================
function setExampleValues() {
  document.getElementById('t_product').value = '无线蓝牙耳机';
  document.getElementById('t_features').value = '主动降噪, 30小时续航, 舒适佩戴';
  genTitle();
  document.getElementById('d_product').value = '无线蓝牙耳机';
  document.getElementById('d_features').value = '主动降噪功能，隔绝外界噪音\n30小时超长续航，一周一充\n人体工学设计，舒适佩戴不压耳';
  document.getElementById('d_scene').value = '通勤、运动、办公';
  genDesc();
  document.getElementById('k_core').value = '无线耳机';
  document.getElementById('k_related').value = '蓝牙, 降噪, 运动';
  genKeywords();
  document.getElementById('b_list').value = 'Wireless Earbuds,Noise Cancelling|Comfort Fit|Long Battery\nPhone Case,Shockproof|Slim|Clear\nPower Bank,Fast Charging|20000mAh|Portable';
  genBatch();
}

// Also expose setExampleValues globally so inline onclick works
window.setExampleValues = setExampleValues;

// ==========================================
// 14. 自动执行机器人 (Bot Engine)
// ==========================================
const BOT = {
  running: false,
  paused: false,
  queue: [],
  currentIndex: 0,
  results: [],
  log: [],
  timer: null,
  speed: 800, // ms between tasks
};

// --- Task action mapping ---
// Each task's title is matched against keywords to determine what action to take
const BOT_ACTIONS = [
  { match: /标题|title|titulo/i, action: 'genTitle', desc: '生成优化标题' },
  { match: /描述|desc|description/i, action: 'genDesc', desc: '生成产品描述' },
  { match: /关键词|keyword|palabra/i, action: 'genKeyword', desc: '拓展关键词' },
  { match: /批量|batch/i, action: 'genBatch', desc: '批量生成文案' },
  { match: /上架|listing|list/i, action: 'genListing', desc: '生成上架文案（标题+描述）' },
  { match: /优化|optimize/i, action: 'genOptimize', desc: '优化现有文案' },
  { match: /促销|promo|sale/i, action: 'genPromo', desc: '生成促销文案' },
  { match: /文案|copy/i, action: 'genCopy', desc: '生成综合文案' },
];

// --- Bot Logging ---
function botLog(msg, type) {
  const time = new Date().toLocaleTimeString();
  const entry = `[${time}] ${msg}`;
  BOT.log.push({ time, msg, type: type || 'info' });
  const logEl = document.getElementById('botLog');
  if (logEl) {
    const colors = { info: 'var(--gray-500)', success: 'var(--success)', error: '#dc2626', doing: 'var(--primary)', warn: 'var(--accent)' };
    const color = colors[type] || colors.info;
    const div = document.createElement('div');
    div.style.color = color;
    div.textContent = entry;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }
}

function botClearLog() {
  BOT.log = [];
  const logEl = document.getElementById('botLog');
  if (logEl) logEl.innerHTML = '';
}

function botSetStatus(text) {
  const el = document.getElementById('botStatus');
  if (el) el.textContent = text;
}

// --- Build task queue from kanban ---
function botBuildQueue() {
  const tasks = getTasks();
  // Process todo and doing tasks, excluding already-completed
  BOT.queue = tasks.filter(t => t.col === 'todo' || t.col === 'doing');
  BOT.currentIndex = 0;
  return BOT.queue.length;
}

// --- Determine action for a task ---
function botDetectAction(task) {
  const title = task.title + ' ' + (task.desc || '');
  for (const a of BOT_ACTIONS) {
    if (a.match.test(title)) return a;
  }
  // Fallback based on platform
  return { action: 'genListing', desc: '生成上架文案' };
}

// --- Execute a single task ---
function botExecuteTask(task) {
  const action = botDetectAction(task);
  const platform = task.platform;
  const product = task.title.replace(/优化|生成|上架|描述|标题|关键词|促销|文案|批量/g, '').trim() || '产品';

  botLog(`[${BOT.currentIndex + 1}/${BOT.queue.length}] ${task.title}`, 'doing');
  botLog(`  平台: ${platform} | 动作: ${action.desc}`, 'info');
  botSetStatus(`正在执行: ${task.title}`);

  const results = [];
  const autoGen = document.getElementById('botAutoGen').checked;
  const storeResult = document.getElementById('botStoreResult').checked;

  if (!autoGen) {
    // Just mark as done without generating
    botLog('  跳过生成（自动生成已关闭）', 'warn');
    return { task, action, generated: false, results: [] };
  }

  // Map features based on task context
  const featList = getPlatformFeatures(platform);

  try {
    let genResults = [];

    switch (action.action) {
      case 'genTitle': {
        genResults = genTitleVariants(product, featList, '', platform, 'standard');
        results.push(...genResults.map(r => ({ type: 'title', content: r })));
        botLog(`  ✅ 生成 ${genResults.length} 个标题变体`, 'success');
        break;
      }
      case 'genDesc': {
        const scenes = getPlatformScenes(platform);
        const lang = platform === 'mercadolibre' ? 'es' : platform === 'shopee_my' || platform === 'tiktok_my' ? 'ms' : 'en';
        genResults = genDescVariants(product, featList, scenes, platform.replace(/_.+$/, ''), lang, 'formal');
        results.push(...genResults.map(r => ({ type: 'desc', content: r })));
        botLog(`  ✅ 生成 ${genResults.length} 个描述变体`, 'success');
        break;
      }
      case 'genKeyword': {
        const kwLang = platform === 'mercadolibre' ? 'es' : 'en';
        const kwPlatform = platform.replace(/_.+$/, '');
        genResults = genKeywordVariants(product, featList, kwPlatform, kwLang);
        results.push({ type: 'keywords', content: genResults.join(', ') });
        botLog(`  ✅ 生成 ${genResults.length} 个关键词`, 'success');
        break;
      }
      case 'genListing':
      case 'genOptimize':
      case 'genCopy': {
        // Generate both title and description
        const titleResults = genTitleVariants(product, featList, '', platform, 'standard');
        results.push(...titleResults.slice(0, 3).map(r => ({ type: 'title', content: r })));
        const scenes = getPlatformScenes(platform);
        const lang = platform === 'mercadolibre' ? 'es' : 'en';
        const descResults = genDescVariants(product, featList, scenes, platform.replace(/_.+$/, ''), lang, 'formal');
        results.push(...descResults.slice(0, 2).map(r => ({ type: 'desc', content: r })));
        botLog(`  ✅ 生成 ${titleResults.length} 个标题 + ${descResults.length} 个描述`, 'success');
        break;
      }
      case 'genPromo': {
        genResults = genTitleVariants(product, featList, '', platform, 'promo');
        results.push(...genResults.map(r => ({ type: 'promo', content: r })));
        botLog(`  ✅ 生成 ${genResults.length} 个促销文案`, 'success');
        break;
      }
      case 'genBatch': {
        const bPlatform = platform.replace(/_.+$/, '');
        const bLang = platform === 'mercadolibre' ? 'es' : 'en';
        const bTitles = genTitleVariants(product, featList, '', bPlatform, 'standard');
        const bDescs = genDescVariants(product, featList, [], bPlatform, bLang, 'formal');
        results.push({ type: 'batch_title', content: bTitles[0] || '' });
        results.push({ type: 'batch_desc', content: bDescs[0] || '' });
        botLog(`  ✅ 批量生成完成`, 'success');
        break;
      }
      default: {
        genResults = genTitleVariants(product, featList, '', platform, 'standard');
        results.push(...genResults.map(r => ({ type: 'title', content: r })));
        botLog(`  ✅ 生成 ${genResults.length} 个标题`, 'success');
      }
    }

    // Store results
    const resultEntry = {
      taskId: task.id,
      taskTitle: task.title,
      platform: platform,
      action: action.action,
      results: results,
      timestamp: Date.now(),
    };

    if (storeResult) {
      BOT.results.push(resultEntry);
      // Persist to localStorage
      try {
        const stored = JSON.parse(localStorage.getItem('bot_results') || '[]');
        stored.push(resultEntry);
        localStorage.setItem('bot_results', JSON.stringify(stored));
      } catch {}
    }

    // Mark task done if auto-move is on
    if (document.getElementById('botAutoMove').checked) {
      moveTask(task.id, 'done');
    }

    return { task, action, generated: true, results };

  } catch (e) {
    botLog(`  ❌ 执行失败: ${e.message}`, 'error');
    return { task, action, generated: false, error: e.message };
  }
}

// --- Helper: Platform-specific feature examples ---
function getPlatformFeatures(platform) {
  const pf = platform.includes('amazon') ? 'amazon' :
             platform.includes('tiktok') ? 'tiktok' :
             platform.includes('shopee') ? 'shopee' :
             platform.includes('mercadolibre') ? 'mercadolibre' : 'general';
  const map = {
    amazon: ['High Quality', 'Durable', 'Easy to Use'],
    tiktok: ['Trending', 'Must-Have', 'Viral'],
    shopee: ['Best Seller', 'Affordable', 'Fast Shipping'],
    mercadolibre: ['Alta Calidad', 'Envío Rápido', 'Mejor Precio'],
    lazada: ['100% Authentic', 'Fast Delivery', 'Best Price'],
    general: ['Quality', 'Affordable', 'Reliable'],
  };
  return map[pf] || map.general;
}

function getPlatformScenes(platform) {
  const pf = platform.includes('amazon') ? 'amazon' :
             platform.includes('tiktok') ? 'tiktok' :
             platform.includes('shopee') ? 'shopee' :
             platform.includes('mercadolibre') ? 'mercadolibre' : 'general';
  const map = {
    amazon: ['Daily Use', 'Home', 'Office'],
    tiktok: ['Daily Life', 'Travel', 'Home'],
    shopee: ['Daily Use', 'Gift', 'Travel'],
    mercadolibre: ['Uso Diario', 'Hogar', 'Oficina'],
    lazada: ['Daily Use', 'Home', 'Office'],
    general: ['Daily Use', 'Home', 'Office'],
  };
  return map[pf] || map.general;
}

// --- Bot main execution ---
function botStart() {
  if (BOT.running) return;

  const count = botBuildQueue();
  if (count === 0) {
    toast('没有待处理的任务!');
    return;
  }

  BOT.running = true;
  BOT.paused = false;
  botClearLog();
  botLog(`🤖 机器人启动 — 发现 ${count} 个待处理任务`, 'info');

  document.getElementById('botStartBtn').textContent = '⏳ 执行中...';
  document.getElementById('botStartBtn').disabled = true;
  document.getElementById('botPauseBtn').disabled = false;
  document.getElementById('botPauseBtn').style.opacity = '1';
  document.getElementById('botStopBtn').disabled = false;
  document.getElementById('botStopBtn').style.opacity = '1';
  botSetStatus(`正在处理 1/${count}...`);

  botProcessNext();
}

function botProcessNext() {
  if (!BOT.running || BOT.paused) return;

  if (BOT.currentIndex >= BOT.queue.length) {
    botComplete();
    return;
  }

  const task = BOT.queue[BOT.currentIndex];
  botExecuteTask(task);
  BOT.currentIndex++;

  // Schedule next task
  BOT.timer = setTimeout(() => {
    if (BOT.running && !BOT.paused) {
      const total = BOT.queue.length;
      botSetStatus(`正在处理 ${BOT.currentIndex + 1}/${total}...`);
      botProcessNext();
    }
  }, BOT.speed);
}

function botPause() {
  if (!BOT.running) return;
  BOT.paused = !BOT.paused;

  if (BOT.paused) {
    document.getElementById('botPauseBtn').textContent = '▶ 继续';
    botSetStatus('已暂停');
    botLog('⏸ 已暂停', 'warn');
    if (BOT.timer) { clearTimeout(BOT.timer); BOT.timer = null; }
  } else {
    document.getElementById('botPauseBtn').textContent = '⏸ 暂停';
    const total = BOT.queue.length;
    botSetStatus(`继续执行 ${BOT.currentIndex + 1}/${total}...`);
    botLog('▶ 继续执行', 'info');
    botProcessNext();
  }
}

function botStop() {
  if (!BOT.running) return;
  BOT.running = false;
  BOT.paused = false;
  if (BOT.timer) { clearTimeout(BOT.timer); BOT.timer = null; }
  document.getElementById('botStartBtn').textContent = '▶ 开始执行任务';
  document.getElementById('botStartBtn').disabled = false;
  document.getElementById('botPauseBtn').disabled = true;
  document.getElementById('botPauseBtn').style.opacity = '0.4';
  document.getElementById('botStopBtn').disabled = true;
  document.getElementById('botStopBtn').style.opacity = '0.4';
  botLog('⏹ 已手动停止', 'warn');
  botSetStatus('已停止');
  toast('机器人已停止');
}

function botComplete() {
  BOT.running = false;
  document.getElementById('botStartBtn').textContent = '▶ 开始执行任务';
  document.getElementById('botStartBtn').disabled = false;
  document.getElementById('botPauseBtn').disabled = true;
  document.getElementById('botPauseBtn').style.opacity = '0.4';
  document.getElementById('botStopBtn').disabled = true;
  document.getElementById('botStopBtn').style.opacity = '0.4';

  const total = BOT.results.length;
  const failed = BOT.log.filter(l => l.type === 'error').length;

  botLog(`🎉 机器人执行完毕!`, 'success');
  botLog(`  完成: ${total} 个任务 | 失败: ${failed} 个`, failed > 0 ? 'warn' : 'success');
  botSetStatus(`已完成 ${total} 个任务${failed > 0 ? ` (${failed} 个失败)` : ''}`);

  // Show result summary
  showBotSummary();

  // Refresh kanban
  renderKanban();
  updateProgress();
  toast(`🤖 机器人完成 ${total} 个任务`);
}

// --- Bot results summary ---
function showBotSummary() {
  if (BOT.results.length === 0) return;

  const logEl = document.getElementById('botLog');
  const summaryDiv = document.createElement('div');
  summaryDiv.style.cssText = 'margin-top:8px;padding:8px 10px;background:var(--success-light);border-radius:4px;border:1px solid var(--success);font-family:inherit;';

  let summary = '✅ 生成结果摘要:\n';
  for (const r of BOT.results.slice(-5)) { // Show last 5
    const counts = {};
    r.results.forEach(rs => { counts[rs.type] = (counts[rs.type] || 0) + 1; });
    const detail = Object.entries(counts).map(([k, v]) => `${k}:${v}`).join(', ');
    summary += `  • ${r.taskTitle} (${r.platform}) — ${detail}\n`;
  }
  if (BOT.results.length > 5) summary += `  ...以及 ${BOT.results.length - 5} 个其他结果\n`;
  summary += '\n💡 切换到对应标签页查看生成内容';

  summaryDiv.textContent = summary;
  logEl.appendChild(summaryDiv);
  logEl.scrollTop = logEl.scrollHeight;
}

// --- View bot results ---
function botViewResults() {
  const stored = JSON.parse(localStorage.getItem('bot_results') || '[]');
  if (stored.length === 0) {
    toast('暂无执行结果');
    return;
  }

  let text = '🤖 机器人执行结果\n';
  text += `共 ${stored.length} 个任务\n${'='.repeat(30)}\n\n`;

  for (const r of stored) {
    text += `【${r.taskTitle}】(平台: ${r.platform})\n`;
    r.results.forEach(rs => {
      text += `  [${rs.type}] ${rs.content}\n`;
    });
    text += '\n';
  }

  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  toast('结果已复制到剪贴板');
}

// --- Bot controls UI helper ---
function botToggleSection() {
  const log = document.getElementById('botLog');
  if (log) log.style.display = log.style.display === 'none' ? 'block' : 'none';
}

// ==========================================
// 15. 跨境达人建联 (Influencer)
// ==========================================
const INF_PLATFORMS = {
  tiktok: { label: 'TikTok', emoji: '🎵', badge: 'tiktok' },
  instagram: { label: 'Instagram', emoji: '📸', badge: 'instagram' },
  youtube: { label: 'YouTube', emoji: '🎬', badge: 'youtube' },
  whatsapp: { label: 'WhatsApp', emoji: '💬', badge: 'whatsapp' },
  telegram: { label: 'Telegram', emoji: '✈️', badge: 'telegram' },
  other: { label: '其他', emoji: '🌐', badge: 'other' },
};
const INF_STATUSES = [
  { id: 'pending', label: '待联系', icon: '📋' },
  { id: 'contacted', label: '已联系', icon: '📤' },
  { id: 'replied', label: '已回复', icon: '💬' },
  { id: 'negotiating', label: '洽谈中', icon: '🤝' },
  { id: 'collaborated', label: '已合作', icon: '✅' },
  { id: 'unsuitable', label: '不适合', icon: '❌' },
];
const INF_DEFAULTS = [
  { name: 'Sofia Martinez', platform: 'tiktok', handle: '@sofiamx', followers: '245K', niche: '美妆护肤', status: 'pending', tags: ['墨西哥', '美妆', '腰部'], notes: 'TikTok Mexico 美妆类达人，内容风格偏测评' },
  { name: 'Carlos Vega', platform: 'tiktok', handle: '@carlosvega_oficial', followers: '120K', niche: '3C数码', status: 'contacted', tags: ['墨西哥', '数码', '科技'], notes: '已发第一封合作邮件，等待回复' },
  { name: 'Maya Chen', platform: 'instagram', handle: '@mayachen', followers: '56K', niche: '家居生活', status: 'pending', tags: ['美国', '家居', '生活'], notes: 'Instagram 家居博主，粉丝互动率高' },
  { name: 'TikTok Fams', platform: 'tiktok', handle: '@tiktokfams_my', followers: '380K', niche: '母婴亲子', status: 'replied', tags: ['马来西亚', '母婴', '头部'], notes: '已回复报价，等待进一步洽谈' },
  { name: 'Luna Kim', platform: 'youtube', handle: '@lunakim', followers: '89K', niche: '时尚穿搭', status: 'negotiating', tags: ['美国', '时尚', '腰部'], notes: '洽谈中，合作方案已发' },
];

function loadInfluencers() {
  try {
    const data = localStorage.getItem('inf_list');
    if (data) return JSON.parse(data);
  } catch {}
  // Seed defaults
  const seeded = INF_DEFAULTS.map((d, i) => ({
    id: 'inf_' + Date.now() + '_' + i,
    name: d.name, platform: d.platform, handle: d.handle,
    followers: d.followers, niche: d.niche, contact: '',
    status: d.status, tags: d.tags || [], notes: d.notes || '',
    log: [], createdAt: Date.now(),
  }));
  localStorage.setItem('inf_list', JSON.stringify(seeded));
  return seeded;
}

function saveInfluencers(list) {
  localStorage.setItem('inf_list', JSON.stringify(list));
}

// --- Render ---
function renderInfluencers() {
  const grid = document.getElementById('infGrid');
  const search = document.getElementById('infSearch').value.toLowerCase().trim();
  const platform = document.getElementById('infPlatformFilter').value;
  const status = document.getElementById('infStatusFilter').value;

  let list = loadInfluencers();

  // Filters
  if (search) list = list.filter(inf =>
    inf.name.toLowerCase().includes(search) ||
    inf.niche.toLowerCase().includes(search) ||
    inf.platform.toLowerCase().includes(search) ||
    inf.handle.toLowerCase().includes(search) ||
    (inf.tags || []).some(t => t.toLowerCase().includes(search))
  );
  if (platform !== 'all') list = list.filter(inf => inf.platform === platform);
  if (status !== 'all') list = list.filter(inf => inf.status === status);

  if (list.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">没有匹配的达人，试试不同的搜索条件</div>';
  } else {
    grid.innerHTML = list.map(inf => renderInfCard(inf)).join('');
  }

  renderInfStats();
}

function renderInfCard(inf) {
  const pf = INF_PLATFORMS[inf.platform] || INF_PLATFORMS.other;
  const st = INF_STATUSES.find(s => s.id === inf.status) || INF_STATUSES[0];
  const avatarColor = getAvatarColor(inf.name);
  const initials = inf.name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  const lastContact = inf.log.length > 0
    ? new Date(inf.log[inf.log.length - 1].date).toLocaleDateString()
    : '未联系';

  return `
    <div class="inf-card" data-id="${inf.id}">
      <div class="ic-actions">
        <button onclick="event.stopPropagation();openInfLog('${inf.id}')" title="添加跟进">📝</button>
        <button onclick="event.stopPropagation();openInfEdit('${inf.id}')" title="编辑">✏️</button>
        <button onclick="event.stopPropagation();deleteInf('${inf.id}')" title="删除">🗑</button>
      </div>
      <div class="ic-top">
        <div class="ic-avatar" style="background:${avatarColor};">${initials}</div>
        <div class="ic-info">
          <div class="ic-name">${inf.name}</div>
          <div class="ic-platform">
            ${pf.emoji} <span class="pf-badge ${pf.badge}">${pf.label}</span>
            ${inf.handle}
          </div>
        </div>
      </div>
      <div class="ic-body" onclick="openInfDetail('${inf.id}')">
        <div class="ic-row"><span class="ic-label">粉丝</span> ${inf.followers || '-'}</div>
        <div class="ic-row"><span class="ic-label">领域</span> ${inf.niche || '-'}</div>
        <div class="ic-row"><span class="ic-label">联系</span> ${inf.contact || '-'}</div>
        ${inf.tags && inf.tags.length ? `<div class="ic-tags">${inf.tags.map(t => `<span class="ic-tag">${t}</span>`).join('')}</div>` : ''}
      </div>
      <div class="ic-footer" onclick="openInfDetail('${inf.id}')">
        <span class="ic-status ${st.id}">${st.icon} ${st.label}</span>
        <span style="font-size:11px;color:var(--gray-400);">${lastContact}</span>
      </div>
    </div>
  `;
}

function getAvatarColor(name) {
  const colors = ['#1a73e8', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#db2777', '#0891b2', '#be123c'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

// --- Stats ---
function renderInfStats() {
  const el = document.getElementById('infStats');
  const list = loadInfluencers();
  const total = list.length;
  const pending = list.filter(i => i.status === 'pending').length;
  const contacted = list.filter(i => i.status === 'contacted').length;
  const replied = list.filter(i => i.status === 'replied').length;
  const collaborated = list.filter(i => i.status === 'collaborated').length;

  el.innerHTML = `
    <div class="inf-stat"><div class="is-value">${total}</div><div class="is-label">📋 总达人</div></div>
    <div class="inf-stat pending"><div class="is-value">${pending}</div><div class="is-label">📋 待联系</div></div>
    <div class="inf-stat contacted"><div class="is-value">${contacted}</div><div class="is-label">📤 已联系</div></div>
    <div class="inf-stat replied"><div class="is-value">${replied}</div><div class="is-label">💬 已回复</div></div>
    <div class="inf-stat collaborated"><div class="is-value">${collaborated}</div><div class="is-label">✅ 已合作</div></div>
  `;
}

// --- Modal: Add / Edit ---
let editingInfId = null;

function openInfModal(id) {
  editingInfId = id || null;
  const modal = document.getElementById('infModal');
  const title = document.getElementById('infModalTitle');
  title.textContent = id ? '编辑达人' : '添加达人';
  modal.style.display = 'flex';

  if (id) {
    const list = loadInfluencers();
    const inf = list.find(i => i.id === id);
    if (!inf) return;
    document.getElementById('infName').value = inf.name;
    document.getElementById('infPlatform').value = inf.platform;
    document.getElementById('infHandle').value = inf.handle;
    document.getElementById('infFollowers').value = inf.followers;
    document.getElementById('infNiche').value = inf.niche;
    document.getElementById('infContact').value = inf.contact;
    document.getElementById('infStatus').value = inf.status;
    document.getElementById('infTags').value = (inf.tags || []).join(', ');
    document.getElementById('infNotes').value = inf.notes;
  } else {
    ['infName','infPlatform','infHandle','infFollowers','infNiche','infContact','infTags','infNotes'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = id === 'infStatus' ? 'pending' : id === 'infPlatform' ? 'tiktok' : '';
    });
  }
}

function closeInfModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('infModal').style.display = 'none';
  editingInfId = null;
}

function saveInf() {
  const name = document.getElementById('infName').value.trim();
  if (!name) { toast('请输入达人名称'); return; }

  const data = {
    name,
    platform: document.getElementById('infPlatform').value,
    handle: document.getElementById('infHandle').value.trim(),
    followers: document.getElementById('infFollowers').value.trim(),
    niche: document.getElementById('infNiche').value.trim(),
    contact: document.getElementById('infContact').value.trim(),
    status: document.getElementById('infStatus').value,
    tags: document.getElementById('infTags').value.split(/[,，、]/).map(s => s.trim()).filter(Boolean),
    notes: document.getElementById('infNotes').value.trim(),
  };

  let list = loadInfluencers();

  if (editingInfId) {
    const idx = list.findIndex(i => i.id === editingInfId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...data };
    }
    toast('✅ 达人信息已更新');
  } else {
    data.id = 'inf_' + Date.now();
    data.log = [];
    data.createdAt = Date.now();
    list.push(data);
    toast('✅ 达人已添加');
  }

  saveInfluencers(list);
  closeInfModal();
  renderInfluencers();
}

function deleteInf(id) {
  if (!confirm('确定删除这位达人?')) return;
  let list = loadInfluencers();
  list = list.filter(i => i.id !== id);
  saveInfluencers(list);
  renderInfluencers();
  toast('已删除');
}

// --- Detail Modal ---
function openInfDetail(id) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === id);
  if (!inf) return;

  const pf = INF_PLATFORMS[inf.platform] || INF_PLATFORMS.other;
  const st = INF_STATUSES.find(s => s.id === inf.status) || INF_STATUSES[0];
  const modal = document.getElementById('infDetailModal');
  document.getElementById('infDetailTitle').textContent = `🤝 ${inf.name}`;
  modal.style.display = 'flex';

  const logHtml = inf.log.length > 0
    ? inf.log.map(l => `
      <div class="cl-item">
        <div class="cl-date">${new Date(l.date).toLocaleString()} · ${l.method || '其他'}</div>
        <div class="cl-note">${l.note || '无记录'}</div>
      </div>
    `).join('')
    : '<div style="font-size:12px;color:var(--gray-400);padding:8px 0;">暂无跟进记录</div>';

  document.getElementById('infDetailContent').innerHTML = `
    <div class="inf-detail-section">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        <div class="ic-avatar" style="background:${getAvatarColor(inf.name)};width:52px;height:52px;font-size:22px;">${inf.name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase()}</div>
        <div>
          <div style="font-size:17px;font-weight:600;">${inf.name}</div>
          <div style="font-size:13px;color:var(--gray-400);">${pf.emoji} ${pf.label} · ${inf.handle || ''} · ${inf.followers || '-'} 粉丝</div>
          <span class="ic-status ${st.id}" style="margin-top:4px;display:inline-block;">${st.icon} ${st.label}</span>
        </div>
      </div>
    </div>
    <div class="inf-detail-section">
      <h4>📋 基本信息</h4>
      <div class="inf-detail-info">
        <div class="di-item"><div class="di-label">领域/品类</div>${inf.niche || '-'}</div>
        <div class="di-item"><div class="di-label">联系方式</div>${inf.contact || '-'}</div>
        <div class="di-item"><div class="di-label">标签</div>${(inf.tags||[]).join('、') || '-'}</div>
        <div class="di-item"><div class="di-label">添加时间</div>${new Date(inf.createdAt).toLocaleDateString()}</div>
      </div>
    </div>
    ${inf.notes ? `<div class="inf-detail-section"><h4>📝 备注</h4><div style="font-size:13px;color:var(--gray-500);">${inf.notes}</div></div>` : ''}
    <div class="inf-detail-section">
      <h4>📝 跟进记录</h4>
      <div class="inf-contact-log">${logHtml}</div>
      <div class="inf-add-log-row">
        <select id="infLogMethod" style="width:auto;min-width:80px;">
          <option value="DM">DM</option><option value="Email">Email</option>
          <option value="WhatsApp">WhatsApp</option><option value="WeChat">微信</option>
          <option value="电话">电话</option><option value="其他">其他</option>
        </select>
        <input type="text" id="infLogNote" placeholder="跟进内容..." style="flex:1;">
        <button class="btn btn-sm btn-primary" onclick="addInfLog('${inf.id}')">添加</button>
      </div>
    </div>
  `;

  document.getElementById('infDetailFooter').innerHTML = `
    <button class="btn" onclick="closeInfDetail()">关闭</button>
    <button class="btn" onclick="openInfEdit('${inf.id}');closeInfDetail();">✏️ 编辑</button>
    <button class="btn btn-primary" onclick="copyInf('${inf.id}')">📋 复制信息</button>
  `;
}

function closeInfDetail(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('infDetailModal').style.display = 'none';
}

// --- Quick edit from card ---
function openInfEdit(id) {
  closeInfDetail();
  setTimeout(() => openInfModal(id), 100);
}

// --- Contact Log ---
function openInfLog(id) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === id);
  if (!inf) return;

  const method = prompt('跟进方式 (DM/Email/WhatsApp/微信/电话/其他):', 'DM');
  if (!method) return;
  const note = prompt('跟进内容:');
  if (!note) return;

  inf.log.push({ date: Date.now(), method, note });
  saveInfluencers(list);
  renderInfluencers();
  toast('跟进记录已添加');
}

function addInfLog(id) {
  const method = document.getElementById('infLogMethod').value;
  const note = document.getElementById('infLogNote').value.trim();
  if (!note) { toast('请输入跟进内容'); return; }

  const list = loadInfluencers();
  const inf = list.find(i => i.id === id);
  if (!inf) return;

  inf.log.push({ date: Date.now(), method, note });
  inf.status = inf.status === 'pending' ? 'contacted' : inf.status === 'contacted' ? 'replied' : inf.status;
  saveInfluencers(list);

  document.getElementById('infLogNote').value = '';
  renderInfluencers();
  openInfDetail(id);
  toast('跟进记录已添加');
}

// --- Copy influencer info ---
function copyInf(id) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === id);
  if (!inf) return;
  const pf = INF_PLATFORMS[inf.platform] || INF_PLATFORMS.other;
  const text = `${inf.name} | ${pf.label} | ${inf.handle} | ${inf.followers}粉丝 | ${inf.niche || ''}`;
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  toast('已复制达人信息');
}

// --- Init filters ---
function initInfFilters() {
  const pfFilter = document.getElementById('infPlatformFilter');
  if (pfFilter) {
    Object.entries(INF_PLATFORMS).forEach(([k, v]) => {
      const opt = document.createElement('option');
      opt.value = k; opt.textContent = `${v.emoji} ${v.label}`;
      pfFilter.appendChild(opt);
    });
  }
  const stFilter = document.getElementById('infStatusFilter');
  if (stFilter) {
    INF_STATUSES.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id; opt.textContent = `${s.icon} ${s.label}`;
      stFilter.appendChild(opt);
    });
  }
  // Init product filters
  initProdFilters();
}

// ==========================================
// 15b. 产品库 (Product Catalog)
// ==========================================
const PROD_PLATFORMS = {
  mercadolibre: { label: 'Mercado Libre MX', emoji: '🇲🇽' },
  tiktokmx: { label: 'TikTok Shop MX', emoji: '🎵' },
  shopee_mx: { label: 'Shopee MX', emoji: '🛒' },
  amazon_mx: { label: 'Amazon Mexico', emoji: '📦' },
};
const PRODUCT_DEFAULTS = [
  { name: 'Audífonos Inalámbricos Bluetooth 5.3', platform: 'mercadolibre', sku: 'MLM-12345', price: '$399', category: '电子', status: 'active', link: '', notes: 'Cancelación de ruido, 30h batería, Ideal para videos TikTok' },
  { name: 'Crema Facial con Ácido Hialurónico', platform: 'tiktokmx', sku: 'TK-67890', price: '$249', category: '美妆', status: 'active', link: '', notes: 'Hidratante, anti-edad, perfecto para reviews de belleza' },
  { name: 'Cargador Portátil 20000mAh', platform: 'mercadolibre', sku: 'MLM-54321', price: '$599', category: '电子', status: 'active', link: '', notes: 'Carga rápida, delgado, ideal para viajeros' },
  { name: 'Soporte para Teléfono con Anillo', platform: 'shopee_mx', sku: 'SHP-99999', price: '$89', category: '配件', status: 'active', link: '', notes: 'Ajustable, elegante, unboxing content friendly' },
  { name: 'Set de Maquillaje 12 Piezas', platform: 'tiktokmx', sku: 'TK-77777', price: '$459', category: '美妆', status: 'draft', link: '', notes: 'Para tutoriales y demos en vivo' },
];

function loadProducts() {
  try {
    const data = localStorage.getItem('prod_list');
    if (data) return JSON.parse(data);
  } catch {}
  const seeded = PRODUCT_DEFAULTS.map((d, i) => ({
    id: 'prod_' + Date.now() + '_' + i,
    name: d.name, platform: d.platform, sku: d.sku,
    price: d.price, category: d.category, status: d.status,
    link: d.link, notes: d.notes, createdAt: Date.now(),
  }));
  localStorage.setItem('prod_list', JSON.stringify(seeded));
  return seeded;
}

function saveProducts(list) {
  localStorage.setItem('prod_list', JSON.stringify(list));
}

// --- Sub-navigation ---
function switchInfSub(name) {
  document.querySelectorAll('.inf-subitem').forEach(s => s.classList.remove('active'));
  document.querySelector(`.inf-subitem[data-sub="${name}"]`).classList.add('active');
  document.querySelectorAll('.inf-sub').forEach(s => s.classList.remove('active'));
  document.getElementById(`infSub-${name}`).classList.add('active');
  if (name === 'products') renderProducts();
  if (name === 'collab') renderCollab();
}

// --- Render Products ---
function renderProducts() {
  const grid = document.getElementById('prodGrid');
  const search = document.getElementById('prodSearch').value.toLowerCase().trim();
  const platform = document.getElementById('prodPlatformFilter').value;
  const status = document.getElementById('prodStatusFilter').value;

  let list = loadProducts();
  if (search) list = list.filter(p =>
    p.name.toLowerCase().includes(search) ||
    p.sku.toLowerCase().includes(search) ||
    p.category.toLowerCase().includes(search)
  );
  if (platform !== 'all') list = list.filter(p => p.platform === platform);
  if (status !== 'all') list = list.filter(p => p.status === status);

  if (list.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">没有匹配的产品，试试不同的搜索条件</div>';
  } else {
    grid.innerHTML = list.map(p => renderProdCard(p)).join('');
  }
  renderProdStats();
}

function renderProdCard(p) {
  const pf = PROD_PLATFORMS[p.platform] || { label: p.platform, emoji: '📦' };
  const colors = { mercadolibre: '#fff0db', tiktokmx: '#fce4ec', shopee_mx: '#d1e7dd', amazon_mx: '#fff3cd' };
  const icons = { mercadolibre: '🇲🇽', tiktokmx: '🎵', shopee_mx: '🛒', amazon_mx: '📦' };
  const infs = loadInfluencers();
  const linkedCount = infs.filter(i => (i.products || []).some(lp => lp.productId === p.id)).length;
  const statusLabels = { active: '在售', inactive: '下架', draft: '草稿' };
  return `
    <div class="prod-card">
      <div class="pc-actions">
        <button onclick="event.stopPropagation();openProdEdit('${p.id}')">✏️</button>
        <button onclick="event.stopPropagation();deleteProd('${p.id}')">🗑</button>
      </div>
      <div class="pc-top">
        <div class="pc-icon" style="background:${colors[p.platform] || 'var(--gray-100)'};">${icons[p.platform] || '📦'}</div>
        <div class="pc-info">
          <div class="pc-name">${p.name}</div>
          <div class="pc-platform">${pf.emoji} ${pf.label} · ${p.sku || '无SKU'}</div>
        </div>
      </div>
      <div class="pc-body">
        <div class="pc-row"><span class="pc-label">价格</span> <span>${p.price || '-'} MXN</span></div>
        <div class="pc-row"><span class="pc-label">品类</span> <span>${p.category || '-'}</span></div>
        ${linkedCount > 0 ? `<div class="pc-row"><span class="pc-label">关联达人</span> <span style="color:var(--primary);">${linkedCount} 人</span></div>` : ''}
      </div>
      <div class="pc-footer">
        <span class="pc-status ${p.status}">${statusLabels[p.status] || p.status}</span>
        <span class="pc-stats">${p.link ? '🔗 有链接' : '📝 无链接'}</span>
      </div>
    </div>
  `;
}

function renderProdStats() {
  const el = document.getElementById('prodStats');
  const list = loadProducts();
  const total = list.length;
  const active = list.filter(p => p.status === 'active').length;
  const mexCount = list.filter(p => p.platform === 'mercadolibre' || p.platform === 'tiktokmx').length;
  const linked = loadInfluencers().filter(i => (i.products || []).length > 0).length;
  el.innerHTML = `
    <div class="inf-stat"><div class="is-value">${total}</div><div class="is-label">📦 总产品</div></div>
    <div class="inf-stat collaborated"><div class="is-value">${active}</div><div class="is-label">✅ 在售中</div></div>
    <div class="inf-stat contacted"><div class="is-value">${mexCount}</div><div class="is-label">🇲🇽 墨西哥店</div></div>
    <div class="inf-stat replied"><div class="is-value">${linked}</div><div class="is-label">🤝 关联达人</div></div>
  `;
}

// --- Product Modal ---
let editingProdId = null;

function openProdModal() {
  editingProdId = null;
  document.getElementById('prodModalTitle').textContent = '添加产品';
  document.getElementById('prodModal').style.display = 'flex';
  ['prodName','prodSku','prodPrice','prodCategory','prodLink','prodNotes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('prodPlatform').value = 'mercadolibre';
  document.getElementById('prodStatus').value = 'active';
}

function openProdEdit(id) {
  editingProdId = id;
  const list = loadProducts();
  const p = list.find(x => x.id === id);
  if (!p) return;
  document.getElementById('prodModalTitle').textContent = '编辑产品';
  document.getElementById('prodModal').style.display = 'flex';
  document.getElementById('prodName').value = p.name;
  document.getElementById('prodPlatform').value = p.platform;
  document.getElementById('prodSku').value = p.sku;
  document.getElementById('prodPrice').value = p.price;
  document.getElementById('prodCategory').value = p.category;
  document.getElementById('prodStatus').value = p.status;
  document.getElementById('prodLink').value = p.link;
  document.getElementById('prodNotes').value = p.notes;
}

function closeProdModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('prodModal').style.display = 'none';
  editingProdId = null;
}

function saveProd() {
  const name = document.getElementById('prodName').value.trim();
  if (!name) { toast('请输入产品名称'); return; }
  const data = {
    name,
    platform: document.getElementById('prodPlatform').value,
    sku: document.getElementById('prodSku').value.trim(),
    price: document.getElementById('prodPrice').value.trim(),
    category: document.getElementById('prodCategory').value.trim(),
    status: document.getElementById('prodStatus').value,
    link: document.getElementById('prodLink').value.trim(),
    notes: document.getElementById('prodNotes').value.trim(),
  };
  let list = loadProducts();
  if (editingProdId) {
    const idx = list.findIndex(p => p.id === editingProdId);
    if (idx >= 0) { list[idx] = { ...list[idx], ...data }; }
    toast('✅ 产品已更新');
  } else {
    data.id = 'prod_' + Date.now();
    data.createdAt = Date.now();
    list.push(data);
    toast('✅ 产品已添加');
  }
  saveProducts(list);
  closeProdModal();
  renderProducts();
}

function deleteProd(id) {
  if (!confirm('确定删除这个产品?')) return;
  let list = loadProducts();
  list = list.filter(p => p.id !== id);
  saveProducts(list);
  let infs = loadInfluencers();
  infs.forEach(i => {
    if (i.products) i.products = i.products.filter(lp => lp.productId !== id);
  });
  saveInfluencers(infs);
  renderProducts();
  toast('已删除');
}

function initProdFilters() {
  const pfEl = document.getElementById('prodPlatformFilter');
  if (pfEl) {
    Object.entries(PROD_PLATFORMS).forEach(([k, v]) => {
      const opt = document.createElement('option');
      opt.value = k; opt.textContent = `${v.emoji} ${v.label}`;
      pfEl.appendChild(opt);
    });
  }
  const psEl = document.getElementById('prodStatusFilter');
  if (psEl) {
    ['active','inactive','draft'].forEach(s => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = { active: '✅ 在售', inactive: '❌ 下架', draft: '📝 草稿' }[s] || s;
      psEl.appendChild(opt);
    });
  }
}

// ==========================================
// 15c. 达人-产品关联 & 合作看板
// ==========================================

// Updated openInfDetail with product linking
openInfDetail = function(id) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === id);
  if (!inf) return;
  const pf = INF_PLATFORMS[inf.platform] || INF_PLATFORMS.other;
  const st = INF_STATUSES.find(s => s.id === inf.status) || INF_STATUSES[0];
  const modal = document.getElementById('infDetailModal');
  document.getElementById('infDetailTitle').textContent = `🤝 ${inf.name}`;
  modal.style.display = 'flex';

  const products = loadProducts();
  const linkedProds = (inf.products || []).map(lp => {
    const prod = products.find(p => p.id === lp.productId);
    if (!prod) return null;
    const pf2 = PROD_PLATFORMS[prod.platform] || { label: '', emoji: '📦' };
    const sLabels = { pending_sample: '⏳ 待寄样', sent_sample: '📤 已寄样', received: '📬 已收到', published: '🎉 已发布' };
    return { lp, prod, pf: pf2, sLabels };
  }).filter(Boolean);

  const prodsHtml = linkedProds.length > 0
    ? linkedProds.map(({ lp, prod, pf: pf2, sLabels }) => `
      <div class="inf-prod-link">
        <span style="font-size:16px;">${pf2.emoji}</span>
        <span class="ipl-name">${prod.name}</span>
        <span class="ipl-status">
          <select onchange="updateLinkStatus('${inf.id}','${prod.id}',this.value)">
            ${Object.entries(sLabels).map(([k, v]) => `<option value="${k}" ${lp.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </span>
        <span class="ipl-remove" onclick="removeProductLink('${inf.id}','${prod.id}')">✕</span>
      </div>
    `).join('')
    : '<div style="font-size:12px;color:var(--gray-400);padding:4px 0;">暂未关联产品。先在产品库添加产品。</div>';

  const availProds = products.filter(p => !(inf.products || []).some(lp => lp.productId === p.id));
  const availHtml = availProds.length > 0
    ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        <select id="linkProdSelect" style="width:auto;flex:1;min-width:120px;">
          ${availProds.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
        </select>
        <button class="btn btn-sm btn-primary" onclick="addProductLink('${inf.id}')">关联此产品</button>
      </div>`
    : '';

  const logHtml = inf.log && inf.log.length > 0
    ? inf.log.map(l => `
      <div class="cl-item">
        <div class="cl-date">${new Date(l.date).toLocaleString()} · ${l.method || '其他'}</div>
        <div class="cl-note">${l.note || '无记录'}</div>
      </div>
    `).join('')
    : '<div style="font-size:12px;color:var(--gray-400);padding:8px 0;">暂无跟进记录</div>';

  document.getElementById('infDetailContent').innerHTML = `
    <div class="inf-detail-section">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        <div class="ic-avatar" style="background:${getAvatarColor(inf.name)};width:52px;height:52px;font-size:22px;">${inf.name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase()}</div>
        <div>
          <div style="font-size:17px;font-weight:600;">${inf.name}</div>
          <div style="font-size:13px;color:var(--gray-400);">${pf.emoji} ${pf.label} · ${inf.handle || ''} · ${inf.followers || '-'} 粉丝</div>
          <span class="ic-status ${st.id}" style="margin-top:4px;display:inline-block;">${st.icon} ${st.label}</span>
        </div>
      </div>
    </div>
    <div class="inf-detail-section">
      <h4>📋 基本信息</h4>
      <div class="inf-detail-info">
        <div class="di-item"><div class="di-label">领域/品类</div>${inf.niche || '-'}</div>
        <div class="di-item"><div class="di-label">联系方式</div>${inf.contact || '-'}</div>
        <div class="di-item"><div class="di-label">标签</div>${(inf.tags||[]).join('、') || '-'}</div>
        <div class="di-item"><div class="di-label">添加时间</div>${new Date(inf.createdAt).toLocaleDateString()}</div>
      </div>
    </div>
    <div class="inf-detail-section">
      <h4>📦 关联产品 (墨西哥店铺)</h4>
      <div class="inf-prod-links">${prodsHtml}</div>
      ${availHtml}
    </div>
    ${inf.notes ? `<div class="inf-detail-section"><h4>📝 备注</h4><div style="font-size:13px;color:var(--gray-500);white-space:pre-wrap;">${inf.notes}</div></div>` : ''}
    <div class="inf-detail-section">
      <h4>📝 跟进记录</h4>
      <div class="inf-contact-log">${logHtml}</div>
      <div class="inf-add-log-row">
        <select id="infLogMethod" style="width:auto;min-width:80px;">
          <option value="DM">DM</option><option value="Email">Email</option><option value="WhatsApp">WhatsApp</option><option value="WeChat">微信</option><option value="电话">电话</option><option value="其他">其他</option>
        </select>
        <input type="text" id="infLogNote" placeholder="跟进内容..." style="flex:1;">
        <button class="btn btn-sm btn-primary" onclick="addInfLog('${inf.id}')">添加</button>
      </div>
    </div>
  `;
  document.getElementById('infDetailFooter').innerHTML = `
    <button class="btn" onclick="closeInfDetail()">关闭</button>
    <button class="btn" onclick="openInfEdit('${inf.id}');closeInfDetail();">✏️ 编辑</button>
    <button class="btn btn-primary" onclick="copyInf('${inf.id}')">📋 复制信息</button>
  `;
};

// --- Product Link Management ---
function addProductLink(infId) {
  const select = document.getElementById('linkProdSelect');
  if (!select) return;
  const productId = select.value;
  const list = loadInfluencers();
  const inf = list.find(i => i.id === infId);
  if (!inf) return;
  if (!inf.products) inf.products = [];
  if (inf.products.some(lp => lp.productId === productId)) {
    toast('该产品已关联'); return;
  }
  inf.products.push({ productId, status: 'pending_sample' });
  saveInfluencers(list);
  openInfDetail(infId);
  renderInfluencers();
  toast('✅ 产品已关联');
}

function removeProductLink(infId, productId) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === infId);
  if (!inf) return;
  inf.products = (inf.products || []).filter(lp => lp.productId !== productId);
  saveInfluencers(list);
  openInfDetail(infId);
  renderInfluencers();
}

function updateLinkStatus(infId, productId, status) {
  const list = loadInfluencers();
  const inf = list.find(i => i.id === infId);
  if (!inf) return;
  const lp = (inf.products || []).find(x => x.productId === productId);
  if (lp) lp.status = status;
  saveInfluencers(list);
  renderCollab();
}

// --- Collaboration Board ---
function renderCollab() {
  const board = document.getElementById('collabBoard');
  const infs = loadInfluencers();
  const products = loadProducts();
  const collabs = [];
  infs.forEach(inf => {
    (inf.products || []).forEach(lp => {
      const prod = products.find(p => p.id === lp.productId);
      if (prod) collabs.push({ inf, prod, status: lp.status, productId: lp.productId, infId: inf.id });
    });
  });
  const el = document.getElementById('collabStats');
  const total = collabs.length;
  const pending = collabs.filter(c => c.status === 'pending_sample').length;
  const sent = collabs.filter(c => c.status === 'sent_sample').length;
  const published = collabs.filter(c => c.status === 'published').length;
  el.innerHTML = `
    <div class="inf-stat"><div class="is-value">${total}</div><div class="is-label">🔗 合作总数</div></div>
    <div class="inf-stat pending"><div class="is-value">${pending}</div><div class="is-label">⏳ 待寄样</div></div>
    <div class="inf-stat contacted"><div class="is-value">${sent}</div><div class="is-label">📤 已寄样</div></div>
    <div class="inf-stat collaborated"><div class="is-value">${published}</div><div class="is-label">🎉 已发布</div></div>
  `;
  if (collabs.length === 0) {
    board.innerHTML = '<div class="empty-state">还没有合作关联，在达人详情中关联产品即可在此查看</div>';
    return;
  }
  const sLabels = { pending_sample: '⏳ 待寄样', sent_sample: '📤 已寄样', received: '📬 已收到', published: '🎉 已发布' };
  board.innerHTML = collabs.map(c => {
    const pf = INF_PLATFORMS[c.inf.platform] || INF_PLATFORMS.other;
    const ppf = PROD_PLATFORMS[c.prod.platform] || { emoji: '📦', label: '' };
    const lastLog = c.inf.log && c.inf.log.length > 0
      ? new Date(c.inf.log[c.inf.log.length - 1].date).toLocaleDateString() : '-';
    return `
      <div class="collab-item">
        <div class="col-inf">
          <div class="col-name">${pf.emoji} ${c.inf.name}</div>
          <div class="col-platform">${c.inf.handle} · ${c.inf.followers}粉丝</div>
        </div>
        <div class="col-prod">
          <div class="col-pname">${ppf.emoji} ${c.prod.name}</div>
          <div class="col-pplatform">${c.prod.sku || '无SKU'} · ${c.prod.price || '-'} MXN</div>
        </div>
        <div class="col-status"><span class="cs-badge ${c.status}">${sLabels[c.status] || c.status}</span></div>
        <div class="col-date"><div>最近跟进</div><div>${lastLog}</div></div>
      </div>
    `;
  }).join('');
}

// Ensure new influencers have products array
const _origSaveInf = saveInf;
saveInf = function() {
  const name = document.getElementById('infName').value.trim();
  if (!name) { toast('请输入达人名称'); return; }
  const data = {
    name, platform: document.getElementById('infPlatform').value,
    handle: document.getElementById('infHandle').value.trim(),
    followers: document.getElementById('infFollowers').value.trim(),
    niche: document.getElementById('infNiche').value.trim(),
    contact: document.getElementById('infContact').value.trim(),
    status: document.getElementById('infStatus').value,
    tags: document.getElementById('infTags').value.split(/[,，、]/).map(s => s.trim()).filter(Boolean),
    notes: document.getElementById('infNotes').value.trim(),
  };
  let list = loadInfluencers();
  if (editingInfId) {
    const idx = list.findIndex(i => i.id === editingInfId);
    if (idx >= 0) list[idx] = { ...list[idx], ...data };
    toast('✅ 达人信息已更新');
  } else {
    data.id = 'inf_' + Date.now();
    data.log = [];
    data.products = [];
    data.createdAt = Date.now();
    list.push(data);
    toast('✅ 达人已添加');
  }
  saveInfluencers(list);
  closeInfModal();
  renderInfluencers();
};

// ==========================================
// 16. n8n 工作流集成
// ==========================================
const N8N_EVENTS = [
  { id: 'task_created', label: '📋 任务创建', icon: '📋', defaultUrl: '/webhook/task-created' },
  { id: 'task_completed', label: '✅ 任务完成', icon: '✅', defaultUrl: '/webhook/task-completed' },
  { id: 'inf_added', label: '🤝 达人添加', icon: '🤝', defaultUrl: '/webhook/influencer-added' },
  { id: 'prod_added', label: '📦 产品添加', icon: '📦', defaultUrl: '/webhook/product-added' },
  { id: 'title_generated', label: '🏷️ 标题生成', icon: '🏷️', defaultUrl: '/webhook/title-generated' },
  { id: 'desc_generated', label: '📝 描述生成', icon: '📝', defaultUrl: '/webhook/desc-generated' },
  { id: 'bot_complete', label: '🤖 机器人完成', icon: '🤖', defaultUrl: '/webhook/bot-complete' },
];

function loadN8nConfig() {
  try { return JSON.parse(localStorage.getItem('n8n_config')) || { host: '', apiKey: '', webhooks: {} }; }
  catch { return { host: '', apiKey: '', webhooks: {} }; }
}

function saveN8nConfig() {
  const config = loadN8nConfig();
  config.host = document.getElementById('n8nHost').value.trim();
  config.apiKey = document.getElementById('n8nApiKey').value.trim();
  localStorage.setItem('n8n_config', JSON.stringify(config));
  renderN8nWebhooks();
  updateN8nStatus();
}

function getWebhookUrl(eventId) {
  const config = loadN8nConfig();
  if (config.webhooks && config.webhooks[eventId]) return config.webhooks[eventId];
  return '';
}

function setWebhookUrl(eventId, url) {
  const config = loadN8nConfig();
  if (!config.webhooks) config.webhooks = {};
  config.webhooks[eventId] = url;
  localStorage.setItem('n8n_config', JSON.stringify(config));
}

function getWebhookEnabled(eventId) {
  try {
    const data = JSON.parse(localStorage.getItem('n8n_webhook_enabled') || '{}');
    return data[eventId] !== false; // default true
  } catch { return true; }
}

function setWebhookEnabled(eventId, enabled) {
  try {
    const data = JSON.parse(localStorage.getItem('n8n_webhook_enabled') || '{}');
    data[eventId] = enabled;
    localStorage.setItem('n8n_webhook_enabled', JSON.stringify(data));
  } catch {}
}

function renderN8nWebhooks() {
  const container = document.getElementById('n8nWebhookList');
  if (!container) return;
  const config = loadN8nConfig();
  container.innerHTML = N8N_EVENTS.map(ev => {
    const url = config.webhooks && config.webhooks[ev.id] ? config.webhooks[ev.id] : (config.host + ev.defaultUrl);
    const enabled = getWebhookEnabled(ev.id);
    return `
      <div class="n8n-hook-row">
        <span class="hook-event">${ev.icon} ${ev.label}</span>
        <input type="text" class="hook-url-input" value="${url}" placeholder="${config.host}${ev.defaultUrl}" onchange="setWebhookUrl('${ev.id}', this.value)" oninput="document.getElementById('n8nHost').value=extractHost(this.value)">
        <label style="font-size:12px;display:flex;align-items:center;gap:3px;white-space:nowrap;">
          <input type="checkbox" ${enabled ? 'checked' : ''} onchange="setWebhookEnabled('${ev.id}', this.checked)"> 启用
        </label>
      </div>
    `;
  }).join('');
}

function extractHost(url) {
  try {
    const u = new URL(url.startsWith('http') ? url : 'http://' + url);
    return u.origin;
  } catch { return ''; }
}

function updateN8nStatus() {
  const el = document.getElementById('n8nStatus');
  const config = loadN8nConfig();
  if (config.host) {
    el.className = 'n8n-status connected';
    el.querySelector('.n8n-status-icon').textContent = '🟢';
    el.querySelector('.n8n-status-title').textContent = `已连接 · ${config.host}`;
    el.querySelector('.n8n-status-desc').textContent = `${N8N_EVENTS.filter(e => getWebhookEnabled(e.id)).length} 个事件已启用推送`;
  } else {
    el.className = 'n8n-status';
    el.querySelector('.n8n-status-icon').textContent = '⏹';
    el.querySelector('.n8n-status-title').textContent = '未连接';
    el.querySelector('.n8n-status-desc').textContent = '配置 n8n 服务器地址后即可使用';
  }
}

async function n8nTestConnection() {
  const config = loadN8nConfig();
  const result = document.getElementById('n8nTestResult');
  if (!config.host) { result.textContent = '❌ 请先输入服务器地址'; return; }
  result.textContent = '⏳ 测试中...';
  try {
    const res = await fetch(config.host.replace(/\/+$/, '') + '/healthz', { method: 'GET', signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      result.textContent = '✅ 连接成功!';
      updateN8nStatus();
    } else {
      result.textContent = `❌ 响应异常: ${res.status}`;
    }
  } catch (e) {
    result.textContent = `❌ 连接失败: ${e.message}`;
  }
  setTimeout(() => { result.textContent = ''; }, 5000);
}

function n8nClearLog() {
  localStorage.removeItem('n8n_log');
  const logEl = document.getElementById('n8nLog');
  if (logEl) logEl.innerHTML = '<div style="color:var(--gray-400);">暂无记录</div>';
}

function n8nAddLog(text, ok) {
  const logEl = document.getElementById('n8nLog');
  if (!logEl) return;
  const time = new Date().toLocaleTimeString();
  const div = document.createElement('div');
  div.style.color = ok ? 'var(--success)' : '#dc2626';
  div.textContent = `[${time}] ${ok ? '✅' : '❌'} ${text}`;
  logEl.appendChild(div);
  logEl.scrollTop = logEl.scrollHeight;
  // Persist
  try {
    const log = JSON.parse(localStorage.getItem('n8n_log') || '[]');
    log.push({ time, text, ok });
    localStorage.setItem('n8n_log', JSON.stringify(log.slice(-50)));
  } catch {}
}

// --- Webhook Trigger ---
async function n8nTrigger(eventId, payload) {
  const enabled = getWebhookEnabled(eventId);
  if (!enabled) return;
  const url = getWebhookUrl(eventId);
  if (!url) return;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: eventId,
        timestamp: Date.now(),
        source: 'ecommerce-workbench',
        data: payload,
      }),
    });
    n8nAddLog(`${eventId}: ${res.ok ? '已推送' : '推送失败 ' + res.status}`, res.ok);
  } catch (e) {
    n8nAddLog(`${eventId}: 错误 - ${e.message}`, false);
  }
}

// --- Wire up n8n triggers to existing functions ---
// Wrap key functions to fire webhooks
const _n8nTaskCreate = moveTask;
moveTask = function(id, toCol) {
  _n8nTaskCreate(id, toCol);
  if (toCol === 'done') {
    const tasks = getTasks();
    const t = tasks.find(x => x.id === id);
    if (t) n8nTrigger('task_completed', { taskId: id, title: t.title, platform: t.platform });
  }
};

const _n8nInfSave = saveInf;
saveInf = function() {
  const name = document.getElementById('infName').value.trim();
  if (!name) { toast('请输入达人名称'); return; }
  const data = {
    name, platform: document.getElementById('infPlatform').value,
    handle: document.getElementById('infHandle').value.trim(),
    followers: document.getElementById('infFollowers').value.trim(),
    niche: document.getElementById('infNiche').value.trim(),
    contact: document.getElementById('infContact').value.trim(),
    status: document.getElementById('infStatus').value,
    tags: document.getElementById('infTags').value.split(/[,，、]/).map(s => s.trim()).filter(Boolean),
    notes: document.getElementById('infNotes').value.trim(),
  };
  let list = loadInfluencers();
  if (editingInfId) {
    const idx = list.findIndex(i => i.id === editingInfId);
    if (idx >= 0) list[idx] = { ...list[idx], ...data };
    toast('✅ 达人信息已更新');
  } else {
    data.id = 'inf_' + Date.now();
    data.log = []; data.products = []; data.createdAt = Date.now();
    list.push(data);
    toast('✅ 达人已添加');
    n8nTrigger('inf_added', { id: data.id, name: data.name, platform: data.platform, followers: data.followers, niche: data.niche });
  }
  saveInfluencers(list);
  closeInfModal();
  renderInfluencers();
};

const _n8nProdSave = saveProd;
saveProd = function() {
  const name = document.getElementById('prodName').value.trim();
  if (!name) { toast('请输入产品名称'); return; }
  const data = {
    name, platform: document.getElementById('prodPlatform').value,
    sku: document.getElementById('prodSku').value.trim(),
    price: document.getElementById('prodPrice').value.trim(),
    category: document.getElementById('prodCategory').value.trim(),
    status: document.getElementById('prodStatus').value,
    link: document.getElementById('prodLink').value.trim(),
    notes: document.getElementById('prodNotes').value.trim(),
  };
  let list = loadProducts();
  const isNew = !editingProdId;
  if (editingProdId) {
    const idx = list.findIndex(p => p.id === editingProdId);
    if (idx >= 0) list[idx] = { ...list[idx], ...data };
    toast('✅ 产品已更新');
  } else {
    data.id = 'prod_' + Date.now();
    data.createdAt = Date.now();
    list.push(data);
    toast('✅ 产品已添加');
    n8nTrigger('prod_added', { id: data.id, name: data.name, platform: data.platform, sku: data.sku, price: data.price, category: data.category });
  }
  saveProducts(list);
  closeProdModal();
  renderProducts();
};

// Wire task creation
const _n8nOrigAddTask = addTask;
addTask = function(col) {
  const title = prompt('任务名称:');
  if (!title) return;
  const desc = prompt('任务描述 (可选):') || '';
  const platform = prompt('平台:') || 'general';
  const tasks = getTasks();
  const task = { id: 't' + Date.now(), col, title: title.trim(), desc: desc.trim(), platform: platform.toLowerCase(), createdAt: Date.now() };
  tasks.push(task);
  saveTasks(tasks);
  renderKanban();
  updateProgress();
  n8nTrigger('task_created', { id: task.id, title: task.title, platform: task.platform, col: task.col });
};

// Title/desc generation triggers
const _n8nGenTitle = genTitle;
genTitle = function() {
  _n8nGenTitle();
  const product = document.getElementById('t_product').value.trim();
  if (product) n8nTrigger('title_generated', { product, platform: document.getElementById('t_platform').value, style: document.getElementById('t_style').value });
};

const _n8nGenDesc = genDesc;
genDesc = function() {
  _n8nGenDesc();
  const product = document.getElementById('d_product').value.trim();
  if (product) n8nTrigger('desc_generated', { product, platform: document.getElementById('d_platform').value, lang: document.getElementById('d_lang').value });
};

// Bot complete trigger
const _n8nBotComplete = botComplete;
botComplete = function() {
  _n8nBotComplete();
  const total = BOT.results.length;
  if (total > 0) n8nTrigger('bot_complete', { total, failed: BOT.log.filter(l => l.type === 'error').length });
};

// --- Render n8n Templates ---
function renderN8nTemplates() {
  const container = document.getElementById('n8nTemplates');
  if (!container) return;
  container.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;">
      <div class="template-card">
        <span class="t-badge general">📋 任务 → 通知</span>
        <div class="t-title">任务完成通知</div>
        <div class="t-content">工作台任务完成时 → 触发 n8n Webhook → 发送 Slack/Telegram/Email 通知</div>
        <div class="t-footer"><span style="font-size:12px;color:var(--gray-400);">事件: task_completed</span><button class="copy-btn" onclick="n8nDownloadTemplate('task_notify')">📥 下载模板</button></div>
      </div>
      <div class="template-card">
        <span class="t-badge shopee">🤝 达人 → 邮件</span>
        <div class="t-title">达人建联自动邮件</div>
        <div class="t-content">新达人添加时 → 自动发送建联邮件/WhatsApp 消息 → 记录到 Google Sheets</div>
        <div class="t-footer"><span style="font-size:12px;color:var(--gray-400);">事件: inf_added</span><button class="copy-btn" onclick="n8nDownloadTemplate('inf_email')">📥 下载模板</button></div>
      </div>
      <div class="template-card">
        <span class="t-badge mercadolibre">📦 产品 → 同步</span>
        <div class="t-title">新品上架多渠道同步</div>
        <div class="t-content">新添加产品时 → 同步到 Mercado Libre / TikTok Shop → 生成 Listing 并推送</div>
        <div class="t-footer"><span style="font-size:12px;color:var(--gray-400);">事件: prod_added</span><button class="copy-btn" onclick="n8nDownloadTemplate('prod_sync')">📥 下载模板</button></div>
      </div>
      <div class="template-card">
        <span class="t-badge amazon">📊 数据 → 报表</span>
        <div class="t-title">每日运营数据汇总</div>
        <div class="t-content">机器人执行完毕后 → 汇总数据 → 生成运营日报 → 发送至邮箱</div>
        <div class="t-footer"><span style="font-size:12px;color:var(--gray-400);">事件: bot_complete</span><button class="copy-btn" onclick="n8nDownloadTemplate('daily_report')">📥 下载模板</button></div>
      </div>
      <div class="template-card">
        <span class="t-badge general">📄 产品 → 详情</span>
        <div class="t-title">电商详情页智能生成器</div>
        <div class="t-content">输入产品基本信息 → 自动生成多平台/多语言适配的标题、描述、SEO关键词 → 一次触发多样输出</div>
        <div class="t-footer"><span style="font-size:12px;color:var(--gray-400);">事件: 手动触发</span><button class="copy-btn" onclick="n8nDownloadTemplate('product_detail')">📥 下载模板</button></div>
      </div>
    </div>
  `;
}

// --- Generate & Download n8n Workflow JSON ---
function n8nDownloadTemplate(type) {
  const templates = {
    task_notify: {
      name: '任务完成通知',
      nodes: [
        { id: 'webhook', name: 'Webhook', type: 'n8n-nodes-base.webhook', position: [250, 300], parameters: { path: 'task-completed', responseMode: 'responseNode' } },
        { id: 'if', name: 'Filter', type: 'n8n-nodes-base.if', position: [450, 300], parameters: { conditions: { options: { caseSensitive: true }, conditions: [{ id: 'event', leftValue: '={{ $json.event }}', rightValue: 'task_completed', operator: { type: 'string', operation: 'equals' } }] } } },
        { id: 'notify', name: '发送通知', type: 'n8n-nodes-base.noOp', position: [650, 300], parameters: {} },
      ],
      connections: { webhook: { main: [[{ node: 'if', type: 'main', index: 0 }]] }, if: { main: [[{ node: 'notify', type: 'main', index: 0 }]] } },
    },
    inf_email: {
      name: '达人建联自动邮件',
      nodes: [
        { id: 'webhook', name: 'Webhook', type: 'n8n-nodes-base.webhook', position: [250, 300], parameters: { path: 'influencer-added', responseMode: 'responseNode' } },
        { id: 'gsheet', name: 'Save to Sheet', type: 'n8n-nodes-base.googleSheets', position: [450, 300], parameters: { operation: 'append', sheetId: 'YOUR_SHEET_ID', options: {} } },
        { id: 'email', name: 'Send Email', type: 'n8n-nodes-base.emailSend', position: [450, 500], parameters: { fromEmail: 'you@example.com', toEmail: '={{ $json.data.contact }}', subject: '={{ "合作邀请: " + $json.data.name }}', text: '={{ "您好 " + $json.data.name + "...\\n\\n我们注意到您在 " + $json.data.platform + " 上的内容非常优秀...\\n\\n期待合作!\\n\\n此致" }}' } },
      ],
      connections: { webhook: { main: [[{ node: 'gsheet', type: 'main', index: 0 }, { node: 'email', type: 'main', index: 0 }]] } },
    },
    prod_sync: {
      name: '新品上架多渠道同步',
      nodes: [
        { id: 'webhook', name: 'Webhook', type: 'n8n-nodes-base.webhook', position: [250, 300], parameters: { path: 'product-added', responseMode: 'responseNode' } },
        { id: 'ml', name: 'Mercado Libre', type: 'n8n-nodes-base.mercadoLibre', position: [450, 250], parameters: { resource: 'listing', operation: 'create', options: {} } },
        { id: 'tk', name: 'TikTok Shop', type: 'n8n-nodes-base.httpRequest', position: [450, 450], parameters: { url: 'https://open-api.tiktok.com/product/create', method: 'POST', options: {} } },
      ],
      connections: { webhook: { main: [[{ node: 'ml', type: 'main', index: 0 }, { node: 'tk', type: 'main', index: 0 }]] } },
    },
    daily_report: {
      name: '每日运营数据汇总',
      nodes: [
        { id: 'webhook', name: 'Webhook', type: 'n8n-nodes-base.webhook', position: [250, 300], parameters: { path: 'bot-complete', responseMode: 'responseNode' } },
        { id: 'summary', name: 'Format Report', type: 'n8n-nodes-base.set', position: [450, 300], parameters: { values: { string: [{ name: 'report', value: '={{ "📊 运营日报\\n\\n完成: " + $json.data.total + "个任务\\n失败: " + $json.data.failed + "个\\n\\n---\\n由电商工作台自动生成" }}' } ] } } },
        { id: 'email', name: 'Send Report', type: 'n8n-nodes-base.emailSend', position: [650, 300], parameters: { fromEmail: 'you@example.com', toEmail: 'manager@example.com', subject: '运营日报', text: '={{ $json.report }}' } },
      ],
      connections: { webhook: { main: [[{ node: 'summary', type: 'main', index: 0 }]] }, summary: { main: [[{ node: 'email', type: 'main', index: 0 }]] } },
    },
    product_detail: {
      name: '电商详情页智能生成器',
      nodes: [
        { id: 'webhook', name: 'Webhook', type: 'n8n-nodes-base.webhook', position: [250, 300], parameters: { path: 'product-detail', httpMethod: 'POST', responseMode: 'lastNode', options: {} } },
        { id: 'code', name: 'Generate Details', type: 'n8n-nodes-base.code', position: [450, 300], parameters: { jsCode: String.raw`
const results = [];
const now = Date.now();
const langs = {
  zh: { brands: '品牌', features: '特点', desc: '描述', keywords: '关键词', featureTitle: '产品特点', descTitle: '产品描述' },
  en: { brands: 'Brand', features: 'Features', desc: 'Description', keywords: 'Keywords', featureTitle: 'Features', descTitle: 'Product Description' },
  es: { brands: 'Marca', features: 'Caracteristicas', desc: 'Descripcion', keywords: 'Palabras clave', featureTitle: 'Caracteristicas', descTitle: 'Descripcion del Producto' },
  ms: { brands: 'Jenama', features: 'Ciri-ciri', desc: 'Penerangan', keywords: 'Kata Kunci', featureTitle: 'Ciri-ciri', descTitle: 'Penerangan Produk' },
};

for (const item of $input.all()) {
  const d = item.json;
  const product = d.product || '智能手表';
  const f = d.features || ['高清屏', '长续航', 'IP68防水'];
  const brand = d.brand || '旗舰款';
  const platform = (d.platform || 'amazon').toLowerCase();
  const lang = (d.language || 'zh').toLowerCase();
  const style = d.style || 'popular';
  const audience = d.targetAudience || '';
  const tx = langs[lang] || langs.en;
  const seed = now % 9973;
  const pname = [brand, product].filter(Boolean).join(' ');

  const titles = [];
  if (platform === 'amazon') {
    titles.push([pname, '-', f.slice(0, 2).join(' ')].join(' '));
    titles.push([product, 'for', audience || 'All', '|', f[0], f[1], '|', brand].join(' '));
    titles.push([seed % 2 === 0 ? '2025 New' : 'Latest', pname, f.slice(0, 3).join(', ')].join(' '));
    titles.push(['Amazon Exclusive:', brand, product, 'with', f[0]].join(' '));
    titles.push([brand, product, 'Premium Version', f[1], f[2]].join(' '));
  } else if (platform === 'tiktok') {
    titles.push([product, f[0], f[1], '#fyp #musthave'].join(' '));
    titles.push([product, f[0], 'is HERE! Buy now!'].join(' '));
    titles.push([brand, product, '-', f.slice(0, 2).join(' & ')].join(' '));
    titles.push([product, f[0], 'You NEED this!'].join(' '));
    titles.push([brand, product, 'Review:', f[0] + ', ' + f[1] + ', ' + f[2]].join(' '));
  } else if (platform === 'shopee') {
    titles.push(['【' + brand + '】' + product, f[0], f[1]].join(' '));
    titles.push([product, f[0], '-', brand, '限时优惠'].join(' '));
    titles.push([brand, product].concat(f.slice(0, 3)).join(' '));
    titles.push('【热卖】' + product + ' ' + f[0] + ' 现货秒发');
    titles.push([brand, product, f[0], 'FREE SHIPPING'].join(' '));
  } else if (platform === 'mercadolibre') {
    titles.push([pname, f[0], f[1], '| Envio Gratis'].join(' '));
    titles.push([product].concat(f.slice(0, 2), ['-', brand, 'Original']).join(' '));
    titles.push(['Oferta!', brand, product, 'con', f[0], 'y', f[1]].join(' '));
    titles.push(['【' + brand + '】' + product, f[0], f[1], 'FULL'].join(' '));
    titles.push([product, 'Profesional', f[0], f[1], f[2]].join(' '));
  } else {
    titles.push([pname, '-', f.slice(0, 2).join(' ')].join(' '));
    titles.push([product, f[0], '|', f[1], '| Premium Quality'].join(' '));
    titles.push('【New】' + pname + ' with ' + f.slice(0, 3).join(', '));
    titles.push(['Best', product, 'for', audience || 'You', '-', brand].join(' '));
    titles.push([product, f[0], f[1], f[2], '- Shop Now'].join(' '));
  }

  const featureBullets = f.map(function(x, i) { return (i + 1) + '. ' + x; }).join('\n');
  let closing = 'Quality guaranteed, trustworthy.';
  if (lang === 'zh') closing = '品质保证，值得信赖。';
  else if (lang === 'es') closing = 'Calidad garantizada, digno de confianza.';
  const description = [
    tx.descTitle + ':',
    tx.brands + ': ' + brand,
    tx.features + ':',
    featureBullets,
    '',
    pname + ' ' + tx.desc + '. ' + closing
  ].join('\n');

  const baseKw = [product, brand].concat(f);
  const platformKw = {
    amazon: ['Amazon', 'best seller', 'free shipping', 'prime', 'online shopping'],
    tiktok: ['tiktok', 'viral', 'trending', 'musthave', 'tiktokshop', 'fyp'],
    shopee: ['shopee', 'malaysia', 'free shipping', 'cod', 'voucher', 'popular'],
    mercadolibre: ['mercadolibre', 'envio gratis', 'full', 'original', 'oferta', 'destacado'],
  }[platform] || ['online', 'shopping', 'best price', 'new arrival', 'hot sale'];

  let kwSet = new Set(baseKw.concat(platformKw));
  [brand + ' ' + product, product + ' ' + platform, 'buy ' + product, 'best ' + product, product + ' review', brand + ' official'].forEach(function(k) { kwSet.add(k); });
  f.forEach(function(x) { kwSet.add(product + ' ' + x); });

  const platformSpecific = {};
  if (platform === 'amazon') platformSpecific.amazon_aplus = f.map(function(x) { return '✅ ' + x; }).join('\n');
  else if (platform === 'tiktok') platformSpecific.hashtags = f.concat([brand, product, 'fyp', 'foryou', 'musthave']).map(function(x) { return '#' + x.replace(/\s/g, ''); }).join(' ');
  else if (platform === 'shopee') platformSpecific.variations = f.map(function(x) { return x + ' | 请联系客服 | +RM0.00'; }).join('\n');
  else if (platform === 'mercadolibre') platformSpecific.attributes = f.map(function(x) { return x + ': Si'; }).join('\n');

  results.push({
    json: {
      product: product,
      brand: brand,
      platform: platform,
      language: lang,
      style: style,
      audience: audience,
      seed: seed,
      generated_titles: titles,
      title_count: titles.length,
      description: description,
      keywords: Array.from(kwSet),
      keyword_count: kwSet.size,
      platform_specific: platformSpecific,
      generated_at: new Date().toISOString(),
      _summary: '为「' + product + '」生成了 ' + titles.length + ' 个标题、' + kwSet.size + ' 个关键词、1 段产品描述，适配 ' + platform + ' 平台'
    }
  });
}
return results;
        ` } },
      ],
      connections: { webhook: { main: [[{ node: 'code', type: 'main', index: 0 }]] } },
    },
  };

  const tmpl = templates[type];
  if (!tmpl) { toast('模板不存在'); return; }

  const json = JSON.stringify({
    name: tmpl.name,
    nodes: tmpl.nodes,
    connections: tmpl.connections,
    settings: {},
    staticData: null,
    tags: [],
    versionId: '1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }, null, 2);

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `n8n-workflow-${type}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  n8nAddLog(`模板已下载: ${tmpl.name}`, true);
  toast('✅ 工作流模板已下载');
}

// --- Init n8n on tab switch ---
function renderN8n() {
  if (document.querySelector('#tab-n8n.active')) {
    document.getElementById('n8nHost').value = loadN8nConfig().host;
    document.getElementById('n8nApiKey').value = loadN8nConfig().apiKey;
    renderN8nWebhooks();
    updateN8nStatus();
    renderN8nTemplates();
    // Restore log
    try {
      const log = JSON.parse(localStorage.getItem('n8n_log') || '[]');
      const logEl = document.getElementById('n8nLog');
      if (logEl && log.length > 0) {
        logEl.innerHTML = log.map(l => `<div style="color:${l.ok ? 'var(--success)' : '#dc2626'};">[${l.time}] ${l.ok ? '✅' : '❌'} ${l.text}</div>`).join('');
      }
    } catch {}
  }
}

// Patch switchTab
const _n8nSwitchTab = switchTab;
switchTab = function(name) {
  _n8nSwitchTab(name);
  if (name === 'n8n') setTimeout(renderN8n, 50);
};

// ==========================================
// 17. 智能工作助手 (Assistant)
// ==========================================
const ASST = {
  open: false,
  msgCount: 0,
};

function toggleAssistant() {
  ASST.open = !ASST.open;
  document.getElementById('asstPanel').classList.toggle('open', ASST.open);
  document.getElementById('asstBubble').classList.toggle('open', ASST.open);
  document.getElementById('asstBubbleIcon').textContent = ASST.open ? '✕' : '💬';
  if (ASST.open) setTimeout(() => document.getElementById('asstInput').focus(), 200);
}

function asstHandleKey(e) {
  if (e.key === 'Enter') asstSend();
}

function asstSendQuick(text) {
  document.getElementById('asstInput').value = text;
  asstSend();
}

function asstAddMsg(text, type) {
  const msgs = document.getElementById('asstMessages');
  const div = document.createElement('div');
  div.className = `asst-msg asst-${type}`;
  div.innerHTML = `<div class="asst-msg-avatar">${type === 'bot' ? '🤖' : '👤'}</div><div class="asst-msg-content"><div class="asst-msg-text">${text.replace(/\n/g, '<br>')}</div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function asstAddAction(text, fn) {
  const msgs = document.getElementById('asstMessages');
  const div = document.createElement('div');
  div.className = 'asst-msg asst-bot';
  div.innerHTML = `<div class="asst-msg-avatar">🤖</div><div class="asst-msg-content"><div class="asst-msg-text">${text}</div><button class="asst-msg-action" onclick="(${fn.toString()})();toggleAssistant();">👉 打开看看</button></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function asstShowTyping() {
  const msgs = document.getElementById('asstMessages');
  const div = document.createElement('div');
  div.className = 'asst-msg asst-bot'; div.id = 'asstTyping';
  div.innerHTML = `<div class="asst-msg-avatar">🤖</div><div class="asst-msg-content"><div class="asst-msg-text">思考中...</div></div>`;
  msgs.appendChild(div); msgs.scrollTop = msgs.scrollHeight;
}

function asstHideTyping() {
  const el = document.getElementById('asstTyping');
  if (el) el.remove();
}

function asstSend() {
  const input = document.getElementById('asstInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  asstAddMsg(text, 'user');
  asstShowTyping();
  setTimeout(() => { asstHideTyping(); asstProcess(text); }, 300);
}

function asstProcess(text) {
  const t = text.toLowerCase();

  // Tab Navigation
  if (asstMatch(t, ['打开看板', '看板', '工作看板', '任务看板', 'kanban'])) { switchTab('kanban'); toggleAssistant(); asstAddMsg('已切换到 📌 工作看板', 'bot'); return; }
  if (asstMatch(t, ['打开标题', '标题生成', '标题工具', '写标题'])) { switchTab('title'); toggleAssistant(); asstAddMsg('已切换到 🏷️ 标题生成器', 'bot'); return; }
  if (asstMatch(t, ['打开描述', '描述生成', '描述工具', '写描述'])) { switchTab('desc'); toggleAssistant(); asstAddMsg('已切换到 📝 描述生成器', 'bot'); return; }
  if (asstMatch(t, ['打开关键词', '关键词工具', '查关键词'])) { switchTab('keyword'); toggleAssistant(); asstAddMsg('已切换到 🔑 关键词工具', 'bot'); return; }
  if (asstMatch(t, ['打开模板', '文案模板'])) { switchTab('templates'); toggleAssistant(); asstAddMsg('已切换到 📚 文案模板', 'bot'); return; }
  if (asstMatch(t, ['打开批量', '批量生成'])) { switchTab('batch'); toggleAssistant(); asstAddMsg('已切换到 📋 批量生成', 'bot'); return; }
  if (asstMatch(t, ['打开统计', '数据统计', '看数据'])) { switchTab('stats'); toggleAssistant(); asstAddMsg('已切换到 📊 数据统计', 'bot'); return; }
  if (asstMatch(t, ['打开达人', '达人建联', '达人管理', '看达人'])) { switchTab('influencer'); toggleAssistant(); asstAddMsg('已切换到 🤝 达人建联', 'bot'); return; }
  if (asstMatch(t, ['打开产品库', '看产品', '产品列表'])) { switchTab('influencer'); setTimeout(() => switchInfSub('products'), 100); toggleAssistant(); asstAddMsg('已切换到 📦 产品库', 'bot'); return; }
  if (asstMatch(t, ['合作看板', '看合作'])) { switchTab('influencer'); setTimeout(() => switchInfSub('collab'), 100); toggleAssistant(); asstAddMsg('已切换到 🔗 合作看板', 'bot'); return; }

  // Title Generation
  if (asstMatch(t, ['生成标题', '写标题', '帮我写标题', '标题生成'])) {
    const product = asstExtractProduct(t);
    if (product) {
      const platform = asstDetectPlatform(t);
      const style = asstDetectStyle(t);
      const titles = genTitleVariants(product, ['热门', '高品质', '新款'], '', platform, style);
      asstAddMsg(`✅ 已为「${product}」生成标题 (${platform}/${style}):\n\n${titles.map((s, i) => `${i + 1}. ${s}`).join('\n')}`, 'bot');
      asstAddAction('切换到标题生成器查看更多', () => switchTab('title'));
    } else {
      asstAddMsg('请告诉我要生成什么产品的标题，例如：\n📌 "帮我写无线蓝牙耳机的标题"\n📌 "标题 for audífonos inalámbricos"', 'bot');
    }
    return;
  }

  // Description Generation
  if (asstMatch(t, ['生成描述', '写描述', '帮我写描述', '描述生成'])) {
    const product = asstExtractProduct(t);
    if (product) {
      const platform = asstDetectPlatform(t);
      const lang = asstDetectLang(t);
      const scenes = platform === 'mercadolibre' ? ['Hogar', 'Oficina', 'Viaje'] : ['Home', 'Office', 'Travel'];
      const descs = genDescVariants(product, ['优质材料', '精湛工艺', '持久耐用', '时尚设计'], scenes, platform.replace(/_.+$/, ''), lang, 'formal');
      asstAddMsg(`✅ 已为「${product}」生成描述 (${platform} / ${lang}):\n\n${descs.map((s, i) => `--- 方案${i + 1} ---\n${s}`).join('\n\n')}`, 'bot');
      asstAddAction('切换到描述生成器查看更多', () => switchTab('desc'));
    } else {
      asstAddMsg('请告诉我要生成什么产品的描述：\n📌 "帮我写蓝牙耳机的描述"\n📌 "写TikTok墨西哥站的西班牙语描述"', 'bot');
    }
    return;
  }

  // Keyword Generation
  if (asstMatch(t, ['生成关键词', '拓展关键词', '查关键词'])) {
    const core = asstExtractProduct(t);
    if (core) {
      const lang = asstDetectLang(t);
      const p = asstDetectPlatform(t).replace(/_.+$/, '');
      const kws = genKeywordVariants(core, ['热门', '新款', '优惠'], p === 'general' ? 'amazon' : p, lang);
      asstAddMsg(`✅ 已为「${core}」拓展关键词 (${lang}):\n\n${kws.slice(0, 25).join(', ')}`, 'bot');
      asstAddAction('切换到关键词工具查看更多', () => switchTab('keyword'));
    } else {
      asstAddMsg('请告诉我要拓展什么关键词：\n📌 "拓展无线耳机的关键词"\n📌 "生成西班牙语关键词"', 'bot');
    }
    return;
  }

  // Task Management
  if (asstMatch(t, ['查看任务', '待办任务', '看任务', '今日任务'])) {
    const tasks = getTasks();
    const todo = tasks.filter(t => t.col === 'todo');
    const doing = tasks.filter(t => t.col === 'doing');
    const done = tasks.filter(t => t.col === 'done');
    let msg = `📋 **我的任务** (${tasks.length}个)\n`;
    msg += `待处理: ${todo.length} | 进行中: ${doing.length} | 已完成: ${done.length}\n\n`;
    if (todo.length) msg += `📌 待处理:\n${todo.slice(0, 5).map((t, i) => `${i + 1}. ${t.title}`).join('\n')}\n`;
    if (doing.length) msg += `\n🔄 进行中:\n${doing.map((t, i) => `${i + 1}. ${t.title}`).join('\n')}\n`;
    msg += `\n💡 试试说"添加任务"`;
    asstAddMsg(msg, 'bot');
    asstAddAction('打开看板', () => { switchTab('kanban'); toggleAssistant(); });
    return;
  }

  if (asstMatch(t, ['添加任务', '创建任务', '新建任务'])) {
    const m = t.match(/添加任务[:：\s]*(.+)/) || t.match(/创建任务[:：\s]*(.+)/) || t.match(/新建任务[:：\s]*(.+)/);
    if (m) {
      const title = m[1].trim();
      const plat = asstDetectPlatform(t);
      const tasks = getTasks();
      tasks.push({ id: 't' + Date.now(), col: 'todo', title: title.charAt(0).toUpperCase() + title.slice(1), desc: '由工作助手创建', platform: plat, createdAt: Date.now() });
      saveTasks(tasks); renderKanban(); updateProgress();
      asstAddMsg(`✅ 已创建任务: 「${title}」(${plat})`, 'bot');
    } else {
      asstAddMsg('请指定任务名称：\n📌 "添加任务: 优化TikTok墨西哥站"\n📌 "创建任务: 联系美妆达人"', 'bot');
    }
    return;
  }

  if (asstMatch(t, ['完成任务', '标记完成'])) {
    const m = t.match(/完成任务[:：\s]*(.+)/) || t.match(/标记完成[:：\s]*(.+)/);
    if (m) {
      const keyword = m[1].toLowerCase().trim();
      const tasks = getTasks();
      const found = tasks.filter(t => (t.col === 'todo' || t.col === 'doing') && t.title.toLowerCase().includes(keyword));
      if (found.length > 0) {
        found.forEach(task => { task.col = 'done'; });
        saveTasks(tasks); renderKanban(); updateProgress();
        asstAddMsg(`✅ 已完成 ${found.length} 个任务`, 'bot');
      } else {
        asstAddMsg('未找到匹配的任务，试试不同的关键词', 'bot');
      }
    } else {
      asstAddMsg('请指定要完成的任务：\n📌 "完成任务: 优化标题"', 'bot');
    }
    return;
  }

  // Influencer
  if (asstMatch(t, ['查看达人', '看达人', '有哪些达人'])) {
    const list = loadInfluencers();
    if (!list.length) { asstAddMsg('还没有达人数据。试试说"添加一个新达人"', 'bot'); return; }
    const p = list.filter(i => i.status === 'pending').length;
    const c = list.filter(i => i.status === 'contacted').length;
    const co = list.filter(i => i.status === 'collaborated').length;
    asstAddMsg(`🤝 **达人概览** (共${list.length}人)\n\n📋 待联系: ${p} | 📤 已联系: ${c} | ✅ 已合作: ${co}\n\n${list.slice(0, 5).map((i, n) => `${n + 1}. ${i.name} · ${i.niche || '-'} · ${i.followers || '-'}`).join('\n')}`, 'bot');
    asstAddAction('打开达人建联', () => { switchTab('influencer'); toggleAssistant(); });
    return;
  }

  if (asstMatch(t, ['添加达人', '新建达人', '创建达人'])) {
    toggleAssistant();
    switchTab('influencer');
    setTimeout(openInfModal, 200);
    asstAddMsg('已打开添加达人表单 ✅', 'bot');
    return;
  }

  // Product
  if (asstMatch(t, ['查看产品', '看产品', '有哪些产品'])) {
    const list = loadProducts();
    if (!list.length) { asstAddMsg('产品库暂无产品。试试说"添加一个产品"', 'bot'); return; }
    const a = list.filter(p => p.status === 'active').length;
    const m = list.filter(p => p.platform === 'mercadolibre' || p.platform === 'tiktokmx').length;
    asstAddMsg(`📦 **产品库** (共${list.length}件)\n\n✅ 在售: ${a} | 🇲🇽 墨西哥店: ${m}\n\n${list.slice(0, 5).map((p, n) => `${n + 1}. ${p.name} · ${p.price || '-'} · ${p.sku || ''}`).join('\n')}`, 'bot');
    asstAddAction('打开产品库', () => { switchTab('influencer'); setTimeout(() => switchInfSub('products'), 100); toggleAssistant(); });
    return;
  }

  if (asstMatch(t, ['添加产品', '新建产品', '创建产品'])) {
    toggleAssistant();
    switchTab('influencer');
    setTimeout(() => { switchInfSub('products'); openProdModal(); }, 200);
    asstAddMsg('已打开添加产品表单 ✅', 'bot');
    return;
  }

  // Help
  if (asstMatch(t, ['帮助', 'help', '能做什么', '功能'])) {
    asstAddMsg(`🤖 **我能帮你做这些：**

📋 任务管理
• "查看今日任务" — 看板概览
• "添加任务: xxx" — 新建任务

🏷️ 文案生成
• "帮我写xxx的标题" — 生成标题
• "帮我写xxx的描述" — 生成描述
• "拓展xxx的关键词" — 拓展关键词

🤝 达人&产品
• "查看达人" / "添加达人"
• "看产品" / "添加产品"

🔗 快捷跳转
• "打开看板/标题/描述/达人/产品库"
• "打开数据统计"

直接告诉我需求就行！`, 'bot');
    return;
  }

  // Fallback
  asstAddMsg('抱歉没完全理解 😅 试试说：\n• "帮我写耳机的标题"\n• "查看今天的任务"\n• "添加一个新达人"\n• "帮助" 查看更多功能', 'bot');
}

function asstMatch(text, patterns) {
  return patterns.some(p => text.includes(p));
}

function asstExtractProduct(text) {
  const m = text.match(/(?:生成|写|帮我写|帮我|帮我生成|拓展|帮我拓展|for)\s*(.+?)(?:的标题|标题|的描述|描述|的关键词|关键词|$)/);
  if (m) {
    let p = m[1].replace(/\s*(在|在平台|平台|for|的|上|用)\s*$/, '').trim();
    if (p && p.length < 50) return p;
  }
  const m2 = text.match(/(.+?)(?:的标题|标题|的描述|描述|的关键词|关键词)/);
  if (m2) {
    let p = m2[1].replace(/^(生成|写|帮我|帮我写|拓展|帮我拓展)\s*/, '').trim();
    if (p && p.length < 50 && !asstMatch(p, ['打开', '查看', '添加', '创建', '帮助'])) return p;
  }
  return null;
}

function asstDetectPlatform(text) {
  if (asstMatch(text, ['mercadolibre', 'mercado', '墨西哥 merc', 'mercadolibre mx'])) return 'mercadolibre';
  if (asstMatch(text, ['tiktok'])) return asstMatch(text, ['墨西哥', 'mx', 'español', 'spanish']) ? 'tiktok_mx' : 'tiktok_us';
  if (asstMatch(text, ['shopee'])) return 'shopee_mx';
  if (asstMatch(text, ['amazon'])) return asstMatch(text, ['墨西哥', 'mx', 'español']) ? 'amazon_mx' : 'amazon_us';
  if (asstMatch(text, ['lazada'])) return 'lazada';
  return 'general';
}

function asstDetectStyle(text) {
  if (asstMatch(text, ['促销', 'promo', 'sale'])) return 'promo';
  if (asstMatch(text, ['高端', 'luxury', 'premium'])) return 'luxury';
  if (asstMatch(text, ['简洁', 'simple'])) return 'simple';
  if (asstMatch(text, ['潮流', 'trendy', 'viral'])) return 'trendy';
  return 'standard';
}

function asstDetectLang(text) {
  if (asstMatch(text, ['西班牙', 'español', 'spanish', 'mexico', 'mx'])) return 'es';
  if (asstMatch(text, ['中文', 'chinese'])) return 'zh';
  if (asstMatch(text, ['马来', 'malay'])) return 'ms';
  return 'en';
}

// ==========================================
// 14. 初始化
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // Build Kanban filter options from platforms
  const filterEl = document.getElementById('kanbanFilter');
  if (filterEl) {
    const platforms = [
      { v: 'amazon', l: 'Amazon' }, { v: 'tiktok', l: 'TikTok' },
      { v: 'shopee', l: 'Shopee' }, { v: 'lazada', l: 'Lazada' },
      { v: 'mercadolibre', l: 'Mercado Libre' }, { v: 'general', l: '通用' },
    ];
    platforms.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.v; opt.textContent = p.l;
      filterEl.appendChild(opt);
    });
  }

  // Build template filters dynamically
  const filterContainer = document.getElementById('tplFilters');
  if (filterContainer) {
    const platformFilters = [
      { v: 'amazon', l: 'Amazon' }, { v: 'tiktok', l: 'TikTok' },
      { v: 'shopee', l: 'Shopee' }, { v: 'lazada', l: 'Lazada' },
      { v: 'mercadolibre', l: 'Mercado Libre' }, { v: 'general', l: '通用' },
    ];
    platformFilters.forEach(p => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.dataset.f = p.v;
      tag.textContent = `📌 ${p.l}`;
      tag.onclick = function() { filterTpl(this, p.v); };
      filterContainer.appendChild(tag);
    });
    // Add type filters
    const typeFilters = [
      { v: 'title', l: '🏷️ 标题' }, { v: 'desc', l: '📝 描述' },
    ];
    typeFilters.forEach(p => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.dataset.f = p.v;
      tag.textContent = p.l;
      tag.onclick = function() { filterTpl(this, p.v); };
      filterContainer.appendChild(tag);
    });
  }

  renderTemplates();
  renderKanban();
  updateProgress();
  initInfFilters();
  renderInfluencers();

  // Auto-generate examples
  setTimeout(setExampleValues, 150);
});
