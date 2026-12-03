// UI: シフト種別の追加・編集モーダル（ドラムピッカー含む）

var editingShiftId = null;
var editingColorId = '7';     // 編集中の色番号
var editingFollowIds = [];    // 編集中の「続けて入れる日」

// ドラムピッカー定数
var ITEM_H = 22;
var HOURS = [];
for (var _h = 0; _h < 24; _h++) HOURS.push(pad(_h));
var MINS = ['00','05','10','15','20','25','30','35','40','45','50','55'];

// --- ドラムピッカー ---
function buildPickerCol(colId, values, initVal) {
  var col = document.getElementById(colId);
  var html = '<div class="picker-pad"></div>';
  values.forEach(function(v) {
    html += '<div class="picker-item" data-val="' + v + '">' + v + '</div>';
  });
  html += '<div class="picker-pad"></div>';
  col.innerHTML = html;
  var idx = Math.max(0, values.indexOf(initVal));
  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      col.scrollTop = idx * ITEM_H;
    });
  });
}

function getColValue(colId, values) {
  var col = document.getElementById(colId);
  var idx = Math.max(0, Math.min(Math.round(col.scrollTop / ITEM_H), values.length - 1));
  return values[idx];
}

function nearestMin(minStr) {
  var m = parseInt(minStr) || 0;
  var r = Math.round(m / 5) * 5;
  if (r >= 60) r = 55;
  return pad(r);
}

function setupTimePickers(start, end) {
  var sh = start ? start.split(':')[0] : '09';
  var sm = start ? nearestMin(start.split(':')[1]) : '00';
  var eh = end ? end.split(':')[0] : '17';
  var em = end ? nearestMin(end.split(':')[1]) : '00';
  buildPickerCol('sh-col', HOURS, sh);
  buildPickerCol('sm-col', MINS, sm);
  buildPickerCol('eh-col', HOURS, eh);
  buildPickerCol('em-col', MINS, em);
}

function toggleTimePickers() {
  var checked = document.getElementById('has-time').checked;
  var wrap = document.getElementById('time-pickers-wrap');
  wrap.style.display = checked ? 'flex' : 'none';
  if (checked) setupTimePickers('09:00', '17:00');
}

// --- モーダル ---
function openAddModal() {
  editingShiftId = null;
  document.getElementById('modal-title').textContent = 'シフト種別を追加';
  document.getElementById('new-name').value = '';
  selectColor('7'); setFollowIds([]);
  document.getElementById('modal-save-btn').textContent = '追加';
  document.getElementById('modal-delete-btn').style.display = 'none';
  document.getElementById('modal-err').textContent = '';
  document.getElementById('has-time').checked = true;
  document.getElementById('time-pickers-wrap').style.display = 'flex';
  document.getElementById('modal-overlay').classList.add('open');
  setupTimePickers('09:00', '17:00');
  setTimeout(function() { document.getElementById('new-name').focus(); }, 100);
}

function openEditModal(id) {
  var s = shifts.find(function(x) { return x.id === id; });
  if (!s) return;
  editingShiftId = id;
  document.getElementById('modal-title').textContent = 'シフト種別を編集';
  document.getElementById('new-name').value = s.name;
  selectColor(s.colorId); setFollowIds(s.followIds);
  document.getElementById('modal-save-btn').textContent = '保存';
  document.getElementById('modal-delete-btn').style.display = '';
  document.getElementById('modal-err').textContent = '';
  var hasTime = !!s.start;
  document.getElementById('has-time').checked = hasTime;
  document.getElementById('time-pickers-wrap').style.display = hasTime ? 'flex' : 'none';
  document.getElementById('modal-overlay').classList.add('open');
  if (hasTime) setupTimePickers(s.start, s.end);
}

function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); }

function saveShift() {
  var name = document.getElementById('new-name').value.trim();
  if (!name) { document.getElementById('modal-err').textContent = '名前を入力してください'; return; }
  var hasTime = document.getElementById('has-time').checked;
  var startVal = hasTime ? (getColValue('sh-col', HOURS) + ':' + getColValue('sm-col', MINS)) : null;
  var endVal   = hasTime ? (getColValue('eh-col', HOURS) + ':' + getColValue('em-col', MINS)) : null;
  var fields = { name: name, start: startVal, end: endVal, colorId: editingColorId, followIds: editingFollowIds.slice() };
  if (editingShiftId !== null) {
    var s = shifts.find(function(x) { return x.id === editingShiftId; });
    if (s) Object.assign(s, fields);
  } else {
    shifts.push(Object.assign({ id: nextId++ }, fields));
  }
  closeModal(); saveCookie(); renderShiftBtns(); renderMonth();
}

function deleteShift() {
  if (editingShiftId === null) return;
  var deletedId = editingShiftId;
  shifts = shifts.filter(function(x) { return x.id !== deletedId; });
  // 他の種別の「続けて入れる日」から消した種別を外す
  shifts.forEach(function(x) { x.followIds = x.followIds.filter(function(id) { return id !== deletedId; }); });
  closeModal(); saveCookie(); renderShiftBtns(); renderMonth();
}

// --- 色選択 ---

/**
 * 色を選択状態にし、見本を描き直す
 * @param {string} colorId - Google の色番号
 */
function selectColor(colorId) {
  editingColorId = googleColor(colorId).id;
  var html = '';
  GOOGLE_EVENT_COLORS.forEach(function(c) {
    var sel = c.id === editingColorId ? ' selected' : '';
    html += '<button type="button" class="' + sel + '" style="background:' + c.hex + '" title="' + c.name + '" onclick="selectColor(\'' + c.id + '\')"></button>';
  });
  document.getElementById('color-swatches').innerHTML = html;
  document.getElementById('color-name').textContent = googleColor(editingColorId).name;
}

// --- 続けて入れる日 ---

/**
 * 編集中の「続けて入れる日」を設定して描き直す
 * @param {number[]} ids - シフト種別 id の並び
 */
function setFollowIds(ids) {
  editingFollowIds = ids.filter(function(id) { return shifts.some(function(x) { return x.id === id; }); });
  renderFollowList();
}

/** 「続けて入れる日」の一覧と追加用セレクトを描画する */
function renderFollowList() {
  var html = '';
  editingFollowIds.forEach(function(id, i) {
    var s = shifts.find(function(x) { return x.id === id; });
    html += '<li><span class="follow-day">' + (i + 2) + '日目</span>'
      + '<span class="follow-name" style="' + shiftStyle(s.name) + '">' + escapeHtml(s.name) + '</span>'
      + '<button type="button" onclick="removeFollow(' + i + ')">削除</button></li>';
  });
  document.getElementById('follow-list').innerHTML = html;
  var options = '<option value="">＋ ' + (editingFollowIds.length + 2) + '日目を追加</option>';
  shifts.forEach(function(s) { options += '<option value="' + s.id + '">' + escapeHtml(s.name) + '</option>'; });
  document.getElementById('follow-add').innerHTML = options;
}

/** セレクトで選んだ種別を末尾に追加する */
function addFollow(select) {
  if (!select.value) return;
  editingFollowIds.push(Number(select.value));
  renderFollowList();
}

/** i 番目（2日目が0）を外す */
function removeFollow(i) {
  editingFollowIds.splice(i, 1);
  renderFollowList();
}
