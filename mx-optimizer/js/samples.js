/**
 * samples.js - 达人带货样品管理 (Influencer Sample Management)
 */

// === Render ===
function renderSamples() {
    const samples = appData.samples || [];
    const stores = getStores();

    populateSampleFilters();

    const filterStore = document.getElementById('sampleFilterStore')?.value || 'all';
    const filterPlatform = document.getElementById('sampleFilterPlatform')?.value || 'all';
    const filterStatus = document.getElementById('sampleFilterStatus')?.value || 'all';

    let filtered = [...samples];
    if (filterStore !== 'all') filtered = filtered.filter(s => s.storeId === filterStore);
    if (filterPlatform !== 'all') filtered = filtered.filter(s => s.platform === filterPlatform);
    if (filterStatus !== 'all') filtered = filtered.filter(s => s.status === filterStatus);

    filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    updateSampleStats(filtered);

    const tbody = document.getElementById('sampleTableBody');
    if (!tbody) return;

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state">暂无样品记录</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(s => {
        const store = stores.find(st => st.id === s.storeId);
        return `
        <tr>
            <td>${escHtml(s.date || '')}</td>
            <td><strong>${escHtml(s.influencer || '')}</strong></td>
            <td>${escHtml(s.platform || '')}</td>
            <td>
                <div>${escHtml(s.product || '')}</div>
                ${s.link ? `<div class="sample-link"><a href="${escHtml(s.link)}" target="_blank" rel="noopener">${escHtml(truncateUrl(s.link))}</a></div>` : ''}
            </td>
            <td>${store ? `<span class="badge-store" style="background:${store.color};color:#fff;">${escHtml(store.name)}</span>` : '<span class="text-muted">未关联</span>'}</td>
            <td>${getSampleStatusBadge(s.status)}</td>
            <td>${escHtml(s.tracking || '')}</td>
            <td>
                <button class="btn btn-sm" onclick="editSample('${s.id}')" title="编辑">✏️</button>
                <button class="btn btn-sm btn-danger" onclick="deleteSample('${s.id}')" title="删除">🗑</button>
            </td>
        </tr>`;
    }).join('');
}

function truncateUrl(url) {
    if (url.length <= 40) return url;
    return url.slice(0, 37) + '...';
}

// === Status Badges ===
function getSampleStatusBadge(status) {
    const map = {
        'pending':    { label: '待审核',   cls: 'status-pending' },
        'approved':   { label: '已批准',   cls: 'status-approved' },
        'shipped':    { label: '已寄出',   cls: 'status-shipped' },
        'received':   { label: '已收到',   cls: 'status-received' },
        'shot':       { label: '已拍摄',   cls: 'status-shot' },
        'published':  { label: '已发布',   cls: 'status-published' },
        'rejected':   { label: '已拒绝',   cls: 'status-rejected' }
    };
    const info = map[status] || { label: status || '未知', cls: '' };
    return `<span class="sample-status ${info.cls}">${info.label}</span>`;
}

// === Stats ===
function updateSampleStats(samples) {
    const total = samples.length;
    const pending = samples.filter(s => s.status === 'pending').length;
    const shipped = samples.filter(s => s.status === 'shipped').length;
    const published = samples.filter(s => s.status === 'published').length;
    const el = document.getElementById('sampleStats');
    if (!el) return;
    el.innerHTML = `
        <span>总数: <strong>${total}</strong></span>
        <span class="stat-sep">|</span>
        <span>待审核: <strong class="count-pending">${pending}</strong></span>
        <span class="stat-sep">|</span>
        <span>已寄出: <strong class="count-shipped">${shipped}</strong></span>
        <span class="stat-sep">|</span>
        <span>已发布: <strong class="count-published">${published}</strong></span>
    `;
}

// === Filters ===
function populateSampleFilters() {
    const stores = getStores();
    const storeSelect = document.getElementById('sampleFilterStore');
    if (!storeSelect) return;
    const current = storeSelect.value;
    storeSelect.innerHTML = '<option value="all">全部店铺</option>' +
        stores.map(s => `<option value="${s.id}" ${current === s.id ? 'selected' : ''}>${escHtml(s.name)}</option>`).join('');
}

function populateSampleModalStore() {
    const stores = getStores();
    const select = document.getElementById('editSampleStore');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '<option value="">-- 选择店铺 --</option>' +
        stores.map(s => `<option value="${s.id}" ${current === s.id ? 'selected' : ''}>${escHtml(s.name)}</option>`).join('');
}

