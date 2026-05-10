/**
 * cross.js - Cross-store keyword collection engine (dynamic multi-store)
 */
function renderCrossCollection() {
    const stores = getStores();
    const container = document.getElementById('crossContainer');

    if (stores.length < 2) {
        container.innerHTML = `
            <div class="empty-state" style="text-align:center;padding:60px 20px;">
                <div style="font-size:48px;margin-bottom:16px;">🔄</div>
                <h3 style="margin-bottom:8px;">需要至少 2 个店铺</h3>
                <p style="color:var(--text-muted);margin-bottom:20px;">
                    交叉采集需要比较两个店铺的关键词覆盖情况。
                    <br>请先在"店铺管理"中添加至少 2 个店铺。
                </p>
                <button class="btn btn-primary" onclick="switchTab('stores')">去添加店铺</button>
            </div>`;
        return;
    }

    // Pick first two stores for comparison (or show selected pair)
    const storeA = stores[0];
    const storeB = stores[1];

    container.innerHTML = `
        <div class="cross-header">
            <h2>🔄 交叉采集: ${escHtml(storeA.name)} ↔ ${escHtml(storeB.name)}</h2>
            <p class="text-muted">
                分析两个店铺的关键词覆盖差异，互相补充优化
                ${stores.length > 2 ? '<br><small>当前比较前两个店铺，可在设置中调整</small>' : ''}
            </p>
        </div>
        <div class="cross-grid">
            <div class="card">
                <div class="card-header" style="border-left:4px solid ${storeA.color};">
                    <h3>${escHtml(storeA.name)} → 推荐给 ${escHtml(storeB.name)}</h3>
                    <span class="badge-competition badge-low" id="aToBCount">0 个</span>
                </div>
                <div class="card-body" id="crossAToB" style="max-height:400px;overflow-y:auto;"></div>
            </div>
            <div class="card">
                <div class="card-header" style="border-left:4px solid ${storeB.color};">
                    <h3>${escHtml(storeB.name)} → 推荐给 ${escHtml(storeA.name)}</h3>
                    <span class="badge-competition badge-low" id="bToACount">0 个</span>
                </div>
                <div class="card-body" id="crossBToA" style="max-height:400px;overflow-y:auto;"></div>
            </div>
        </div>
        <div class="card" style="margin-top:16px;">
            <div class="card-header"><h3>📋 关键词分配建议</h3></div>
            <div class="card-body" id="allocationAdvice"></div>
        </div>
    `;

    renderCrossPairs(storeA, storeB);
    renderAllocationAdvice();
    updateDashboardGaps();
}

function renderCrossPairs(storeA, storeB) {
    const aKeys = appData.keywords.filter(k => k.store === storeA.id).map(k => k.word.toLowerCase());
    const bKeys = appData.keywords.filter(k => k.store === storeB.id).map(k => k.word.toLowerCase());
    const allA = appData.keywords.filter(k => k.store === storeA.id);
    const allB = appData.keywords.filter(k => k.store === storeB.id);

    const aToB = allA.filter(k => !bKeys.includes(k.word.toLowerCase()));
    const bToA = allB.filter(k => !aKeys.includes(k.word.toLowerCase()));

    renderCrossList('crossAToB', aToB, storeA.id, storeB.id);
    renderCrossList('crossBToA', bToA, storeB.id, storeA.id);

    document.getElementById('aToBCount').textContent = aToB.length + ' 个';
    document.getElementById('bToACount').textContent = bToA.length + ' 个';
}

function renderCrossList(containerId, keywords, fromStore, toStore) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (keywords.length === 0) {
        container.innerHTML = '<div class="empty-hint" style="padding:20px;">完美覆盖！没有需要推荐的词 🎉</div>';
        return;
    }

    container.innerHTML = keywords.slice(0, 100).map(k => `
        <div class="cross-word-item">
            <div>
                <span class="word">${escHtml(k.word)}</span>
                <span class="word-meta"> | 搜索量: ${k.searchVolume || '-'}</span>
            </div>
            <button class="btn btn-sm btn-primary" onclick="transferKeyword('${k.id}','${toStore}')">
                → 移动
            </button>
        </div>
    `).join('');

    if (keywords.length > 100) {
        container.innerHTML += `<div class="empty-hint">...还有 ${keywords.length - 100} 个关键词（仅显示前 100 个）</div>`;
    }
}

