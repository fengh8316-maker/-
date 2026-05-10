/**
 * keywords.js - Keyword management with suggestion library integration
 */
function renderKeywordTable() {
    const filterStore = document.getElementById('kwFilterStore').value;
    const filterStatus = document.getElementById('kwFilterStatus').value;
    const tbody = document.getElementById('keywordTableBody');
    let keywords = appData.keywords;

    if (filterStore !== 'all') {
        keywords = keywords.filter(k => (k.store || '') === filterStore);
    }
    if (filterStatus !== 'all') {
        keywords = keywords.filter(k => (k.position || 'pending') === filterStatus);
    }

    if (keywords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">暂无关键词，点击右上角添加，或从"建议"Tab 一键导入</td></tr>';
        return;
    }

    tbody.innerHTML = keywords.map(k => {
        const storeInfo = k.store ? getStore(k.store) : null;
        const storeLabel = storeInfo
            ? `<span class="badge-store" style="background:${storeInfo.color}22;color:${storeInfo.color};border:1px solid ${storeInfo.color}44;">${escHtml(storeInfo.name)}</span>`
            : '<span class="badge-store" style="background:#f1f5f9;color:#64748b;">未分配</span>';

        const posLabel = k.position === 'title' ? '<span class="badge-position badge-pos-title">标题</span>'
            : k.position === 'bullets' ? '<span class="badge-position badge-pos-bullets">Bullet</span>'
            : k.position === 'backend' ? '<span class="badge-position badge-pos-backend">后台词</span>'
            : '<span class="badge-position badge-pos-pending">待分配</span>';

        const compLabel = k.competition === 'low' ? '<span class="badge-competition badge-low">低</span>'
            : k.competition === 'high' ? '<span class="badge-competition badge-high">高</span>'
            : '<span class="badge-competition badge-medium">中</span>';

        const catLabel = k.category === 'core' ? '核心大词' : k.category === 'longtail' ? '长尾词'
            : k.category === 'scenario' ? '场景词' : k.category === 'attribute' ? '属性词' : k.category || '未分类';

        const sourceIcon = k.source === 'suggestion' ? '📚' : k.source === 'competitor' ? '🔍' : '✏️';

        return `<tr>
            <td style="width:30px"><input type="checkbox" class="kw-checkbox" value="${k.id}"></td>
            <td><strong>${escHtml(k.word)}</strong> <span style="font-size:11px;color:var(--text-muted);" title="${k.source || 'manual'}">${sourceIcon}</span></td>
            <td>${k.searchVolume || '-'}</td>
            <td>${compLabel}</td>
            <td>${storeLabel}</td>
            <td>${posLabel}</td>
            <td>${catLabel}</td>
            <td style="white-space:nowrap">
                <button class="btn btn-sm" onclick="editKeyword('${k.id}')" title="编辑">✏️</button>
                <button class="btn btn-sm btn-danger" onclick="deleteKeyword('${k.id}')" title="删除">🗑</button>
            </td>
        </tr>`;
    }).join('');
}