// === CRUD ===
function openAddSample() {
    document.getElementById('sampleModalTitle').textContent = '🎁 样品申请';
    document.getElementById('editSampleId').value = '';
    document.getElementById('editSampleDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('editSampleInfluencer').value = '';
    document.getElementById('editSamplePlatform').value = 'TikTok';
    document.getElementById('editSampleStore').value = '';
    document.getElementById('editSampleProduct').value = '';
    document.getElementById('editSampleLink').value = '';
    document.getElementById('editSampleValue').value = '';
    document.getElementById('editSampleTracking').value = '';
    document.getElementById('editSampleExpectedDate').value = '';
    document.getElementById('editSampleStatus').value = 'pending';
    document.getElementById('editSampleNotes').value = '';
    populateSampleModalStore();
    document.getElementById('sampleModal').classList.add('active');
    document.getElementById('editSampleInfluencer').focus();
}

function editSample(id) {
    const sample = (appData.samples || []).find(s => s.id === id);
    if (!sample) return;
    document.getElementById('sampleModalTitle').textContent = '✏️ 编辑样品申请';
    document.getElementById('editSampleId').value = sample.id;
    document.getElementById('editSampleDate').value = sample.date || '';
    document.getElementById('editSampleInfluencer').value = sample.influencer || '';
    document.getElementById('editSamplePlatform').value = sample.platform || 'TikTok';
    document.getElementById('editSampleStore').value = sample.storeId || '';
    document.getElementById('editSampleProduct').value = sample.product || '';
    document.getElementById('editSampleLink').value = sample.link || '';
    document.getElementById('editSampleValue').value = sample.value || '';
    document.getElementById('editSampleTracking').value = sample.tracking || '';
    document.getElementById('editSampleExpectedDate').value = sample.expectedDate || '';
    document.getElementById('editSampleStatus').value = sample.status || 'pending';
    document.getElementById('editSampleNotes').value = sample.notes || '';
    populateSampleModalStore();
    document.getElementById('sampleModal').classList.add('active');
}

function saveSample() {
    const id = document.getElementById('editSampleId').value;
    const data = {
        date: document.getElementById('editSampleDate').value,
        influencer: document.getElementById('editSampleInfluencer').value.trim(),
        platform: document.getElementById('editSamplePlatform').value,
        storeId: document.getElementById('editSampleStore').value,
        product: document.getElementById('editSampleProduct').value.trim(),
        link: document.getElementById('editSampleLink').value.trim(),
        value: parseFloat(document.getElementById('editSampleValue').value) || 0,
        tracking: document.getElementById('editSampleTracking').value.trim(),
        expectedDate: document.getElementById('editSampleExpectedDate').value,
        status: document.getElementById('editSampleStatus').value,
        notes: document.getElementById('editSampleNotes').value.trim()
    };

    if (!data.influencer) { showToast('请填写达人名称', 'error'); return; }
    if (!data.product) { showToast('请填写产品名称', 'error'); return; }

    if (id) {
        updateSample(id, data);
        addRecentAction(`更新样品: ${data.influencer} - ${data.product}`);
        showToast('样品已更新', 'success');
    } else {
        addSample(data);
        addRecentAction(`添加样品: ${data.influencer} - ${data.product}`);
        showToast('样品已添加', 'success');
    }
    closeSampleModal();
    renderSamples();
}

function deleteSample(id) {
    if (!confirm('确定要删除该样品记录吗？')) return;
    const sample = (appData.samples || []).find(s => s.id === id);
    if (!sample) return;
    appData.samples = appData.samples.filter(s => s.id !== id);
    saveData();
    addRecentAction(`删除样品: ${sample.influencer} - ${sample.product}`);
    showToast('已删除');
    renderSamples();
}

function closeSampleModal() {
    document.getElementById('sampleModal').classList.remove('active');
}

// === CSV Export ===
function exportSamplesToCSV() {
    const samples = appData.samples || [];
    if (samples.length === 0) {
        showToast('暂无样品数据可导出', 'error');
        return;
    }

    const stores = getStores();
    const statusLabels = {
        'pending': '待审核', 'approved': '已批准', 'shipped': '已寄出',
        'received': '已收到', 'shot': '已拍摄', 'published': '已发布', 'rejected': '已拒绝'
    };

    // UTF-8 BOM for WPS/Excel Chinese support
    let csv = '﻿';
    csv += '日期,达人名称,平台,所属店铺,产品名称,产品链接,样品价值,快递单号,状态,预计发布日期,备注\n';

    samples.forEach(s => {
        const store = stores.find(st => st.id === s.storeId);
        const storeName = store ? store.name : '未关联';
        const statusLabel = statusLabels[s.status] || s.status || '未知';
        const row = [
            s.date || '',
            s.influencer || '',
            s.platform || '',
            storeName,
            s.product || '',
            s.link || '',
            s.value || 0,
            s.tracking || '',
            statusLabel,
            s.expectedDate || '',
            (s.notes || '').replace(/,/g, '，')
        ];
        csv += row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `样品申请-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addRecentAction(`导出样品 CSV (${samples.length} 条)`);
    showToast(`已导出 ${samples.length} 条记录`, 'success');
}

// Expose globals for inline onclick
window.openAddSample = openAddSample;
window.editSample = editSample;
window.deleteSample = deleteSample;
window.exportSamplesToCSV = exportSamplesToCSV;
