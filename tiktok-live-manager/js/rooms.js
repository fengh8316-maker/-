// ====== Rooms ======
var editingRoomId = null;

function renderRooms() {
  var rooms = loadRooms();
  var search = (document.getElementById('roomSearch').value || '').toLowerCase();
  var region = document.getElementById('roomRegionFilter').value;
  var status = document.getElementById('roomStatusFilter').value;

  var filtered = rooms.filter(function(r) {
    if (search && r.name.toLowerCase().indexOf(search) === -1 && (r.tiktokAccount || '').toLowerCase().indexOf(search) === -1) return false;
    if (region && r.region !== region) return false;
    if (status && r.status !== status) return false;
    return true;
  });

  var stats = { total: rooms.length, live: 0, offline: 0, scheduled: 0 };
  rooms.forEach(function(r) { stats[r.status]++; });

  document.getElementById('roomStats').innerHTML =
    '<div class="stat-card"><div class="num">' + stats.total + '</div><div class="label">直播间总数</div></div>' +
    '<div class="stat-card"><div class="num live">' + stats.live + '</div><div class="label">直播中</div></div>' +
    '<div class="stat-card"><div class="num warning">' + stats.scheduled + '</div><div class="label">已排期</div></div>' +
    '<div class="stat-card"><div class="num" style="color:var(--text-muted)">' + stats.offline + '</div><div class="label">离线</div></div>';

  if (filtered.length === 0) {
    document.getElementById('roomGrid').innerHTML = '<div class="empty-state"><div class="icon">📺</div><p>暂无直播间' + (rooms.length > 0 ? '，尝试调整筛选条件' : '，点击上方按钮添加') + '</p></div>';
    return;
  }
  document.getElementById('roomGrid').innerHTML = filtered.map(function(r) { return renderRoomCard(r); }).join('');
}

function getStatusLabel(status) {
  return { live: '直播中', offline: '离线', scheduled: '已排期' }[status] || status;
}

function getRegionEmoji(region) {
  return { US: '🇺🇸', UK: '🇬🇧', MY: '🇲🇾', MX: '🇲🇽', TH: '🇹🇭', ID: '🇮🇩', VN: '🇻🇳' }[region] || '🌐';
}

function renderRoomCard(r) {
  var statusClass = 'status-live';
  var tagClass = 'tag-live';
  if (r.status === 'offline') { statusClass = 'status-offline'; tagClass = 'tag-offline'; }
  else if (r.status === 'scheduled') { statusClass = 'status-scheduled'; tagClass = 'tag-scheduled'; }
  return '<div class="live-card">' +
    '<div class="live-card__header">' +
      '<span class="live-card__name">' + safeStr(r.name) + '</span>' +
      '<span class="live-card__status ' + statusClass + '"><span class="status-dot"></span>' + getStatusLabel(r.status) + '</span>' +
    '</div>' +
    '<div class="live-card__account">' + getRegionEmoji(r.region) + ' <span class="region-badge">' + r.region + '</span> ' + safeStr(r.tiktokAccount || '') + '</div>' +
    '<div class="live-card__meta">' +
      (r.streamServerUrl ? '<span>📡 ' + safeStr(r.streamServerUrl) + '</span>' : '') +
      '<span>🆔 ' + safeStr(r.streamKey ? r.streamKey.slice(0, 8) + '...' : '未设置') + '</span>' +
    '</div>' +
    '<div class="live-card__meta" style="font-size:11px;">' + safeStr(r.notes || '') + '</div>' +
    '<div class="live-card__actions">' +
      '<button class="btn btn-sm btn-ghost" onclick="openRoomModal(\'' + r.id + '\')">✏️ 编辑</button>' +
      '<button class="btn btn-sm btn-ghost" onclick="toggleRoomStatus(\'' + r.id + '\')">' + (r.status === 'live' ? '⏹️ 结束' : '▶️ 开播') + '</button>' +
      '<button class="btn btn-sm btn-danger" onclick="confirmAction(\'确定删除直播间「' + safeStr(r.name) + '」吗？\',function(){deleteRoom(\'' + r.id + '\');})">🗑️</button>' +
    '</div>' +
  '</div>';
}

function initRoomFilters() {
  var regions = ['US','UK','MY','MX','TH','ID','VN'];
  var regionSel = document.getElementById('roomRegionFilter');
  regionSel.innerHTML = '<option value="">全部地区</option>' + regions.map(function(r) { return '<option value="' + r + '">' + getRegionEmoji(r) + ' ' + r + '</option>'; }).join('');

  var statusSel = document.getElementById('roomStatusFilter');
  statusSel.innerHTML = '<option value="">全部状态</option><option value="live">直播中</option><option value="offline">离线</option><option value="scheduled">已排期</option>';

  var schedRoom = document.getElementById('schedRoomFilter');
  if (schedRoom) {
    var rooms = loadRooms();
    schedRoom.innerHTML = '<option value="">全部直播间</option>' + rooms.map(function(r) { return '<option value="' + r.id + '">' + safeStr(r.name) + '</option>'; }).join('');
  }
}

