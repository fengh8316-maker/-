/**
 * optimizer.js - Listing content generation engine (dynamic stores)
 */
function updateOptListingSelect() {
    const storeId = document.getElementById('optStore').value;
    const select = document.getElementById('optListing');
    const currentVal = select.value;
    const store = getStore(storeId);

    select.innerHTML = '<option value="">-- 新建 --</option>';
    if (store) {
        (store.listings || []).forEach(l => {
            select.innerHTML += `<option value="${l.id}">${escHtml(l.title || '未命名 Listing')}</option>`;
        });
    }

    if (currentVal && Array.from(select.options).some(o => o.value === currentVal)) {
        select.value = currentVal;
    }
}

function populateOptStoreSelect() {
    const select = document.getElementById('optStore');
    const currentVal = select.value;
    select.innerHTML = getStores().map(s =>
        `<option value="${s.id}" ${s.color ? `style="border-left:3px solid ${s.color}"` : ''}>${escHtml(s.name)}</option>`
    ).join('');
    if (currentVal && Array.from(select.options).some(o => o.value === currentVal)) {
        select.value = currentVal;
    } else if (getStores().length > 0) {
        select.value = getStores()[0].id;
    }
}

function generateOptimizedListing() {
    const storeId = document.getElementById('optStore').value;
    const listingId = document.getElementById('optListing').value;
    const productName = document.getElementById('optProductName').value.trim();
    const brand = document.getElementById('optBrand').value.trim();
    const featuresText = document.getElementById('optFeatures').value.trim();
    const features = featuresText ? featuresText.split(/\n/).map(s => s.trim()).filter(Boolean) : [];

    if (!storeId) { showToast('请选择店铺', 'error'); return; }
    if (!productName) { showToast('请输入产品名称', 'error'); return; }

    const store = getStore(storeId);
    if (!store) { showToast('店铺不存在', 'error'); return; }

    // Get keywords for this store
    const storeKeywords = appData.keywords.filter(k => k.store === storeId);
    const titleCandidates = storeKeywords.filter(k => k.position === 'title' || k.position === 'pending');
    const bulletCandidates = storeKeywords.filter(k => k.position === 'bullets' || k.position === 'pending');
    const backendCandidates = storeKeywords.filter(k => k.position === 'backend' || k.position === 'pending');

    // --- Generate Title ---
    const titleWords = titleCandidates
        .sort((a, b) => (b.searchVolume || 0) - (a.searchVolume || 0))
        .slice(0, 5)
        .map(k => k.word);

    let title = '';
    if (brand) title += brand + ' ';
    title += productName;
    if (titleWords.length > 0) title += ' ' + titleWords.join(' ');

    const maxTitle = appData.settings.maxTitleLength || 200;
    if (title.length > maxTitle) {
        title = title.slice(0, maxTitle - 3) + '...';
    }

    // --- Generate Bullets ---
    const bulletKeywords = bulletCandidates
        .sort((a, b) => (b.searchVolume || 0) - (a.searchVolume || 0))
        .slice(0, 8)
        .map(k => k.word);

    const generatedBullets = [];
    if (features.length > 0) {
        features.forEach((f, i) => {
            const kw = bulletKeywords[i] || '';
            if (kw && !f.toLowerCase().includes(kw.toLowerCase())) {
                generatedBullets.push(`• ${f} — ${kw}`);
            } else {
                generatedBullets.push(`• ${f}`);
            }
        });
    }

    const remainingKeywords = bulletKeywords.slice(features.length);
    const bulletTemplates = [
        'Diseñado para', 'Ideal para', 'Compatible con',
        'Fácil de usar', 'Alta calidad', 'Resistente y duradero'
    ];
    remainingKeywords.forEach((kw, i) => {
        if (generatedBullets.length >= 5) return;
        const tmpl = bulletTemplates[i % bulletTemplates.length];
        generatedBullets.push(`• ${tmpl} ${kw}`);
    });

    while (generatedBullets.length < 3) {
        generatedBullets.push(`• ${productName} de alta calidad para tu uso diario`);
    }

    // --- Generate Search Terms ---
    const usedWords = new Set([...titleCandidates, ...bulletCandidates].map(k => k.word.toLowerCase()));
    const allBackendWords = backendCandidates
        .sort((a, b) => (b.searchVolume || 0) - (a.searchVolume || 0));

    let searchTermsWords = [];
    // Add unused keywords first
    allBackendWords.forEach(k => {
        if (!usedWords.has(k.word.toLowerCase())) {
            searchTermsWords.push(k.word);
        }
    });
    // Also add pending ones not yet used
    const pendingUnused = storeKeywords.filter(k =>
        k.position === 'pending' && !usedWords.has(k.word.toLowerCase())
    ).map(k => k.word);
    searchTermsWords = [...new Set([...searchTermsWords, ...pendingUnused])];

    let searchTerms = searchTermsWords.join(' ');
    while (countBytes(searchTerms) > 250 && searchTerms.includes(' ')) {
        const parts = searchTerms.split(' ');
        searchTerms = parts.slice(0, -1).join(' ');
    }

    // --- Display Results ---
    displayOptimizerResult({
        storeLabel: store.name,
        title,
        bullets: generatedBullets,
        searchTerms,
        titleWords: titleWords,
        bulletWords: bulletKeywords,
        backendWords: searchTermsWords
    });

    // Save to listing if editing existing one
    if (listingId && store) {
        const listing = (store.listings || []).find(l => l.id === listingId);
        if (listing) {
            listing.title = title;
            listing.bullets = generatedBullets.join('\n');
            listing.searchTerms = searchTerms;
            saveData();
            addRecentAction(`优化生成 Listing: ${productName}`);
        }
    } else {
        addRecentAction(`生成优化方案: ${productName}`);
    }
}

