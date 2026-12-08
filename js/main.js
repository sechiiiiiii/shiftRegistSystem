// エントリポイント: 起動処理

// 起動時: クッキー読み込み
(function() {
  var saved = loadCookie();
  if (saved && saved.length) {
    nextId = saved.reduce(function(mx, s) { return Math.max(mx, (s.id||0)+1); }, 10);
    shifts = ensureDayOff(removeLegacyAke(saved.map(normalizeShift)), nextId);
    if (shifts.some(function(s) { return s.id === nextId; })) nextId++;  // 休みを追加した場合
  } else {
    document.getElementById('tips-overlay').classList.add('open');
  }
})();

// 現在日時は冪等でないため、起動処理（最外側）で取得してドメインへ注入する
initCalendarMonth(new Date());
cursor=1; renderMonth(); updateNavBtns(); renderShiftBtns(); updateClearBtn();
