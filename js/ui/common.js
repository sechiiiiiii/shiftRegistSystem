// UI共通: 画面遷移・ステータス表示・トースト・Tips

function goTo(id){ document.querySelectorAll('.screen').forEach(function(el){ el.classList.remove('active'); }); document.getElementById(id).classList.add('active'); }

function closeTips() { document.getElementById('tips-overlay').classList.remove('open'); }

function showStatus(msg) {
  var ov = document.getElementById('status-overlay');
  if (msg) { document.getElementById('status-msg').textContent = msg; ov.style.display = 'flex'; }
  else { ov.style.display = 'none'; }
}

function showToast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg || '完了しました';
  t.style.display = 'block';
  setTimeout(function() { t.style.display = 'none'; }, 1500);
}