function transferKeyword(keywordId, toStore) {
    const k = appData.keywords.find(kw => kw.id === keywordId);
    if (!k) return;
    const store = getStore(toStore);
    k.store = toStore;
    k.position = 'pending';
    saveData();
    renderCrossCollection();
    refreshAllUI();
    addRecentAction(`转移关键词 "${k.word}" → ${store ? store.name : toStore}`);
    showToast(`已移至 ${store ? store.name : toStore}`, 'success');
}

function renderAllocationAdvice() {
    const container = document.getElementById('allocationAdvice');
    if (!container) return;

    const unassigned = appData.keywords.filter(k => !k.store);
    if (unassigned.length === 0) {
        container.innerHTML = '<div class="empty-hint">所有关键词已分配，暂无待分配建议</div>';
        return;
    }

    const core = unassigned.filter(k => k.category === 'core');
    const longtail = unassigned.filter(k => k.category === 'longtail');
    const scenario = unassigned.filter(k => k.category === 'scenario');

    const stores = getStores();
    if (stores.length === 0) {
        container.innerHTML = '<div class="empty-hint">请先添加店铺</div>';
        return;
    }

    const storeA = stores[0];
    const storeB = stores.length > 1 ? stores[1] : null;

    const advice = [];

    if (core.length > 0 && storeB) {
        const half = Math.ceil(core.length / 2);
        advice.push({
            from: '未分配', to: storeA.name, words: core.slice(0, half).map(k => k.word),
            reason: '核心大词 → 标题植入（搜索量高，放在标题获取最大曝光）'
        });
        advice.push({
            from: '未分配', to: storeB.name, words: core.slice(half).map(k => k.word),
            reason: '核心大词 → 后台搜索词（避免两家竞争相同大词）'
        });
    } else if (core.length > 0) {
        advice.push({
            from: '未分配', to: storeA.name, words: core.map(k => k.word),
            reason: '核心大词 → 标题植入'
        });
    }

    if (longtail.length > 0 && storeB) {
        advice.push({
            from: '未分配', to: storeB.name, words: longtail.map(k => k.word),
            reason: '长尾词 → 标题 + Bullet Points（长尾词转化率高）'
        });
    } else if (longtail.length > 0) {
        advice.push({
            from: '未分配', to: storeA.name, words: longtail.map(k => k.word),
            reason: '长尾词 → 标题 + Bullet Points'
        });
    }

    if (scenario.length > 0) {
        const target = storeB || storeA;
        advice.push({
            from: '未分配', to: target.name, words: scenario.map(k => k.word),
            reason: '场景词 → 后台搜索词（补充场景化流量）'
        });
    }

    if (advice.length === 0) {
        container.innerHTML = '<div class="empty-hint">暂无分配建议</div>';
        return;
    }

    container.innerHTML = `<div class="advice-grid">${advice.map(a => `
        <div class="advice-item">
            <strong>${escHtml(a.from)} → ${escHtml(a.to)}</strong>
            <p style="margin:4px 0;font-size:12px;color:#666;">${escHtml(a.reason)}</p>
            <div style="font-size:12px;color:var(--text-muted);">
                ${a.words.slice(0, 5).map(w => escHtml(w)).join(', ')}${a.words.length > 5 ? `... (共${a.words.length}个)` : ''}
            </div>
        </div>
    `).join('')}</div>`;
}

function updateDashboardGaps() {
    const stores = getStores();
    for (const s of stores) {
        updateSingleStoreGap(s);
    }
}

function updateSingleStoreGap(store) {
    // This is now handled in dashboard render
}
