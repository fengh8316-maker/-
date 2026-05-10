/**
 * competitors.js - Competitor tracking module
 */
function renderCompetitors() {
    const tbody = document.getElementById('competitorTableBody');
    const competitors = appData.competitors;

    if (competitors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">暂无竞品数据</td></tr>';
        return;
    }

    const allKeywords = appData.keywords.map(k => k.word.toLowerCase());

    tbody.innerHTML = competitors.map(c => {
        const cKeywords = (c.keywords || []).map(k => k.toLowerCase());
        const shared = cKeywords.filter(k => allKeywords.includes(k)).length;
        const unique = cKeywords.filter(k => !allKeywords.includes(k)).length;

        return `<tr>
            <td><code>${escHtml(c.asin)}</code></td>
            <td>${escHtml(c.name || '-')}</td>
            <td>${cKeywords.length}</td>
            <td>${shared}</td>
            <td>${unique}</td>
            <td>
                <button class="btn btn-sm" onclick="viewCompetitor('${c.id}')">🔍 查看</button>
                <button class="btn btn-sm" onclick="editCompetitor('${c.id}')">✏️</button>
                <button class="btn btn-sm btn-danger" onclick="deleteCompetitor('${c.id}')">🗑</button>
            </td>
        </tr>`;
    }).join('');
}

function openAddCompetitor() {
    document.getElementById('compModalTitle').textContent = '添加竞品';
    document.getElementById('editCompId').value = '';
    document.getElementById('editCompAsin').value = '';
    document.getElementById('editCompName').value = '';
    document.getElementById('editCompKeywords').value = '';
    document.getElementById('competitorModal').classList.add('active');
}

function editCompetitor(id) {
    const c = appData.competitors.find(comp => comp.id === id);
    if (!c) return;
    document.getElementById('compModalTitle').textContent = '编辑竞品';
    document.getElementById('editCompId').value = c.id;
    document.getElementById('editCompAsin').value = c.asin;
    document.getElementById('editCompName').value = c.name || '';
    document.getElementById('editCompKeywords').value = (c.keywords || []).join('\n');
    document.getElementById('competitorModal').classList.add('active');
}

function saveCompetitor() {
    const id = document.getElementById('editCompId').value;
    const asin = document.getElementById('editCompAsin').value.trim().toUpperCase();
    const name = document.getElementById('editCompName').value.trim();
    const kwText = document.getElementById('editCompKeywords').value.trim();

    if (!asin) { showToast('请输入 ASIN', 'error'); return; }

    const keywords = kwText ? kwText.split(/[\n,]+/).map(k => k.trim()).filter(Boolean) : [];

    if (id) {
        const c = appData.competitors.find(comp => comp.id === id);
        if (c) {
            c.asin = asin;
            c.name = name;
            c.keywords = keywords;
            addRecentAction(`编辑竞品: ${asin}`);
        }
    } else {
        appData.competitors.push({
            id: genId(),
            asin,
            name,
            keywords,
            createdAt: new Date().toISOString()
        });
        addRecentAction(`添加竞品: ${asin}`);
    }

    saveData();
    closeCompetitorModal();
    refreshAllUI();
    showToast('保存成功', 'success');
}

function viewCompetitor(id) {
    const c = appData.competitors.find(comp => comp.id === id);
    if (!c) return;

    const detail = document.getElementById('competitorDetail');
    const kws = c.keywords || [];
    const ourKws = appData.keywords.map(k => k.word.toLowerCase());
    const shared = kws.filter(k => ourKws.includes(k.toLowerCase()));
    const unique = kws.filter(k => !ourKws.includes(k.toLowerCase()));
    const missing = ourKws.filter(k => !kws.map(x => x.toLowerCase()).includes(k.toLowerCase()));

    detail.innerHTML = `
        <div style="margin-bottom:16px;">
            <h4 style="margin-bottom:8px;">竞品: ${escHtml(c.name || c.asin)}</h4>
            <p style="color:var(--text-muted);font-size:13px;">ASIN: <code>${c.asin}</code></p>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;">
            <div class="card" style="border-color: #bbf7d0;">
                <div class="card-header"><h3>✅ 共同关键词 (${shared.length})</h3></div>
                <div class="card-body" style="max-height:200px;overflow-y:auto;">
                    ${shared.length > 0 ? shared.map(k => `<div style="font-size:12px;padding:4px 0;">${escHtml(k)}</div>`).join('') : '<div class="empty-hint">无</div>'}
                </div>
            </div>
            <div class="card" style="border-color: #fecaca;">
                <div class="card-header"><h3>🆕 竞品独有 (${unique.length})</h3></div>
                <div class="card-body" style="max-height:200px;overflow-y:auto;">
                    ${unique.length > 0 ? unique.map(k => `<div style="font-size:12px;padding:4px 0;">${escHtml(k)} <button class="btn btn-sm" onclick="quickAddKeyword('${escHtml(k)}')">➕</button></div>`).join('') : '<div class="empty-hint">无</div>'}
                </div>
            </div>
            <div class="card" style="border-color: #bfdbfe;">
                <div class="card-header"><h3>🔵 你独有 (${missing.length})</h3></div>
                <div class="card-body" style="max-height:200px;overflow-y:auto;">
                    ${missing.length > 0 ? missing.map(k => `<div style="font-size:12px;padding:4px 0;">${escHtml(k)}</div>`).join('') : '<div class="empty-hint">无</div>'}
                </div>
            </div>
        </div>`;
}

function quickAddKeyword(word) {
    if (appData.keywords.some(k => k.word.toLowerCase() === word.toLowerCase())) {
        showToast('关键词已存在', 'error');
        return;
    }
    appData.keywords.push({
        id: genId(),
        word,
        searchVolume: 0,
        competition: 'medium',
        store: '',
        position: 'pending',
        category: 'core',
        notes: '从竞品采集',
        createdAt: new Date().toISOString()
    });
    saveData();
    refreshAllUI();
    addRecentAction(`从竞品采集关键词: ${word}`);
    showToast(`已添加: ${word}`, 'success');
}

function deleteCompetitor(id) {
    if (!confirm('确定删除该竞品？')) return;
    appData.competitors = appData.competitors.filter(c => c.id !== id);
    saveData();
    refreshAllUI();
    document.getElementById('competitorDetail').innerHTML = '<div class="empty-hint">选择一个竞品查看详情</div>';
    addRecentAction('删除竞品');
    showToast('已删除');
}

function closeCompetitorModal() {
    document.getElementById('competitorModal').classList.remove('active');
}
