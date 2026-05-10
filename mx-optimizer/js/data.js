/**
 * data.js - Data management layer (localStorage) V2
 * Stores is now an array of dynamic stores (not fixed a/b)
 */
const STORAGE_KEY = 'mx_optimizer_data_v2';

const DEFAULT_DATA = {
    stores: [],
    keywords: [],
    competitors: [],
    samples: [],
    scheduledTasks: [],
    settings: {
        maxTitleLength: 200,
        language: 'zh'
    },
    recentActions: [],
    nextId: 1000
};

let appData = null;

// === Load / Save ===
function loadData() {
    try {
        // Try V2 key first
        let raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            appData = JSON.parse(raw);
            ensureDefaults();
        } else {
            // Try V1 data and migrate
            raw = localStorage.getItem('mx_optimizer_data');
            if (raw) {
                const oldData = JSON.parse(raw);
                appData = migrateV1toV2(oldData);
                saveData(); // save in new format
                // Keep old data as backup but log
                console.log('Data migrated from V1 to V2');
            } else {
                appData = deepClone(DEFAULT_DATA);
            }
        }
    } catch (e) {
        console.error('Failed to load data:', e);
        appData = deepClone(DEFAULT_DATA);
    }
    return appData;
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
        console.error('Failed to save data:', e);
    }
}

function ensureDefaults() {
    if (!appData.stores) appData.stores = [];
    if (!appData.keywords) appData.keywords = [];
    if (!appData.competitors) appData.competitors = [];
    if (!appData.samples) appData.samples = [];
    if (!appData.scheduledTasks) appData.scheduledTasks = [];
    if (!appData.settings) appData.settings = { maxTitleLength: 200, language: 'zh' };
    if (!appData.recentActions) appData.recentActions = [];
    if (!appData.nextId) appData.nextId = 1000;
    // Ensure each store has the right fields
    appData.stores.forEach(s => {
        if (!s.listings) s.listings = [];
        if (!s.email) s.email = '';
        if (!s.password) s.password = '';
        const mktInfo = getMarketplaceInfo(s.marketplace);
        if (!s.loginUrl) s.loginUrl = mktInfo.url || 'https://sellercentral.amazon.com.mx';
        if (!s.marketplace) s.marketplace = 'MX';
        if (!s.color) s.color = getDefaultColor(appData.stores.indexOf(s));
        if (!s.status) s.status = 'active';
        if (!s.notes) s.notes = '';
        if (!s.sortOrder && s.sortOrder !== 0) s.sortOrder = appData.stores.indexOf(s);
        if (!s.createdAt) s.createdAt = new Date().toISOString();
    });
}

// === V1 -> V2 Migration ===
function migrateV1toV2(oldData) {
    const newData = deepClone(DEFAULT_DATA);
    newData.settings.maxTitleLength = oldData.settings?.maxTitleLength || 200;
    newData.settings.language = oldData.settings?.language || 'zh';
    newData.recentActions = oldData.recentActions || [];
    newData.nextId = oldData.nextId || 1000;
    // IMPORTANT: set appData before genId() since genId() references appData.nextId
    appData = newData;

    // Migrate stores
    const oldStores = oldData.stores || {};
    const nameMap = {}; // 'a' -> newId, 'b' -> newId
    const storeOrder = ['a', 'b'];
    storeOrder.forEach(key => {
        if (oldStores[key]) {
            const ns = oldStores[key];
            const newId = genId();
            nameMap[key] = newId;
            newData.stores.push({
                id: newId,
                name: ns.name || (key === 'a' ? '店铺A' : '店铺B'),
                email: '',
                password: '',
                loginUrl: 'https://sellercentral.amazon.com.mx',
                marketplace: 'MX',
                color: key === 'a' ? '#2563eb' : '#dc2626',
                status: 'active',
                notes: '',
                sortOrder: newData.stores.length,
                createdAt: new Date().toISOString(),
                listings: (ns.listings || []).map(l => ({ ...l }))
            });
        }
    });

    // Migrate keywords: update store references
    (oldData.keywords || []).forEach(k => {
        const kw = { ...k };
        if (kw.store && nameMap[kw.store]) {
            kw.store = nameMap[kw.store];
        }
        if (!kw.source) kw.source = 'manual';
        newData.keywords.push(kw);
    });

    // Migrate competitors
    newData.competitors = (oldData.competitors || []).map(c => ({ ...c }));

    // Add migration action
    newData.recentActions.unshift({
        text: '数据已从 V1 自动升级到 V2（店铺支持账号绑定）',
        time: new Date().toLocaleString('zh-CN')
    });

    return newData;
}