function openRoomModal(id) {
  editingRoomId = id || null;
  document.getElementById('roomModalTitle').textContent = id ? '编辑直播间' : '添加直播间';
  if (id) {
    var r = getRoomById(id);
    if (!r) return;
    document.getElementById('roomEditId').value = r.id;
    document.getElementById('roomName').value = r.name;
    document.getElementById('roomAccount').value = r.tiktokAccount || '';
    document.getElementById('roomRegion').value = r.region || 'US';
    document.getElementById('roomStatus').value = r.status || 'offline';
    document.getElementById('roomStreamUrl').value = r.streamServerUrl || '';
    document.getElementById('roomStreamKey').value = r.streamKey || '';
    document.getElementById('roomNotes').value = r.notes || '';
  } else {
    ['roomEditId','roomName','roomAccount','roomStreamUrl','roomStreamKey','roomNotes'].forEach(function(f) { document.getElementById(f).value = ''; });
    document.getElementById('roomRegion').value = 'US';
    document.getElementById('roomStatus').value = 'offline';
  }
  openModal('roomModal');
}

function saveRoom() {
  var id = document.getElementById('roomEditId').value;
  var data = {
    name: document.getElementById('roomName').value.trim(),
    tiktokAccount: document.getElementById('roomAccount').value.trim(),
    region: document.getElementById('roomRegion').value,
    status: document.getElementById('roomStatus').value,
    streamServerUrl: document.getElementById('roomStreamUrl').value.trim(),
    streamKey: document.getElementById('roomStreamKey').value.trim(),
    notes: document.getElementById('roomNotes').value.trim(),
  };
  if (!data.name) { toast('请输入直播间名称', 'error'); return; }

  var rooms = loadRooms();
  if (id) {
    var idx = -1;
    for (var i = 0; i < rooms.length; i++) { if (rooms[i].id === id) { idx = i; break; } }
    if (idx >= 0) {
      data.id = id;
      data.createdAt = rooms[idx].createdAt;
      data.updatedAt = Date.now();
      rooms[idx] = data;
      logActivity('room_updated', '更新了直播间 "' + data.name + '"');
    }
  } else {
    data.id = genId('room');
    data.createdAt = Date.now();
    data.updatedAt = Date.now();
    rooms.push(data);
    logActivity('room_created', '创建了直播间 "' + data.name + '"');
  }
  saveRooms(rooms);
  closeModal('roomModal');
  renderRooms();
  initRoomFilters();
  refreshRoomSelects();
  toast(id ? '直播间已更新' : '直播间已创建');
}

function deleteRoom(id) {
  var rooms = loadRooms();
  var room = getRoomById(id);
  rooms = rooms.filter(function(r) { return r.id !== id; });
  saveRooms(rooms);
  // cascade
  var schedules = loadSchedules().filter(function(s) { return s.roomId !== id; });
  saveSchedules(schedules);
  var rp = loadRoomProducts().filter(function(r) { return r.roomId !== id; });
  saveRoomProducts(rp);
  var pl = loadPlaylists().filter(function(p) { return p.roomId !== id; });
  savePlaylists(pl);
  logActivity('room_deleted', '删除了直播间 "' + (room ? room.name : '') + '"');
  renderRooms();
  initRoomFilters();
  refreshRoomSelects();
  toast('直播间已删除');
}

function toggleRoomStatus(id) {
  var rooms = loadRooms();
  for (var i = 0; i < rooms.length; i++) {
    if (rooms[i].id === id) {
      rooms[i].status = rooms[i].status === 'live' ? 'offline' : 'live';
      rooms[i].updatedAt = Date.now();
      logActivity('room_status', '"' + rooms[i].name + '" 状态变更为' + (rooms[i].status === 'live' ? '直播中' : '离线'));
      break;
    }
  }
  saveRooms(rooms);
  renderRooms();
  refreshRoomSelects();
}

// ====== Schedules ======
var editingSchedId = null;