function renderSuggestions() {
    const container = document.getElementById('suggestionsContainer');
    const searchVal = (document.getElementById('suggestionSearch')?.value || '').toLowerCase();

    let html = '';
    for (const catKey of CATEGORY_ORDER) {
        const cat = KEYWORD_SUGGESTIONS[catKey];
        if (!cat) continue;

        const filtered = cat.keywords.filter(k =>
            !searchVal || k.word.toLowerCase().includes(searchVal) || cat.name.toLowerCase().includes(searchVal)
        );
        if (filtered.length === 0 && searchVal) continue;

        const checkedAttr = `sug_${catKey}_all`;
        html += `
        <div class="suggestion-category">
            <div class="sug-cat-header" onclick="toggleSugCat('${catKey}')">
                <span class="sug-cat-title">${cat.name} <span class="text-muted">(${filtered.length} 个词)</span></span>
                <span class="chevron">▼</span>
            </div>
            <div class="sug-cat-body" id="sugCat_${catKey}">
                <div class="sug-cat-actions">
                    <label><input type="checkbox" onchange="toggleSugCategory('${catKey}')"> 全选</label>
                    <button class="btn btn-sm btn-primary" onclick="addSuggestionsToLibrary('${catKey}')">➕ 添加到词库</button>
                </div>
                <div class="sug-words-grid">
                    ${filtered.map(k => `
                        <label class="sug-word-item">
                            <input type="checkbox" class="sug-cb" data-cat="${catKey}" value="${escHtml(k.word)}">
                            <span class="sug-word">${escHtml(k.word)}</span>
                            <span class="sug-meta">${k.volume} | ${k.competition === 'high' ? '竞争高' : k.competition === 'low' ? '竞争低' : '竞争中'}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
        </div>`;
    }

    container.innerHTML = html ||
        '<div class="empty-hint" style="padding:40px;">未找到匹配的关键词建议</div>';
}

function toggleSugCat(catKey) {
    const body = document.getElementById('sugCat_' + catKey);
    if (body) {
        body.classList.toggle('collapsed');
        const ch = body.parentElement.querySelector('.chevron');
        if (ch) ch.classList.toggle('rotated');
    }
}

function toggleSugCategory(catKey) {
    const checked = event.target.checked;
    document.querySelectorAll(`.sug-cb[data-cat="${catKey}"]`).forEach(cb => cb.checked = checked);
}

function addSuggestionsToLibrary(catKey) {
    const cat = KEYWORD_SUGGESTIONS[catKey];
    if (!cat) return;

    const checkedBoxes = document.querySelectorAll(`.sug-cb[data-cat="${catKey}"]:checked`);
    if (checkedBoxes.length === 0) {
        showToast('请先选择关键词', 'error');
        return;
    }

    let added = 0;
    checkedBoxes.forEach(cb => {
        const word = cb.value;
        if (appData.keywords.some(k => k.word.toLowerCase() === word.toLowerCase())) return;

        const sugData = cat.keywords.find(k => k.word === word);
        appData.keywords.push({
            id: genId(),
            word,
            searchVolume: sugData?.volume || 0,
            competition: sugData?.competition || 'medium',
            store: '',
            position: 'pending',
            category: sugData?.category || 'core',
            notes: '来自建议库',
            source: 'suggestion',
            createdAt: new Date().toISOString()
        });
        added++;
    });

    if (added > 0) {
        saveData();
        refreshAllUI();
        addRecentAction(`从建议库添加 ${added} 个关键词`);
        showToast(`已添加 ${added} 个关键词到词库`, 'success');
    } else {
        showToast('所选关键词已存在于词库中', 'error');
    }
}

// Auto-save keyword fields inline on change (store/position assignment from table)
function initKeywordAutoSave() {
    // This is handled by batch actions, no need for auto-save per cell
}

// === Existing functions with dynamic store support ===
function openAddKeyword() {
    document.getElementById('modalTitle').textContent = '添加关键词';
    document.getElementById('editKeywordId').value = '';
    document.getElementById('editKeywordWord').value = '';
    document.getElementById('editKeywordVolume').value = '';
    document.getElementById('editKeywordCompetition').value = 'medium';
    document.getElementById('editKeywordStore').value = '';
    document.getElementById('editKeywordPosition').value = 'pending';
    document.getElementById('editKeywordCategory').value = 'core';
    document.getElementById('editKeywordNotes').value = '';

    // Populate store dropdown dynamically
    populateKeywordStoreSelect();
    document.getElementById('keywordModal').classList.add('active');
}

function populateKeywordStoreSelect() {
    const select = document.getElementById('editKeywordStore');
    const currentVal = select.value;
    select.innerHTML = '<option value="">未分配</option>' +
        getStores().map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
    select.value = currentVal;
}

function editKeyword(id) {
    const k = appData.keywords.find(kw => kw.id === id);
    if (!k) return;
    document.getElementById('modalTitle').textContent = '编辑关键词';
    document.getElementById('editKeywordId').value = k.id;
    document.getElementById('editKeywordWord').value = k.word;
    document.getElementById('editKeywordVolume').value = k.searchVolume || '';
    document.getElementById('editKeywordCompetition').value = k.competition || 'medium';
    document.getElementById('editKeywordStore').value = k.store || '';
    document.getElementById('editKeywordPosition').value = k.position || 'pending';
    document.getElementById('editKeywordCategory').value = k.category || 'core';
    document.getElementById('editKeywordNotes').value = k.notes || '';
    populateKeywordStoreSelect();
    document.getElementById('editKeywordStore').value = k.store || '';
    document.getElementById('keywordModal').classList.add('active');
}

function saveKeyword() {
    const id = document.getElementById('editKeywordId').value;
    const word = document.getElementById('editKeywordWord').value.trim();
    if (!word) { showToast('请输入关键词', 'error'); return; }

    const data = {
        word,
        searchVolume: parseInt(document.getElementById('editKeywordVolume').value) || 0,
        competition: document.getElementById('editKeywordCompetition').value,
        store: document.getElementById('editKeywordStore').value || '',
        position: document.getElementById('editKeywordPosition').value,
        category: document.getElementById('editKeywordCategory').value,
        notes: document.getElementById('editKeywordNotes').value.trim()
    };

    if (id) {
        const idx = appData.keywords.findIndex(k => k.id === id);
        if (idx >= 0) {
            const oldSource = appData.keywords[idx].source;
            Object.assign(appData.keywords[idx], data);
            if (oldSource) appData.keywords[idx].source = oldSource;
            addRecentAction(`编辑关键词: ${word}`);
        }
    } else {
        data.id = genId();
        data.source = 'manual';
        data.createdAt = new Date().toISOString();
        appData.keywords.push(data);
        addRecentAction(`添加关键词: ${word}`);
    }

    saveData();
    closeKeywordModal();
    refreshAllUI();
    showToast('保存成功', 'success');
}

function deleteKeyword(id) {
    if (!confirm('确定删除该关键词？')) return;
    const kw = appData.keywords.find(k => k.id === id);
    appData.keywords = appData.keywords.filter(k => k.id !== id);
    saveData();
    refreshAllUI();
    addRecentAction(`删除关键词: ${kw ? kw.word : id}`);
    showToast('已删除');
}

function closeKeywordModal() {
    document.getElementById('keywordModal').classList.remove('active');
}

function batchImportKeywords() {
    const text = prompt(
        '批量导入关键词（每行一个，格式：关键词,搜索量,竞争度）\n\n' +
        '示例:\ncargador usb tipo c,5000,medio\ncargador rapido 65w,3000,alto\n\n' +
        '竞争度: alto(高) / medio(中) / bajo(低)'
    );
    if (!text) return;

    const lines = text.trim().split('\n');
    let count = 0;
    lines.forEach(line => {
        const parts = line.split(',').map(s => s.trim());
        if (!parts[0]) return;
        const word = parts[0];
        if (appData.keywords.some(k => k.word.toLowerCase() === word.toLowerCase())) return;

        appData.keywords.push({
            id: genId(),
            word,
            searchVolume: parseInt(parts[1]) || 0,
            competition: parts[2] === 'alto' || parts[2] === 'high' ? 'high'
                : parts[2] === 'bajo' || parts[2] === 'low' ? 'low' : 'medium',
            store: '',
            position: 'pending',
            category: 'core',
            notes: '',
            source: 'manual',
            createdAt: new Date().toISOString()
        });
        count++;
    });

    saveData();
    refreshAllUI();
    addRecentAction(`批量导入 ${count} 个关键词`);
    showToast(`成功导入 ${count} 个关键词`, 'success');
}

function applyBatchAction() {
    const checkboxes = document.querySelectorAll('.kw-checkbox:checked');
    if (checkboxes.length === 0) { showToast('请先选择关键词', 'error'); return; }

    const store = document.getElementById('batchStore').value;
    const position = document.getElementById('batchPosition').value;
    const ids = Array.from(checkboxes).map(cb => cb.value);

    ids.forEach(id => {
        const k = appData.keywords.find(kw => kw.id === id);
        if (!k) return;
        if (store !== '') k.store = store;
        if (position) k.position = position;
    });

    saveData();
    refreshAllUI();
    addRecentAction(`批量操作 ${ids.length} 个关键词`);
    showToast(`已更新 ${ids.length} 个关键词`, 'success');
}

function batchDeleteKeywords() {
    const checkboxes = document.querySelectorAll('.kw-checkbox:checked');
    if (checkboxes.length === 0) { showToast('请先选择关键词', 'error'); return; }
    if (!confirm(`确定删除选中的 ${checkboxes.length} 个关键词？`)) return;

    const ids = Array.from(checkboxes).map(cb => cb.value);
    appData.keywords = appData.keywords.filter(k => !ids.includes(k.id));
    saveData();
    refreshAllUI();
    addRecentAction(`批量删除 ${ids.length} 个关键词`);
    showToast(`已删除 ${ids.length} 个关键词`);
}

function updateKeywordCheckboxUI() {
    const checked = document.querySelectorAll('.kw-checkbox:checked').length;
    document.getElementById('selectedCount').textContent = checked;
    document.getElementById('batchActions').style.display = checked > 0 ? 'flex' : 'none';
}

function switchKeywordTab(tab) {
    document.querySelectorAll('.kw-subtab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.kw-subtab-content').forEach(el => el.classList.remove('active'));
    document.querySelector(`.kw-subtab[data-subtab="${tab}"]`).classList.add('active');
    document.getElementById(`kwSub_${tab}`).classList.add('active');
    if (tab === 'suggestions') renderSuggestions();
    if (tab === 'library') renderKeywordTable();
}

// Populate batch store dropdown dynamically
function populateBatchStoreSelect() {
    const select = document.getElementById('batchStore');
    select.innerHTML = getStores().map(s =>
        `<option value="${s.id}">分配到 ${escHtml(s.name)}</option>`
    ).join('');
    // Add unassign option
    select.insertAdjacentHTML('afterbegin', '<option value="">取消分配</option>');
}

// Populate keyword filter store dropdown
function populateKeywordFilterSelect() {
    const select = document.getElementById('kwFilterStore');
    const currentVal = select.value;
    select.innerHTML = '<option value="all">全部店铺</option>' +
        '<option value="unassigned">未分配</option>' +
        getStores().map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
    select.value = currentVal;
}
