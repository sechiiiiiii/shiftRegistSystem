// アプリケーション層: カレンダー登録ユースケース

var pendingRegisterKeys = null;

// S-02 登録ボタン → メインエントリ
function doRegister() {
  var keys = Object.keys(entries).sort();
  if (!keys.length) return;

  // API未設定ならモック動作
  if (!CLIENT_ID || !gapiInited || !gisInited) {
    doMockRegister(keys);
    return;
  }

  authorize(function() {
    showStatus('カレンダーを確認中...');
    fetchForeignEvents(keys, function(foreignEvents) {
      showStatus(null);
      if (foreignEvents.length > 0) {
        showWarningScreen(keys, foreignEvents);
      } else {
        registerEvents(false, keys);
      }
    });
  });
}

// 範囲内で「シフト名以外」の予定を返す
function fetchForeignEvents(keys, callback) {
  var shiftNames = shifts.map(function(s) { return s.name; });
  var timeMin = toISO(keys[0], '00:00');
  var timeMax = toISO(keys[keys.length-1], '23:59');
  gapi.client.calendar.events.list({
    calendarId: CALENDAR_ID,
    timeMin: timeMin,
    timeMax: timeMax,
    singleEvents: true,
    maxResults: 100,
  }).then(function(res) {
    var foreign = (res.result.items || []).filter(function(e) {
      return !isShiftEvent(e, shiftNames);
    });
    callback(foreign);
  }).catch(function(err) {
    showStatus(null);
    alert('予定の取得に失敗しました: ' + ((err.result||{}).error||{}).message || err);
  });
}

// 実際のカレンダー書き込み（forced=trueは外部予定も含めて削除）
function registerEvents(forced, keys) {
  var regKeys = keys || pendingRegisterKeys || Object.keys(entries).sort();
  if (!regKeys.length) return;

  var shiftNames = shifts.map(function(s) { return s.name; });
  var timeMin = toISO(regKeys[0], '00:00');
  var timeMax = toISO(regKeys[regKeys.length-1], '23:59');

  showStatus('既存の予定を削除中...');

  // ステップ1: 範囲内の削除対象を取得
  gapi.client.calendar.events.list({
    calendarId: CALENDAR_ID,
    timeMin: timeMin,
    timeMax: timeMax,
    singleEvents: true,
    maxResults: 500,
  }).then(function(res) {
    var items = res.result.items || [];
    // シフト名に一致するものは常に削除。forced=trueなら外部予定も削除
    var toDelete = items.filter(function(e) {
      return forced || isShiftEvent(e, shiftNames);
    });
    return Promise.all(toDelete.map(function(e) {
      return gapi.client.calendar.events.delete({ calendarId: CALENDAR_ID, eventId: e.id });
    }));
  }).then(function() {
    showStatus('シフトを登録中...');
    // ステップ2: 新規挿入
    return Promise.all(regKeys.map(function(k) {
      var sn = entries[k];
      var shift = shifts.find(function(s) { return s.name === sn; }) || {};
      var resource;
      if (shift.start) {
        var startDt = new Date(k + 'T' + shift.start + ':00+09:00');
        var endDt   = new Date(k + 'T' + shift.end   + ':00+09:00');
        if (endDt <= startDt) endDt.setDate(endDt.getDate() + 1); // 日跨ぎ
        resource = {
          summary: sn,
          start: { dateTime: startDt.toISOString(), timeZone: 'Asia/Tokyo' },
          end:   { dateTime: endDt.toISOString(),   timeZone: 'Asia/Tokyo' },
        };
      } else {
        var nextDay = new Date(k); nextDay.setDate(nextDay.getDate() + 1);
        resource = {
          summary: sn,
          start: { date: k },
          end:   { date: nextDay.toISOString().slice(0,10) },
        };
      }
      return gapi.client.calendar.events.insert({ calendarId: CALENDAR_ID, resource: resource });
    }));
  }).then(function() {
    showStatus(null);
    entries = {}; pendingRegisterKeys = null; cursor = 1;
    renderMonth(); updateClearBtn(); updateConfirmBtn(); goTo('s02');
    showToast('登録しました');
  }).catch(function(err) {
    showStatus(null);
    alert('登録に失敗しました: ' + ((err.result||{}).error||{}).message || err);
  });
}

// API未設定時のモック動作
function doMockRegister(keys) {
  entries = {}; cursor = 1;
  renderMonth(); updateClearBtn(); updateConfirmBtn();
  showToast('登録しました（モック）');
}

function doSignIn(){ isAuthed=true; doRegister(); }