function renderSchedules() {
  var schedules = loadSchedules();
  var rooms = loadRooms();
  var roomFilter = document.getElementById('schedRoomFilter').value;
  var statusFilter = document.getElementById('schedStatusFilter').value;

  var filtered = schedules.filter(function(s) {
    if (roomFilter && s.roomId !== roomFilter) return false;
    if (statusFilter && s.status !== statusFilter) return false;
    return true;
  });

  var roomMap = {};
  rooms.forEach(function(r) { roomMap[r.id] = r; });

  filtered.sort(function(a,b) { return (a.date + a.startTime) > (b.date + b.startTime) ? -1 : 1; });

  if (filtered.length === 0) {
    document.getElementById('scheduleList').innerHTML = '<div class="empty-state"><div class="icon">🗓️</div><p>暂无排期</p></div>';
    return;
  }

  var statusLabels = { upcoming: '待直播', live: '直播中', completed: '已完成', cancelled: '已取消' };
  var statusClasses = { upcoming: 'tag-scheduled', live: 'tag-live', completed: 'tag-active', cancelled: 'tag-offline' };

  document.getElementById('scheduleList').innerHTML = '<div class="schedule-list">' + filtered.map(function(s) {
    var room = roomMap[s.roomId];
    var roomName = room ? safeStr(room.name) : '<span class="text-muted">已删除</span>';
    return '<div class="schedule-item">' +
      '<span class="s-date">' + s.date + '<br><small>' + s.startTime + '</small></span>' +
      '<span class="s-title">' + safeStr(s.title) + '</span>' +
      '<span class="s-room">' + roomName + '</span>' +
      '<span class="s-duration">' + s.duration + 'min</span>' +
      '<span class="tag ' + (statusClasses[s.status] || 'tag-offline') + '">' + (statusLabels[s.status] || s.status) + '</span>' +
      '<span class="s-actions">' +
        '<button class="btn btn-sm btn-ghost" onclick="openScheduleModal(\'' + s.id + '\')">✏️</button>' +
        '<button class="btn btn-sm btn-danger" onclick="confirmAction(\'确定删除此排期吗？\',function(){deleteSchedule(\'' + s.id + '\');})">🗑️</button>' +
      '</span>' +
    '</div>';
  }).join('') + '</div>';
}

function openScheduleModal(id) {
  editingSchedId = id || null;
  document.getElementById('schedModalTitle').textContent = id ? '编辑排期' : '添加排期';

  // populate room select
  var sel = document.getElementById('schedRoom');
  var rooms = loadRooms();
  sel.innerHTML = rooms.map(function(r) { return '<option value="' + r.id + '">' + safeStr(r.name) + '</option>'; }).join('');

  if (id) {
    var s = getScheduleById(id);
    if (!s) return;
    document.getElementById('schedEditId').value = s.id;
    sel.value = s.roomId;
    document.getElementById('schedTitle').value = s.title || '';
    document.getElementById('schedDate').value = s.date || '';
    document.getElementById('schedTime').value = s.startTime || '';
    document.getElementById('schedDuration').value = s.duration || 120;
    document.getElementById('schedStatus').value = s.status || 'upcoming';
  } else {
    document.getElementById('schedEditId').value = '';
    document.getElementById('schedTitle').value = '';
    document.getElementById('schedDate').value = getTodayStr();
    document.getElementById('schedTime').value = '20:00';
    document.getElementById('schedDuration').value = 120;
    document.getElementById('schedStatus').value = 'upcoming';
  }
  openModal('schedModal');
}

function saveSchedule() {
  var id = document.getElementById('schedEditId').value;
  var data = {
    roomId: document.getElementById('schedRoom').value,
    title: document.getElementById('schedTitle').value.trim(),
    date: document.getElementById('schedDate').value,
    startTime: document.getElementById('schedTime').value,
    duration: parseInt(document.getElementById('schedDuration').value) || 120,
    status: document.getElementById('schedStatus').value,
  };
  if (!data.title) { toast('请输入排期标题', 'error'); return; }
  if (!data.roomId) { toast('请选择直播间', 'error'); return; }

  var list = loadSchedules();
  if (id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { data.id = id; list[i] = data; break; } }
    logActivity('schedule_updated', '更新了排期 "' + data.title + '"');
  } else {
    data.id = genId('sched');
    list.push(data);
    logActivity('schedule_created', '创建了排期 "' + data.title + '"');
  }
  saveSchedules(list);
  closeModal('schedModal');
  renderSchedules();
  initScheduleFilter();
  toast(id ? '排期已更新' : '排期已创建');
}

function deleteSchedule(id) {
  var list = loadSchedules().filter(function(s) { return s.id !== id; });
  saveSchedules(list);
  renderSchedules();
  initScheduleFilter();
  toast('排期已删除');
}

function initScheduleFilter() {
  var sel = document.getElementById('schedStatusFilter');
  if (sel) {
    sel.innerHTML = '<option value="">全部状态</option><option value="upcoming">待直播</option><option value="live">直播中</option><option value="completed">已完成</option><option value="cancelled">已取消</option>';
  }
}

function refreshRoomSelects() {
  var rooms = loadRooms();
  var selects = ['schedRoomFilter', 'schedRoom', 'rpRoomSelect', 'lcRoomSelect'];
  selects.forEach(function(sid) {
    var el = document.getElementById(sid);
    if (!el) return;
    var currentVal = el.value;
    var isScheduleFilter = (sid === 'schedRoomFilter');
    var isLc = (sid === 'lcRoomSelect');
    if (isLc) el.innerHTML = '<option value="">请选择直播间</option>';
    else if (isScheduleFilter) el.innerHTML = '<option value="">全部直播间</option>';
    else el.innerHTML = '';
    rooms.forEach(function(r) {
      var opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name + ' (' + r.region + ')';
      el.appendChild(opt);
    });
    if (currentVal) el.value = currentVal;
  });
}
