/**
 * stores.js - Store management (dynamic multi-store with account binding)
 */
function renderStores() {
    const container = document.getElementById('storesContainer');
    const stores = getStores();

    if (stores.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align:center;padding:60px 20px;">
                <div style="font-size:48px;margin-bottom:16px;">🏪</div>
                <h3 style="margin-bottom:8px;">还没有添加店铺</h3>
                <p style="color:var(--text-muted);margin-bottom:20px;">添加你的亚马逊店铺，管理账号信息和 Listing</p>
                <button class="btn btn-primary" onclick="openAddStore()">➕ 添加店铺</button>
            </div>`;
        return;
    }

    container.innerHTML = stores.map(s => `
        <div class="store-card" data-store-id="${s.id}">
            <div class="store-card-header" onclick="toggleStoreCard('${s.id}')">
                <div class="store-card-title">
                    <span class="store-color-dot" style="background:${s.color}"></span>
                    <strong>${escHtml(s.name)}</strong>
                    <span class="store-badge badge-market">${s.marketplace || 'MX'}</span>
                    ${s.status === 'inactive' ? '<span class="store-badge badge-inactive">未激活</span>' : ''}
                </div>
                <div class="store-card-stats">
                    <span>${(s.listings || []).length} 个Listing</span>
                    <span class="text-muted" style="margin-left:12px;">${s.email ? '✅ 已绑定' : '⚠️ 未绑定'}</span>
                    <span class="chevron">▼</span>
                </div>
            </div>
            <div class="store-card-body" id="storeBody_${s.id}">
                <!-- Account Info -->
                <div class="store-section">
                    <h4>🔑 账号信息</h4>
                    <div class="store-account-grid">
                        <div class="form-group">
                            <label>店铺名称</label>
                            <input type="text" class="form-input store-field" value="${escHtml(s.name)}"
                                data-store="${s.id}" data-field="name" placeholder="例如: 墨西哥店A">
                        </div>
                        <div class="form-group">
                            <label>登录邮箱</label>
                            <input type="email" class="form-input store-field" value="${escHtml(s.email || '')}"
                                data-store="${s.id}" data-field="email" placeholder="seller@example.com">
                        </div>
                        <div class="form-group">
                            <label>密码</label>
                            <div class="password-wrapper">
                                <input type="password" class="form-input store-field" value="${escHtml(s.password || '')}"
                                    data-store="${s.id}" data-field="password" placeholder="••••••••" id="pwd_${s.id}">
                                <button class="btn btn-sm btn-outline toggle-pwd" onclick="togglePwd('${s.id}')">👁</button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>登录地址 (URL)</label>
                            <input type="url" class="form-input store-field" value="${escHtml(s.loginUrl || '')}"
                                data-store="${s.id}" data-field="loginUrl" placeholder="https://sellercentral.amazon.com.mx">
                        </div>
                        <div class="form-group">
                            <label>站点</label>
                            <select class="form-select store-field store-marketplace" data-store="${s.id}" data-field="marketplace">
                                ${getMarketplaceOptions().map(m =>
                                    `<option value="${m.value}" ${s.marketplace === m.value ? 'selected' : ''}>${m.label}</option>`
                                ).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>状态</label>
                            <select class="form-select store-field" data-store="${s.id}" data-field="status">
                                <option value="active" ${s.status === 'active' ? 'selected' : ''}>激活</option>
                                <option value="inactive" ${s.status === 'inactive' ? 'selected' : ''}>未激活</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group" style="grid-column: 1 / -1;">
                        <label>备注</label>
                        <textarea class="form-input store-field" rows="2" data-store="${s.id}" data-field="notes"
                            placeholder="可填写店铺备注信息...">${escHtml(s.notes || '')}</textarea>
                    </div>
                    <div class="store-actions-bar">
                        <button class="btn btn-sm btn-primary" onclick="openLoginUrl('${s.id}')">🔗 打开登录链接</button>
                        <button class="btn btn-sm btn-outline" onclick="copyStoreCredentials('${s.id}')">📋 复制账号信息</button>
                        <button class="btn btn-sm btn-danger" onclick="confirmDeleteStore('${s.id}')" style="margin-left:auto;">🗑 删除店铺</button>
                    </div>
                </div>
                <!-- Listings -->
                <div class="store-section">
                    <div class="store-section-header">
                        <h4>📦 Listing 列表</h4>
                        <button class="btn btn-sm" onclick="addListing('${s.id}')">➕ 添加Listing</button>
                    </div>
                    <div class="store-listings" id="storeListings_${s.id}">
                        ${renderListingsForStore(s)}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderListingsForStore(store) {
    const listings = store.listings || [];
    if (listings.length === 0) {
        return '<div class="empty-hint">暂无 Listing，点击上方添加</div>';
    }
    return listings.map(l => `
        <div class="listing-item">
            <div class="listing-title">${escHtml(l.title || '未命名 Listing')}</div>
            <div class="listing-meta">${l.asin ? 'ASIN: ' + escHtml(l.asin) : '未填 ASIN'} |
                ${(l.bullets || '').split('\n').filter(Boolean).length} 个Bullet |
                ${countBytes(l.searchTerms || '')} 字节后台词</div>
            <div class="listing-actions">
                <button class="btn btn-sm" onclick="editListing('${l.id}')">✏️ 编辑</button>
                <button class="btn btn-sm btn-outline" onclick="generateFromListing('${store.id}','${l.id}')">🚀 优化</button>
                <button class="btn btn-sm btn-danger" onclick="deleteListing('${store.id}','${l.id}')">🗑</button>
            </div>
        </div>
    `).join('');
}

function toggleStoreCard(id) {
    const body = document.getElementById('storeBody_' + id);
    if (body) {
        body.classList.toggle('collapsed');
        const chevron = body.parentElement.querySelector('.chevron');
        if (chevron) chevron.classList.toggle('rotated');
    }
}

function togglePwd(id) {
    const input = document.getElementById('pwd_' + id);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

function openAddStore() {
    const name = prompt('请输入新店铺名称:', '新店铺');
    if (name && name.trim()) {
        addStore(name.trim());
        renderStores();
        refreshAllUI();
        showToast(`已添加店铺: ${name.trim()}`, 'success');
    }
}

function confirmDeleteStore(id) {
    const store = getStore(id);
    if (!store) return;
    if (deleteStore(id)) {
        renderStores();
        refreshAllUI();
        showToast('店铺已删除');
    }
}

function openLoginUrl(id) {
    const store = getStore(id);
    if (!store || !store.loginUrl) {
        showToast('请先填写登录地址', 'error');
        return;
    }
    // Try window.open first (for 紫鸟 multi-profile support), fallback to direct navigation
    const win = window.open(store.loginUrl, '_blank');
    if (!win || win.closed || typeof win.closed === 'undefined') {
        // Popup blocked — navigate directly
        window.location.href = store.loginUrl;
    }
}

function copyStoreCredentials(id) {
    const store = getStore(id);
    if (!store) return;
    const mktInfo = getMarketplaceInfo(store.marketplace);
    const mktLabel = mktInfo ? mktInfo.shortLabel : (store.marketplace || 'MX');
    const text = `店铺: ${store.name}\n邮箱: ${store.email || '(未设置)'}\n密码: ${store.password || '(未设置)'}\n站点: ${mktLabel}\n登录地址: ${store.loginUrl || '(未设置)'}`;
    copyText(text);
}

// === Listing CRUD ===
function editListing(id) {
    for (const store of getStores()) {
        const l = (store.listings || []).find(li => li.id === id);
        if (l) {
            document.getElementById('editListingId').value = l.id;
            document.getElementById('editListingStore').value = store.id;
            document.getElementById('editListingAsin').value = l.asin || '';
            document.getElementById('editListingTitle').value = l.title || '';
            document.getElementById('editListingBullets').value = l.bullets || '';
            document.getElementById('editListingSearchTerms').value = l.searchTerms || '';
            updateCharCounts();
            document.getElementById('listingModalTitle').textContent = `编辑 Listing - ${store.name}`;
            document.getElementById('listingModal').classList.add('active');
            return;
        }
    }
}

function saveListing() {
    const id = document.getElementById('editListingId').value;
    const sid = document.getElementById('editListingStore').value;
    const store = getStore(sid);
    if (!store) return;

    const listing = (store.listings || []).find(l => l.id === id);
    if (listing) {
        listing.asin = document.getElementById('editListingAsin').value.trim();
        listing.title = document.getElementById('editListingTitle').value.trim();
        listing.bullets = document.getElementById('editListingBullets').value.trim();
        listing.searchTerms = document.getElementById('editListingSearchTerms').value.trim();
        saveData();
        renderStores();
        closeListingModal();
        addRecentAction(`更新 Listing: ${listing.title || '未命名'}`);
        showToast('保存成功', 'success');
    }
}

function deleteListing(storeId, id) {
    if (!confirm('确定删除该 Listing？')) return;
    const store = getStore(storeId);
    if (store) {
        store.listings = (store.listings || []).filter(l => l.id !== id);
        saveData();
        renderStores();
        addRecentAction('删除 Listing');
        showToast('已删除');
    }
}

function closeListingModal() {
    document.getElementById('listingModal').classList.remove('active');
}

function generateFromListing(storeId, listingId) {
    switchTab('optimizer');
    document.getElementById('optStore').value = storeId;
    populateOptStoreSelect();
    document.getElementById('optStore').value = storeId;
    updateOptListingSelect();
    document.getElementById('optListing').value = listingId;
}

function updateCharCounts() {
    const title = document.getElementById('editListingTitle');
    const st = document.getElementById('editListingSearchTerms');
    if (title) document.getElementById('titleCharCount').textContent = title.value.length;
    if (st) document.getElementById('stCharCount').textContent = countBytes(st.value);
}

// Add listings to store
function addListing(storeId) {
    const store = getStore(storeId);
    if (!store) return;
    const listing = {
        id: genId(),
        asin: '',
        title: '',
        bullets: '',
        searchTerms: ''
    };
    if (!store.listings) store.listings = [];
    store.listings.push(listing);
    saveData();
    renderStores();
    addRecentAction(`${store.name} 添加 Listing`);
    editListing(listing.id);
}

// Auto-save on field change
document.addEventListener('change', function(e) {
    if (e.target.classList.contains('store-field')) {
        const storeId = e.target.dataset.store;
        const field = e.target.dataset.field;
        const val = e.target.value;
        const updates = { [field]: val };
        // Auto-update loginUrl when marketplace changes
        if (field === 'marketplace') {
            const mktInfo = getMarketplaceInfo(val);
            if (mktInfo && mktInfo.url) {
                updates.loginUrl = mktInfo.url;
                // Also update the loginUrl input field in the DOM
                const urlInput = document.querySelector(`.store-field[data-store="${storeId}"][data-field="loginUrl"]`);
                if (urlInput) urlInput.value = mktInfo.url;
            }
        }
        updateStore(storeId, updates);
    }
});

document.addEventListener('input', function(e) {
    if (e.target.classList.contains('store-field')) {
        const storeId = e.target.dataset.store;
        const field = e.target.dataset.field;
        // Debounce for text inputs
        if (window._storeFieldTimer) clearTimeout(window._storeFieldTimer);
        window._storeFieldTimer = setTimeout(() => {
            const input = document.querySelector(`.store-field[data-store="${storeId}"][data-field="${field}"]`);
            if (input) {
                updateStore(storeId, { [field]: input.value });
                // Visual feedback: brief highlight on the field
                input.style.borderColor = 'var(--success)';
                setTimeout(() => { input.style.borderColor = ''; }, 1000);
            }
        }, 600);
    }
});

// Expose necessary functions for inline onclick
window.openAddStore = openAddStore;
window.confirmDeleteStore = confirmDeleteStore;
window.openLoginUrl = openLoginUrl;
window.copyStoreCredentials = copyStoreCredentials;
window.toggleStoreCard = toggleStoreCard;
window.togglePwd = togglePwd;