function displayOptimizerResult(data) {
    const container = document.getElementById('optimizerResult');

    const titleHtml = `
        <div class="opt-result-section">
            <h3>📌 Title 标题
                <button class="btn btn-sm opt-copy-btn" data-opt-copy="title">📋 复制</button>
            </h3>
            <div class="opt-result-content">${escHtml(data.title)}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">${data.title.length} 字符</div>
        </div>`;

    const bulletsText = data.bullets.join('\n');
    const bulletsHtml = `
        <div class="opt-result-section">
            <h3>📝 Bullet Points
                <button class="btn btn-sm opt-copy-btn" data-opt-copy="bullets">📋 复制</button>
            </h3>
            <div class="opt-result-content">${data.bullets.map(b => escHtml(b)).join('\n')}</div>
        </div>`;

    const kwTitleHtml = data.titleWords.length > 0 ? `
        <div class="opt-result-section">
            <h3>🎯 标题植入关键词</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
                ${data.titleWords.map(w => `<span class="badge-position badge-pos-title">${escHtml(w)}</span>`).join('')}
            </div>
        </div>` : '';

    const kwBulletHtml = data.bulletWords.length > 0 ? `
        <div class="opt-result-section">
            <h3>🎯 Bullet植入关键词</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
                ${data.bulletWords.map(w => `<span class="badge-position badge-pos-bullets">${escHtml(w)}</span>`).join('')}
            </div>
        </div>` : '';

    const searchTermsHtml = `
        <div class="opt-result-section">
            <h3>🔍 后台搜索词
                <button class="btn btn-sm opt-copy-btn" data-opt-copy="searchTerms">📋 复制</button>
            </h3>
            <div class="opt-result-content">${escHtml(data.searchTerms)}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">${countBytes(data.searchTerms)} / 250 字节</div>
        </div>`;

    const statsHtml = `
        <div class="opt-result-section">
            <h3>📊 优化统计</h3>
            <div style="display:flex;gap:16px;font-size:13px;">
                <div>标题: ${data.title.length} 字符</div>
                <div>Bullet: ${data.bullets.length} 条</div>
                <div>后台词: ${data.backendWords.length} 个词, ${countBytes(data.searchTerms)} 字节</div>
            </div>
        </div>`;

    container.innerHTML = `<div class="card">
        <div class="card-header"><h3>✅ ${escHtml(data.storeLabel)} — 优化结果</h3></div>
        <div class="card-body">
            ${titleHtml}${bulletsHtml}${kwTitleHtml}${kwBulletHtml}${searchTermsHtml}${statsHtml}
        </div>
    </div>`;
}
