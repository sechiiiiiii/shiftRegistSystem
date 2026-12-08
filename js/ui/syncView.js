// UI: S-03 外部予定の警告画面

// 警告画面（S-03）を表示
function showWarningScreen(keys, foreignEvents) {
  pendingRegisterKeys = keys;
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
    var entry = entries[k], bg = shiftStyle(entryShift(entry));
    // 日またぎの2日目は前日の予定に含まれるので注記しない。時刻なしのシフトだけ「登録しない」
    var note = (entry.isEnd || keysToInsert([k]).length) ? '' : '（登録しない）';
    html += '<tr><td>'+(d.getMonth()+1)+'/'+(d.getDate())+'（'+dow+'）</td><td style="'+bg+'">'+escapeHtml(entryLabel(entry))+note+'</td></tr>';
  });
  document.getElementById('confirm-table').innerHTML = html;
  goTo('s03');
}
