/**
 * app.js - Main application entry point, event bindings, and utilities V2
 */

// === Utility Functions ===
function escHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function countBytes(str) {
    return new Blob([str]).size;
}

function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    const tab = document.getElementById('tab-' + tabId);
    if (tab) tab.classList.add('active');
    const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
    if (btn) btn.classList.add('active');
    try {
        refreshAllUI();
    } catch (e) {
        console.error('Tab render error:', e);
    }
}

function copyText(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('已复制到剪贴板', 'success');
    }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('已复制到剪贴板', 'success');
    });
}

function refreshAllUI() {
    renderDashboard();
    renderKeywordTable();
    renderSuggestions();
    renderStores();
    renderCrossCollection();
    renderCompetitors();
    renderZiniaWorkbench();
    renderSamples();
    renderScheduledTasks();
    // Dynamic dropdowns
    populateKeywordFilterSelect();
    populateKeywordStoreSelect();
    populateBatchStoreSelect();
    populateOptStoreSelect();
    updateOptListingSelect();
    // Store edit fields may have been updated, re-render listeners
}

// === Dashboard ===
function renderDashboard() {
    const grid = document.getElementById('dashboardGrid');
    const stores = getStores();

    // Update date
    const now = new Date();
    document.getElementById('dashboardDate').textContent =
        `更新于 ${now.toLocaleString('zh-CN')}`;

    if (stores.length === 0) {
        grid.innerHTML = `
            <div class="card" style="grid-column:1/-1;text-align:center;padding:40px;">
                <div style="font-size:48px;margin-bottom:16px;">🏪</div>
                <h3 style="margin-bottom:8px;">欢迎使用 MX 运营工具</h3>
                <p style="color:var(--text-muted);margin-bottom:20px;">开始使用：先在店铺管理中创建你的店铺</p>
                <button class="btn btn-primary" onclick="switchTab('stores')">➕ 添加店铺</button>
            </div>`;
        document.getElementById('dashGaps').innerHTML = '<div class="empty-hint">暂无数据</div>';
        return;
    }

    // Store cards
    grid.innerHTML = stores.map(s => {
        const kws = appData.keywords.filter(k => k.store === s.id);
        const titleCount = kws.filter(k => k.position === 'title').length;
        const bulletCount = kws.filter(k => k.position === 'bullets').length;
        const backendCount = kws.filter(k => k.position === 'backend').length;
        const pendingCount = kws.filter(k => !k.position || k.position === 'pending').length;
        const totalKws = kws.length;
        const coverage = totalKws > 0 ? Math.round(((titleCount + bulletCount + backendCount) / totalKws) * 100) : 0;

        return `
        <div class="card store-overview-card" style="border-top:3px solid ${s.color};">
            <div class="card-header">
                <h3>${s.name}</h3>
                <span class="keyword-count">${totalKws} 个关键词</span>
            </div>
            <div class="card-body">
                <div class="stat-row">
                    <div class="stat"><label>标题</label><span class="stat-value stat-title">${titleCount}</span></div>
                    <div class="stat"><label>Bullet</label><span class="stat-value stat-bullet">${bulletCount}</span></div>
                    <div class="stat"><label>后台</label><span class="stat-value stat-backend">${backendCount}</span></div>
                    <div class="stat"><label>待分配</label><span class="stat-value" style="color:var(--text-muted)">${pendingCount}</span></div>
                </div>
                <div class="coverage-bar">
                    <div class="bar-fill" style="width:${coverage}%"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
                    <span>覆盖率 ${coverage}%</span>
                    <span>${s.email ? '✅ 已绑定' : '⚠️ 未绑定账号'}</span>
                    <span>${(s.listings || []).length} 个 Listing</span>
                </div>
                <div class="quick-actions">
                    <button class="btn btn-sm" onclick="switchTab('stores')">✏️ 管理店铺</button>
                    <button class="btn btn-sm btn-outline" onclick="switchTab('optimizer')">🚀 生成Listing</button>
                </div>
            </div>
        </div>`;
    }).join('');

    // Gaps
    const gapsHtml = stores.length >= 2 ? (() => {
        const aSet = new Set(appData.keywords.filter(k => k.store === stores[0].id).map(k => k.word.toLowerCase()));
        const bSet = new Set(appData.keywords.filter(k => k.store === stores[1].id).map(k => k.word.toLowerCase()));
        let shared = 0;
        aSet.forEach(w => { if (bSet.has(w)) shared++; });
        return `
            <div style="display:flex;gap:24px;margin-bottom:12px;">
                <div>${stores[0].name} 独有: <strong style="color:${stores[0].color}">${aSet.size - shared}</strong></div>
                <div>${stores[1].name} 独有: <strong style="color:${stores[1].color}">${bSet.size - shared}</strong></div>
                <div>共同覆盖: <strong style="color:#16a34a">${shared}</strong></div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="switchTab('cross')">🔄 去交叉采集</button>`;
    })() : '<div class="empty-hint">需要至少 2 个店铺才有对比数据</div>';
    document.getElementById('dashGaps').innerHTML = gapsHtml;

    // Recent actions
    const recentList = document.getElementById('recentList');
    const actions = appData.recentActions || [];
    if (actions.length === 0) {
        recentList.innerHTML = '<li class="empty-hint">暂无操作记录</li>';
    } else {
        recentList.innerHTML = actions.slice(0, 10).map(a =>
            `<li>${escHtml(a.text)}<span class="time">${escHtml(a.time)}</span></li>`
        ).join('');
    }
}

