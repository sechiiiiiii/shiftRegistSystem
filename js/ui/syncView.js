// UI: S-03 外部予定の警告画面

// 警告画面（S-03）を表示
function showWarningScreen(keys, foreignEvents) {
  pendingRegisterKeys = keys;
  var cm = colorMap();
  var range = keys[0] + ' 〜 ' + keys[keys.length-1];
  document.getElementById('confirm-range').textContent = '登録範囲: ' + range;

  // 外部予定リスト
  var fl = foreignEvents.map(function(e) {
    var d = new Date(e.start.dateTime || e.start.date);
    return '<li>' + (d.getMonth()+1) + '/' + d.getDate() + ' ' + escapeHtml(e.summary || '（タイトルなし）') + '</li>';
  }).join('');
  document.getElementById('foreign-list').innerHTML = fl;

  // エントリプレビュー
  var html = '';
  keys.forEach(function(k) {
    var d = new Date(k), dow = ['日','月','火','水','木','金','土'][d.getDay()];
    var sn = entries[k], bg = cm[sn] ? 'background:'+cm[sn]+';' : '';
    html += '<tr><td>'+(d.getMonth()+1)+'/'+(d.getDate())+'（'+dow+'）</td><td style="'+bg+'">'+sn+'</td></tr>';
  });
  document.getElementById('confirm-table').innerHTML = html;
  goTo('s03');
}

// カレンダーの予定名をHTMLに埋め込む前にエスケープ
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function(c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
