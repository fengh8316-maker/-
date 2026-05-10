/**
 * bot.js - 定时任务机器人 (Scheduled Task Bot)
 * 自动按计划执行任务：导出样品、备份数据、刷新界面等
 */
(function() {
    'use strict';

    let schedulerTimer = null;
    const CHECK_INTERVAL = 60000; // 每分钟检查一次

    // === 任务执行映射 ===
    const ACTION_MAP = {
        'exportSamplesToCSV': {
            label: '导出样品 CSV',
            execute: function() {
                if ((appData.samples || []).length === 0) {
                    showToast('⏰ 暂无样品数据，跳过', '');
                    return false;
                }
                exportSamplesToCSV();
                showToast('⏰ 样品 CSV 已导出', 'success');
                return true;
            }
        },
        'exportData': {
            label: '备份数据',
            execute: function() {
                exportData();
                showToast('⏰ 数据备份完成', 'success');
                return true;
            }
        },
        'autoAssignKeywords': {
            label: '自动分配关键词',
            execute: function() {
                const result = batchAssignKeywords();
                if (result.count > 0) {
                    refreshAllUI();
                    showToast(`⏰ 已自动分配 ${result.count} 个关键词`, 'success');
                } else {
                    showToast('⏰ 没有待分配的关键词', '');
                }
                return true;
            }
        },
        'crossCollectKeywords': {
            label: '交叉采集关键词',
            execute: function() {
                const result = batchCrossCollect();
                if (result.count > 0) {
                    refreshAllUI();
                    showToast(`⏰ 交叉采集完成，转移了 ${result.count} 个关键词`, 'success');
                } else {
                    showToast('⏰ 交叉采集完成，无需要转移的关键词', '');
                }
                return true;
            }
        },
        'dailyWorkflow': {
            label: '📋 每日工作流',
            execute: function() {
                const assignResult = batchAssignKeywords();
                const crossResult = batchCrossCollect();
                const tasks = [];
                if (assignResult.count > 0) tasks.push(`分配 ${assignResult.count} 个关键词`);
                if (crossResult.count > 0) tasks.push(`转移 ${crossResult.count} 个关键词`);
                const summary = generateAutoReport();
                refreshAllUI();
                const msg = '⏰ 每日工作流执行完成\n' +
                    (tasks.length > 0 ? tasks.join('、') + '\n' : '无待处理项\n') +
                    `📊 ${summary}`;
                showToast(msg, 'success');
                return true;
            }
        },
        'switchTabDashboard': {
            label: '查看仪表盘',
            execute: function() { switchTab('dashboard'); return true; }
        },
        'switchTabKeywords': {
            label: '查看关键词',
            execute: function() { switchTab('keywords'); return true; }
        },
        'switchTabSamples': {
            label: '查看样品',
            execute: function() { switchTab('samples'); return true; }
        }
    };

    function getActionOptions() {
        return Object.entries(ACTION_MAP).map(([key, val]) => ({
            value: key,
            label: val.label
        }));
    }

    // === 自动化工作函数 ===
    function batchAssignKeywords() {
        const keywords = appData.keywords || [];
        const unassigned = keywords.filter(k => !k.store);
        if (unassigned.length === 0) return { count: 0 };

        const stores = getStores();
        if (stores.length === 0) return { count: 0 };

        const storeA = stores[0];
        const storeB = stores.length > 1 ? stores[1] : null;

        const core = unassigned.filter(k => k.category === 'core');
        const longtail = unassigned.filter(k => k.category === 'longtail');
        const scenario = unassigned.filter(k => k.category === 'scenario');
        const other = unassigned.filter(k => !k.category || k.category === 'attribute');

        let assigned = 0;

        // Core keywords: split between stores, or all to storeA
        if (core.length > 0 && storeB) {
            const half = Math.ceil(core.length / 2);
            core.slice(0, half).forEach(k => { k.store = storeA.id; k.position = 'title'; assigned++; });
            core.slice(half).forEach(k => { k.store = storeB.id; k.position = 'backend'; assigned++; });
        } else if (core.length > 0) {
            core.forEach(k => { k.store = storeA.id; k.position = 'title'; assigned++; });
        }

        // Longtail: to storeB if exists, else storeA
        if (longtail.length > 0) {
            const target = storeB || storeA;
            longtail.forEach(k => { k.store = target.id; k.position = 'bullets'; assigned++; });
        }

        // Scenario: to last store
        if (scenario.length > 0) {
            const target = storeB || storeA;
            scenario.forEach(k => { k.store = target.id; k.position = 'backend'; assigned++; });
        }

        // Other: spread evenly
        if (other.length > 0 && storeB) {
            other.forEach((k, i) => {
                k.store = i % 2 === 0 ? storeA.id : storeB.id;
                k.position = 'pending';
                assigned++;
            });
        } else if (other.length > 0) {
            other.forEach(k => { k.store = storeA.id; k.position = 'pending'; assigned++; });
        }

        if (assigned > 0) {
            saveData();
            addRecentAction(`🤖 自动分配 ${assigned} 个关键词到店铺`);
        }
        return { count: assigned };
    }

    function batchCrossCollect() {
        const stores = getStores();
        if (stores.length < 2) return { count: 0 };

        const storeA = stores[0];
        const storeB = stores[1];

        const aKeys = appData.keywords.filter(k => k.store === storeA.id).map(k => k.word.toLowerCase());
        const bKeys = appData.keywords.filter(k => k.store === storeB.id).map(k => k.word.toLowerCase());

        const aToB = appData.keywords.filter(k => k.store === storeA.id && !bKeys.includes(k.word.toLowerCase()));
        const bToA = appData.keywords.filter(k => k.store === storeB.id && !aKeys.includes(k.word.toLowerCase()));

        let transferred = 0;

        // Transfer up to 20 keywords from A to B (core words for B's title)
        aToB.slice(0, 20).forEach(k => {
            k.store = storeB.id;
            k.position = k.category === 'core' ? 'title' : 'pending';
            transferred++;
        });

        // Transfer up to 20 keywords from B to A (core words for A's backend)
        bToA.slice(0, 20).forEach(k => {
            k.store = storeA.id;
            k.position = k.category === 'core' ? 'backend' : 'pending';
            transferred++;
        });

        if (transferred > 0) {
            saveData();
            addRecentAction(`🤖 自动交叉采集 ${transferred} 个关键词`);
        }
        return { count: transferred };
    }

    function generateAutoReport() {
        const stores = getStores();
        const keywords = appData.keywords || [];
        const samples = appData.samples || [];
        const competitors = appData.competitors || [];

        const hasKeywords = keywords.length;
        const hasSamples = samples.length > 0;
        const hasCompetitors = competitors.length > 0;
        const unassigned = keywords.filter(k => !k.store).length;

        let parts = [];
        parts.push(`${stores.length} 个店铺`);
        parts.push(`${keywords.length} 个关键词`);
        if (unassigned > 0) parts.push(`${unassigned} 个待分配`);
        if (samples.length > 0) parts.push(`${samples.length} 个样品`);
        if (competitors.length > 0) parts.push(`${competitors.length} 个竞品`);

        return parts.join('、');
    }

    // === 一键工作流按钮 ===
    function runDailyWorkflow() {
        const action = ACTION_MAP['dailyWorkflow'];
        if (action) action.execute();
    }

    function runAutoAssign() {
        const action = ACTION_MAP['autoAssignKeywords'];
        if (action) action.execute();
    }

    function runCrossCollect() {
        const action = ACTION_MAP['crossCollectKeywords'];
        if (action) action.execute();
    }

    // === 调度引擎 ===
    function startScheduler() {
        if (schedulerTimer) return;
        // 首次启动时执行一次检查
        checkTasks();
        schedulerTimer = setInterval(checkTasks, CHECK_INTERVAL);
        console.log('[Bot] 定时任务调度器已启动');
    }

    function stopScheduler() {
        if (schedulerTimer) {
            clearInterval(schedulerTimer);
            schedulerTimer = null;
            console.log('[Bot] 定时任务调度器已停止');
        }
    }

    function isSchedulerRunning() {
        return schedulerTimer !== null;
    }

    function checkTasks() {
        const tasks = appData.scheduledTasks || [];
        const now = new Date();
        let hasEnabled = false;

        tasks.forEach(task => {
            if (!task.enabled) return;
            hasEnabled = true;
            if (shouldRun(task, now)) {
                executeTask(task);
                task.lastRun = now.toISOString();
                task.nextRun = calcNextRun(task);
                saveData();
                renderScheduledTasks();
            }
        });

        // 如果没有启用任何任务，自动停止调度器
        if (!hasEnabled && isSchedulerRunning()) {
            stopScheduler();
        }
    }

    function shouldRun(task, now) {
        if (!task.nextRun) {
            task.nextRun = calcNextRun(task);
            return false;
        }
        const nextTime = new Date(task.nextRun);
        return now >= nextTime;
    }

    function calcNextRun(task) {
        const sched = task.schedule;
        if (!sched) return null;

        const now = new Date();
        const next = new Date(now);

        switch (sched.type) {
            case 'daily': {
                next.setHours(sched.hour || 0, sched.minute || 0, 0, 0);
                if (next <= now) next.setDate(next.getDate() + 1);
                break;
            }
            case 'weekly': {
                const targetDay = sched.dayOfWeek || 0;
                next.setHours(sched.hour || 0, sched.minute || 0, 0, 0);
                const currentDay = next.getDay();
                let diff = targetDay - currentDay;
                if (diff < 0 || (diff === 0 && next <= now)) diff += 7;
                next.setDate(next.getDate() + diff);
                break;
            }
            case 'interval': {
                const minutes = sched.minutes || 60;
                next.setTime(now.getTime() + minutes * 60000);
                break;
            }
            default:
                return null;
        }

        return next.toISOString();
    }

    function executeTask(task) {
        const action = ACTION_MAP[task.action];
        if (!action) {
            console.warn('[Bot] 未知任务操作:', task.action);
            return;
        }
        try {
            action.execute();
        } catch (e) {
            console.error('[Bot] 任务执行失败:', task.name, e);
            showToast(`⚠️ 定时任务「${task.name}」执行失败`, 'error');
        }
    }

    // === CRUD ===
    function getScheduledTasks() {
        return appData.scheduledTasks || [];
    }

    function addScheduledTask(data) {
        const task = {
            id: genId(),
            name: data.name || '新任务',
            action: data.action || 'refreshAllUI',
            params: data.params || {},
            schedule: {
                type: data.scheduleType || 'daily',
                hour: data.hour !== undefined ? data.hour : 9,
                minute: data.minute !== undefined ? data.minute : 0,
                minutes: data.minutes || 60,
                dayOfWeek: data.dayOfWeek !== undefined ? data.dayOfWeek : 1
            },
            enabled: true,
            lastRun: null,
            nextRun: null,
            createdAt: new Date().toISOString()
        };
        task.nextRun = calcNextRun(task);
        if (!appData.scheduledTasks) appData.scheduledTasks = [];
        appData.scheduledTasks.push(task);
        saveData();
        ensureSchedulerRunning();
        addRecentAction(`添加定时任务: ${task.name}`);
        return task;
    }

    function updateScheduledTask(id, data) {
        const task = (appData.scheduledTasks || []).find(t => t.id === id);
        if (!task) return;
        Object.assign(task, data);
        if (data.schedule) task.schedule = { ...task.schedule, ...data.schedule };
        task.nextRun = calcNextRun(task);
        saveData();
        ensureSchedulerRunning();
    }

    function deleteScheduledTask(id) {
        if (!confirm('确定要删除该定时任务吗？')) return false;
        appData.scheduledTasks = (appData.scheduledTasks || []).filter(t => t.id !== id);
        saveData();
        addRecentAction('删除定时任务');
        renderScheduledTasks();
        // 如果没有任务了，停止调度器
        if ((appData.scheduledTasks || []).filter(t => t.enabled).length === 0) {
            stopScheduler();
        }
        return true;
    }

    function toggleScheduledTask(id) {
        const task = (appData.scheduledTasks || []).find(t => t.id === id);
        if (!task) return;
        task.enabled = !task.enabled;
        if (task.enabled) {
            task.nextRun = calcNextRun(task);
        }
        saveData();
        ensureSchedulerRunning();
        renderScheduledTasks();
    }

    function ensureSchedulerRunning() {
        const hasEnabled = (appData.scheduledTasks || []).some(t => t.enabled);
        if (hasEnabled && !isSchedulerRunning()) {
            startScheduler();
        }
    }

    // === 渲染 UI (在设置 tab 中) ===
    function renderScheduledTasks() {
        const container = document.getElementById('scheduledTasksContainer');
        if (!container) return;

        const tasks = appData.scheduledTasks || [];

        if (tasks.length === 0) {
            container.innerHTML = '<div class="empty-hint" style="padding:20px;">暂无定时任务，点击上方添加</div>';
            return;
        }

        // 按下次执行时间排序
        const sorted = [...tasks].sort((a, b) => {
            if (!a.nextRun) return 1;
            if (!b.nextRun) return -1;
            return a.nextRun.localeCompare(b.nextRun);
        });

        const now = new Date();

        container.innerHTML = sorted.map(t => {
            const actionInfo = ACTION_MAP[t.action] || { label: t.action || '未知' };
            const schedLabel = formatScheduleLabel(t.schedule);
            const nextLabel = t.nextRun ? formatTimeRemaining(new Date(t.nextRun), now) : '—';
            const lastLabel = t.lastRun ? new Date(t.lastRun).toLocaleString('zh-CN') : '从未执行';
            const statusClass = t.enabled ? 'task-status-on' : 'task-status-off';
            const statusLabel = t.enabled ? '开启' : '关闭';

            return `
            <div class="task-item" data-task-id="${t.id}">
                <div class="task-item-header">
                    <span class="task-name">${escHtml(t.name)}</span>
                    <span class="task-badge ${statusClass}" onclick="toggleScheduledTask('${t.id}')" title="点击切换状态">${statusLabel}</span>
                </div>
                <div class="task-item-body">
                    <div class="task-meta-row"><span class="task-meta-label">操作</span><span>${escHtml(actionInfo.label)}</span></div>
                    <div class="task-meta-row"><span class="task-meta-label">时间</span><span>${escHtml(schedLabel)}</span></div>
                    <div class="task-meta-row"><span class="task-meta-label">上次</span><span class="task-meta-muted">${lastLabel}</span></div>
                    <div class="task-meta-row"><span class="task-meta-label">下次</span><span class="task-next-run">${nextLabel}</span></div>
                </div>
                <div class="task-item-actions">
                    <button class="btn btn-sm" onclick="editScheduledTask('${t.id}')">✏️</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteScheduledTask('${t.id}')">🗑</button>
                </div>
            </div>`;
        }).join('');
    }

    function formatScheduleLabel(sched) {
        if (!sched) return '—';
        switch (sched.type) {
            case 'daily':
                return `每天 ${String(sched.hour || 0).padStart(2, '0')}:${String(sched.minute || 0).padStart(2, '0')}`;
            case 'weekly': {
                const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
                const day = weekDays[sched.dayOfWeek] || '周一';
                return `每${day} ${String(sched.hour || 0).padStart(2, '0')}:${String(sched.minute || 0).padStart(2, '0')}`;
            }
            case 'interval':
                return `每 ${sched.minutes || 60} 分钟`;
            default:
                return '—';
        }
    }

    function formatTimeRemaining(next, now) {
        const diff = next.getTime() - now.getTime();
        if (diff < 0) return '即将执行';
        if (diff < 60000) return '即将执行';
        const mins = Math.floor(diff / 60000);
        if (mins < 60) return `${mins} 分钟后`;
        const hours = Math.floor(mins / 60);
        const remainMins = mins % 60;
        if (hours < 24) return `${hours} 小时 ${remainMins} 分后`;
        return next.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    }

    // === 任务编辑模态框 ===
    function openAddScheduledTask() {
        populateTaskActionSelect();
        document.getElementById('taskModalTitle').textContent = '⏰ 新增定时任务';
        document.getElementById('editTaskId').value = '';
        document.getElementById('editTaskName').value = '';
        document.getElementById('editTaskAction').value = 'exportSamplesToCSV';
        document.getElementById('editTaskScheduleType').value = 'daily';
        onTaskScheduleTypeChange();
        document.getElementById('editTaskHour').value = '9';
        document.getElementById('editTaskMinute').value = '0';
        document.getElementById('editTaskHourWeekly').value = '9';
        document.getElementById('editTaskMinuteWeekly').value = '0';
        document.getElementById('editTaskDayOfWeek').value = '1';
        document.getElementById('editTaskInterval').value = '60';
        document.getElementById('taskModal').classList.add('active');
    }

    function editScheduledTask(id) {
        const task = (appData.scheduledTasks || []).find(t => t.id === id);
        if (!task) return;
        populateTaskActionSelect();
        document.getElementById('taskModalTitle').textContent = '✏️ 编辑定时任务';
        document.getElementById('editTaskId').value = task.id;
        document.getElementById('editTaskName').value = task.name || '';
        document.getElementById('editTaskAction').value = task.action || 'refreshAllUI';
        document.getElementById('editTaskScheduleType').value = task.schedule.type || 'daily';
        onTaskScheduleTypeChange();
        const h = task.schedule.hour !== undefined ? task.schedule.hour : '9';
        const m = task.schedule.minute !== undefined ? task.schedule.minute : '0';
        document.getElementById('editTaskHour').value = h;
        document.getElementById('editTaskMinute').value = m;
        document.getElementById('editTaskHourWeekly').value = h;
        document.getElementById('editTaskMinuteWeekly').value = m;
        document.getElementById('editTaskDayOfWeek').value = task.schedule.dayOfWeek !== undefined ? task.schedule.dayOfWeek : '1';
        document.getElementById('editTaskInterval').value = task.schedule.minutes || '60';
        document.getElementById('taskModal').classList.add('active');
    }

    function populateTaskActionSelect() {
        const select = document.getElementById('editTaskAction');
        if (!select) return;
        const current = select.value;
        select.innerHTML = getActionOptions().map(o =>
            `<option value="${o.value}" ${current === o.value ? 'selected' : ''}>${o.label}</option>`
        ).join('');
    }

    function onTaskScheduleTypeChange() {
        const type = document.getElementById('editTaskScheduleType').value;
        document.getElementById('taskDailyFields').style.display = type === 'daily' ? '' : 'none';
        document.getElementById('taskWeeklyFields').style.display = type === 'weekly' ? '' : 'none';
        document.getElementById('taskIntervalFields').style.display = type === 'interval' ? '' : 'none';
    }

    function saveScheduledTask() {
        const id = document.getElementById('editTaskId').value;
        const scheduleType = document.getElementById('editTaskScheduleType').value;
        const isWeekly = scheduleType === 'weekly';

        const data = {
            name: document.getElementById('editTaskName').value.trim(),
            action: document.getElementById('editTaskAction').value,
            scheduleType: scheduleType,
            hour: isWeekly
                ? parseInt(document.getElementById('editTaskHourWeekly').value) || 9
                : parseInt(document.getElementById('editTaskHour').value) || 9,
            minute: isWeekly
                ? parseInt(document.getElementById('editTaskMinuteWeekly').value) || 0
                : parseInt(document.getElementById('editTaskMinute').value) || 0,
            dayOfWeek: parseInt(document.getElementById('editTaskDayOfWeek').value) || 1,
            minutes: parseInt(document.getElementById('editTaskInterval').value) || 60
        };

        if (!data.name) { showToast('请填写任务名称', 'error'); return; }

        if (id) {
            updateScheduledTask(id, {
                name: data.name,
                action: data.action,
                schedule: {
                    type: data.scheduleType,
                    hour: data.hour,
                    minute: data.minute,
                    minutes: data.minutes,
                    dayOfWeek: data.dayOfWeek
                }
            });
            addRecentAction(`更新定时任务: ${data.name}`);
            showToast('定时任务已更新', 'success');
        } else {
            addScheduledTask(data);
            showToast('定时任务已添加', 'success');
        }
        closeTaskModal();
        renderScheduledTasks();
    }

    function closeTaskModal() {
        document.getElementById('taskModal').classList.remove('active');
    }

    // === 初始化 ===
    function init() {
        // 检查并启动调度器
        ensureSchedulerRunning();
        // 定时更新状态显示
        setInterval(updateSchedulerStatus, 5000);
        updateSchedulerStatus();
    }

    function updateSchedulerStatus() {
        const el = document.getElementById('schedulerStatusText');
        if (!el) return;
        const tasks = appData.scheduledTasks || [];
        const enabled = tasks.filter(t => t.enabled).length;
        const total = tasks.length;
        if (isSchedulerRunning() && enabled > 0) {
            el.innerHTML = '<span class="status-dot running"></span> 运行中 (' + enabled + '/' + total + ' 个任务启用)';
        } else if (total > 0) {
            el.innerHTML = '<span class="status-dot stopped"></span> 已暂停 (所有任务已关闭)';
        } else {
            el.innerHTML = '<span class="status-dot stopped"></span> 待机 (暂无任务)';
        }
    }

    // DOMContentLoaded 时初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // === 暴露全局（供 inline onclick 和 app.js 调用）===
    window.renderScheduledTasks = renderScheduledTasks;
    window.openAddScheduledTask = openAddScheduledTask;
    window.editScheduledTask = editScheduledTask;
    window.saveScheduledTask = saveScheduledTask;
    window.closeTaskModal = closeTaskModal;
    window.deleteScheduledTask = deleteScheduledTask;
    window.toggleScheduledTask = toggleScheduledTask;
    window.onTaskScheduleTypeChange = onTaskScheduleTypeChange;
    window.getActionOptions = getActionOptions;
    window.runDailyWorkflow = runDailyWorkflow;
    window.runAutoAssign = runAutoAssign;
    window.runCrossCollect = runCrossCollect;

})();