// === Zinia Workbench ===
function renderZiniaWorkbench() {
    const stores = getStores();
    const container = document.getElementById('ziniaStoreList');

    // Detect Zinia browser
    const ua = navigator.userAgent || '';
    const isZinia = ua.includes('Zinia') || ua.includes('紫鸟') || ua.includes('ziniasuper');
    document.getElementById('ziniaDetectStatus').textContent =
        isZinia ? '✅ 检测到紫鸟浏览器环境' : 'ℹ️ 当前为普通浏览器（功能不受影响）';

    if (stores.length === 0) {
        container.innerHTML = '<div class="card"><div class="card-body empty-hint">暂无店铺，请先在"店铺管理"中添加</div></div>';
        return;
    }

    container.innerHTML = stores.map(s => {
        const mktInfo = getMarketplaceInfo(s.marketplace);
        return `
        <div class="zinia-store-card card" style="border-top:3px solid ${s.color};">
            <div class="card-header">
                <h3>${escHtml(s.name)}</h3>
                <span class="badge" style="background:${s.color};">${mktInfo.shortLabel}</span>
            </div>
            <div class="card-body">
                <div class="zinia-creds">
                    <div class="creds-row">
                        <span class="creds-label">邮箱</span>
                        <span class="creds-value">${s.email ? escHtml(s.email) : '<span class="text-muted">未设置</span>'}</span>
                    </div>
                    <div class="creds-row">
                        <span class="creds-label">密码</span>
                        <span class="creds-value">${s.password ? '••••••••' : '<span class="text-muted">未设置</span>'}</span>
                    </div>
                    <div class="creds-row">
                        <span class="creds-label">站点</span>
                        <span class="creds-value">${mktInfo.shortLabel}</span>
                    </div>
                    <div class="creds-row">
                        <span class="creds-label">状态</span>
                        <span class="creds-value">${s.status === 'active' ? '✅ 激活' : '⭕ 未激活'}</span>
                    </div>
                </div>
                <div class="zinia-actions">
                    <button class="btn btn-primary btn-sm" onclick="openLoginUrl('${s.id}')" ${!s.loginUrl ? 'disabled' : ''}>
                        🔗 打开登录页
                    </button>
                    <button class="btn btn-sm" onclick="copyStoreCredentials('${s.id}')">
                        📋 复制账号信息
                    </button>
                    <button class="btn btn-sm btn-outline zinia-copy-btn" data-copy="${encodeURIComponent(s.email || '')}">
                        📧 复制邮箱
                    </button>
                    <button class="btn btn-sm btn-outline zinia-copy-btn" data-copy="${encodeURIComponent(s.password || '')}">
                        🔑 复制密码
                    </button>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

// === Event Bindings ===
document.addEventListener('DOMContentLoaded', () => {
    // Load data
    loadData();

    // Tab switching — MUST be bound BEFORE refreshAllUI so tabs work even if rendering crashes
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.tab) switchTab(btn.dataset.tab);
        });
    });

    // Render all sections (wrapped in try-catch to prevent ANY rendering error from breaking the UI)
    try {
        refreshAllUI();
    } catch (e) {
        console.error('Render error:', e);
        showToast('页面渲染出现错误，但 Tab 切换不受影响', 'error');
    }

    // Keyword: Add
    document.getElementById('btnAddKeyword')?.addEventListener('click', openAddKeyword);

    // Keyword: Modal save/cancel/close
    document.getElementById('btnModalSave')?.addEventListener('click', saveKeyword);
    document.getElementById('btnModalCancel')?.addEventListener('click', closeKeywordModal);
    document.querySelectorAll('#keywordModal .modal-close').forEach(el => {
        el.addEventListener('click', closeKeywordModal);
    });

    // Keyword: Batch import / batch actions
    document.getElementById('btnBatchImport')?.addEventListener('click', batchImportKeywords);
    document.getElementById('btnBatchApply')?.addEventListener('click', applyBatchAction);
    document.getElementById('btnBatchDelete')?.addEventListener('click', batchDeleteKeywords);
    document.getElementById('selectAllKw')?.addEventListener('change', function() {
        document.querySelectorAll('.kw-checkbox').forEach(cb => cb.checked = this.checked);
        updateKeywordCheckboxUI();
    });
    document.getElementById('keywordTableBody')?.addEventListener('change', (e) => {
        if (e.target.classList.contains('kw-checkbox')) updateKeywordCheckboxUI();
    });
    document.getElementById('kwFilterStore')?.addEventListener('change', renderKeywordTable);
    document.getElementById('kwFilterStatus')?.addEventListener('change', renderKeywordTable);

    // Keyword: Sub-tabs (library / suggestions)
    document.querySelectorAll('.kw-subtab').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.subtab) switchKeywordTab(btn.dataset.subtab);
        });
    });

    // Keyword: Suggestion search
    document.getElementById('suggestionSearch')?.addEventListener('input', renderSuggestions);

    // Competitor: Add / Modal
    document.getElementById('btnAddCompetitor')?.addEventListener('click', openAddCompetitor);
    document.getElementById('btnCompSave')?.addEventListener('click', saveCompetitor);
    document.getElementById('btnCompCancel')?.addEventListener('click', closeCompetitorModal);
    document.querySelectorAll('#competitorModal .modal-close').forEach(el => {
        el.addEventListener('click', closeCompetitorModal);
    });

    // Listing: Modal
    document.getElementById('btnListingSave')?.addEventListener('click', saveListing);
    document.getElementById('btnListingCancel')?.addEventListener('click', closeListingModal);
    document.querySelectorAll('#listingModal .modal-close').forEach(el => {
        el.addEventListener('click', closeListingModal);
    });

    // Listing: Char counts
    document.getElementById('editListingTitle')?.addEventListener('input', updateCharCounts);
    document.getElementById('editListingSearchTerms')?.addEventListener('input', updateCharCounts);

    // Optimizer
    document.getElementById('optStore')?.addEventListener('change', updateOptListingSelect);
    document.getElementById('btnGenerate')?.addEventListener('click', generateOptimizedListing);

    // Optimizer copy buttons (event delegation)
    document.getElementById('optimizerResult')?.addEventListener('click', function(e) {
        const btn = e.target.closest('.opt-copy-btn');
        if (btn) {
            const contentEl = btn.closest('.opt-result-section').querySelector('.opt-result-content');
            if (contentEl) {
                copyText(contentEl.textContent);
            }
        }
    });

    // Settings
    document.getElementById('btnSaveSettings')?.addEventListener('click', saveSettings);
    document.getElementById('btnClearData')?.addEventListener('click', () => {
        if (clearAllData()) refreshAllUI();
    });

    // Backup / Restore
    document.getElementById('btnBackup')?.addEventListener('click', exportData);
    document.getElementById('btnRestore')?.addEventListener('click', () => {
        document.getElementById('fileRestore').click();
    });
    document.getElementById('fileRestore')?.addEventListener('change', function(e) {
        if (this.files[0]) {
            importData(this.files[0]).then(success => {
                if (success) { refreshAllUI(); showToast('数据恢复成功！', 'success'); }
            }).catch(err => {
                showToast(err.message, 'error');
            });
        }
        this.value = '';
    });

    // Sample: Modal
    document.getElementById('btnSampleSave')?.addEventListener('click', saveSample);
    document.getElementById('btnSampleCancel')?.addEventListener('click', closeSampleModal);
    document.querySelectorAll('#sampleModal .modal-close').forEach(el => {
        el.addEventListener('click', closeSampleModal);
    });

    // Sample: Filter changes
    document.getElementById('sampleFilterStore')?.addEventListener('change', renderSamples);
    document.getElementById('sampleFilterPlatform')?.addEventListener('change', renderSamples);
    document.getElementById('sampleFilterStatus')?.addEventListener('change', renderSamples);

    // Task modal
    document.getElementById('btnTaskSave')?.addEventListener('click', saveScheduledTask);
    document.getElementById('btnTaskCancel')?.addEventListener('click', closeTaskModal);
    document.querySelectorAll('#taskModal .modal-close').forEach(el => {
        el.addEventListener('click', closeTaskModal);
    });
    document.getElementById('editTaskScheduleType')?.addEventListener('change', onTaskScheduleTypeChange);

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        });
    });

    // Zinia copy buttons (event delegation for special chars)
    document.getElementById('ziniaStoreList')?.addEventListener('click', function(e) {
        const btn = e.target.closest('.zinia-copy-btn');
        if (btn) {
            copyText(decodeURIComponent(btn.dataset.copy));
        }
    });

    // Keyboard: Escape closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        }
    });
});

// === Settings ===
function saveSettings() {
    appData.settings.maxTitleLength = parseInt(document.getElementById('setMaxTitle').value) || 200;
    appData.settings.language = document.getElementById('setLanguage').value;
    saveData();
    refreshAllUI();
    addRecentAction('更新设置');
    showToast('设置已保存', 'success');
}

// Export globals needed by inline onclick handlers
window.switchTab = switchTab;
window.copyText = copyText;
window.openAddStore = openAddStore;
window.openLoginUrl = openLoginUrl;
window.copyStoreCredentials = copyStoreCredentials;
window.toggleStoreCard = toggleStoreCard;
window.togglePwd = togglePwd;
window.editKeyword = editKeyword;
window.deleteKeyword = deleteKeyword;
window.editListing = editListing;
window.deleteListing = deleteListing;
window.saveListing = saveListing;
window.closeListingModal = closeListingModal;
window.addListing = addListing;
window.updateCharCounts = updateCharCounts;
window.generateFromListing = generateFromListing;
window.viewCompetitor = viewCompetitor;
window.editCompetitor = editCompetitor;
window.deleteCompetitor = deleteCompetitor;
window.quickAddKeyword = quickAddKeyword;
window.toggleSugCat = toggleSugCat;
window.toggleSugCategory = toggleSugCategory;
window.addSuggestionsToLibrary = addSuggestionsToLibrary;
window.switchKeywordTab = switchKeywordTab;
window.updateKeywordCheckboxUI = updateKeywordCheckboxUI;
window.renderSuggestions = renderSuggestions;
window.switchKeywordTab = switchKeywordTab;
window.updateKeywordCheckboxUI = updateKeywordCheckboxUI;
window.saveSample = saveSample;
window.closeSampleModal = closeSampleModal;
window.renderSamples = renderSamples;
window.renderScheduledTasks = renderScheduledTasks;
