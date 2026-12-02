// UI: シフト種別の追加・編集モーダル（ドラムピッカー含む）

var editingShiftId = null;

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
  document.getElementById('new-color').value = '#aed6f1';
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
  document.getElementById('new-color').value = s.color || '#aed6f1';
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
  var color = document.getElementById('new-color').value;
  if (editingShiftId !== null) {
    var s = shifts.find(function(x) { return x.id === editingShiftId; });
    if (s) { s.name = name; s.start = startVal; s.end = endVal; s.color = color; }
  } else {
    shifts.push({ id: nextId++, name: name, start: startVal, end: endVal, color: color });
  }
  closeModal(); saveCookie(); renderShiftBtns(); renderMonth();
}

function deleteShift() {
  if (editingShiftId === null) return;
  shifts = shifts.filter(function(x) { return x.id !== editingShiftId; });
  closeModal(); saveCookie(); renderShiftBtns(); renderMonth();
}