// === Helpers ===
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function genId() {
    return (appData.nextId++).toString(36) + Date.now().toString(36);
}

function getDefaultColor(index) {
    const colors = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];
    return colors[index % colors.length];
}

function addRecentAction(text) {
    appData.recentActions.unshift({
        text,
        time: new Date().toLocaleString('zh-CN')
    });
    if (appData.recentActions.length > 50) {
        appData.recentActions = appData.recentActions.slice(0, 50);
    }
    saveData();
}

// === Marketplace Configuration ===
const MARKETPLACES = [
    { id: 'MX', label: 'Amazon 墨西哥', shortLabel: 'Amazon MX', url: 'https://sellercentral.amazon.com.mx' },
    { id: 'US', label: 'Amazon 美国', shortLabel: 'Amazon US', url: 'https://sellercentral.amazon.com' },
    { id: 'CA', label: 'Amazon 加拿大', shortLabel: 'Amazon CA', url: 'https://sellercentral.amazon.ca' },
    { id: 'BR', label: 'Amazon 巴西', shortLabel: 'Amazon BR', url: 'https://sellercentral.amazon.com.br' },
    { id: 'TT_MX', label: 'TikTok Shop 墨西哥', shortLabel: 'TikTok Shop MX', url: 'https://seller.tiktokglobalshop.com' },
];

function getMarketplaceInfo(id) {
    return MARKETPLACES.find(m => m.id === id) || { id, label: id, shortLabel: id, url: '' };
}

function getMarketplaceOptions() {
    return MARKETPLACES.map(m => ({ value: m.id, label: m.label, url: m.url }));
}

// === Store Helpers ===
function getStores() {
    return appData.stores || [];
}

function getStore(id) {
    return (appData.stores || []).find(s => s.id === id);
}

function addStore(name) {
    const mktInfo = getMarketplaceInfo('MX');
    const store = {
        id: genId(),
        name: name || '新店铺',
        email: '',
        password: '',
        loginUrl: mktInfo.url,
        marketplace: 'MX',
        color: getDefaultColor(appData.stores.length),
        status: 'active',
        notes: '',
        sortOrder: appData.stores.length,
        createdAt: new Date().toISOString(),
        listings: []
    };
    appData.stores.push(store);
    saveData();
    addRecentAction(`添加店铺: ${name}`);
    return store;
}

function deleteStore(id) {
    if (!confirm('确定要删除该店铺及其所有 Listing 吗？')) return false;
    // Remove keywords assigned to this store
    appData.keywords.forEach(k => {
        if (k.store === id) k.store = '';
    });
    appData.stores = appData.stores.filter(s => s.id !== id);
    saveData();
    addRecentAction('删除店铺');
    return true;
}

function updateStore(id, fields) {
    const store = getStore(id);
    if (!store) return;
    Object.assign(store, fields);
    saveData();
}

function getStoreOptions() {
    return appData.stores.map(s => ({ value: s.id, label: s.name }));
}

// === Sample Helpers ===
function addSample(data) {
    const sample = {
        id: genId(),
        date: data.date || new Date().toISOString().slice(0, 10),
        influencer: data.influencer || '',
        platform: data.platform || 'TikTok',
        storeId: data.storeId || '',
        product: data.product || '',
        link: data.link || '',
        tracking: data.tracking || '',
        value: data.value || 0,
        expectedDate: data.expectedDate || '',
        status: data.status || 'pending',
        notes: data.notes || '',
        createdAt: new Date().toISOString()
    };
    if (!appData.samples) appData.samples = [];
    appData.samples.push(sample);
    saveData();
    return sample;
}

function updateSample(id, data) {
    const sample = (appData.samples || []).find(s => s.id === id);
    if (!sample) return;
    Object.assign(sample, data);
    saveData();
    return sample;
}

// === Export / Import ===
function exportData() {
    const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mx-optimizer-v2-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addRecentAction('导出数据备份');
}

function importData(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.keywords && data.stores) {
                    appData = data;
                    ensureDefaults();
                    saveData();
                    addRecentAction('导入数据恢复');
                    resolve(true);
                } else {
                    reject(new Error('无效的备份文件格式'));
                }
            } catch (err) {
                reject(new Error('文件解析失败: ' + err.message));
            }
        };
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.readAsText(file);
    });
}

function clearAllData() {
    if (confirm('确定要清除所有数据吗？此操作不可恢复！\n\n建议先点击顶部的"备份"按钮导出数据。')) {
        appData = deepClone(DEFAULT_DATA);
        saveData();
        addRecentAction('清除所有数据');
        return true;
    }
    return false;
}
