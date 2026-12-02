// エントリポイント: 起動処理

// 起動時: クッキー読み込み
(function() {
  var saved = loadCookie();
  if (saved && saved.length) {
    shifts = saved;
    nextId = saved.reduce(function(mx, s) { return Math.max(mx, (s.id||0)+1); }, 10);
  } else {
    document.getElementById('tips-overlay').classList.add('open');
  }
})();

cursor=1; renderMonth(); updateNavBtns(); renderShiftBtns(); updateClearBtn();
