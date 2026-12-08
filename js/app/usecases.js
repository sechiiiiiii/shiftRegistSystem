// アプリケーション層: カレンダー登録ユースケース

var pendingRegisterKeys = null;
var LEGACY_SHIFT_NAMES = ['明け'];  // 廃止したシフト種別の予定名

// S-02 登録ボタン → メインエントリ
function doRegister() {
  var keys = Object.keys(entries).sort();
  if (!keys.length) return;

  // CLIENT_ID 未設定ならモック動作
  if (!CLIENT_ID) {
    doMockRegister(keys);
    return;
  }
  // Google の読み込み失敗・未完了（以前は黙ってモックになっていた）
  if (gapiInitError) {
    alert('Google Calendar API の初期化に失敗しました。\n' + apiErrorMessage(gapiInitError));
    return;
  }
  if (!gapiInited || !gisInited) {
    alert('Google との接続を準備中です。数秒待ってからもう一度押してください。');
    return;
  }

  authorize(function() {
    showStatus('「' + SHIFT_CALENDAR_NAME + '」カレンダーを確認中...');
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

/**
 * 入力した日付に開始する予定だけを取得する
 * 月をまたいで入力すると最初〜最後の日付の間に未入力の日ができるため、
 * その日の既存予定を消さないよう入力日だけに絞り込む
 * @param {string[]} keys - 入力した日付（'YYYY-MM-DD'、昇順）
 * @returns {Promise<Object[]>} 対象日の予定
 */
function listEventsOnDates(keys) {
  return listEventsStartingIn(keys[0], keys[keys.length-1]).then(function(items) {
    return items.filter(function(e) { return keys.indexOf(eventStartDateKey(e)) !== -1; });
  });
}

/**
 * このアプリが登録した予定とみなす名前の一覧
 * 廃止した「明け」（以前は終日予定で登録していた）も含め、登録し直すときに古い予定が消えるようにする
 * 冪等性: あり（shifts が同じなら同じ結果）
 * @returns {string[]}
 */
function shiftEventNames() {
  return shifts.map(function(s) { return s.name; }).concat(LEGACY_SHIFT_NAMES);
}

// 入力日の「シフト名以外」の予定を返す
function fetchForeignEvents(keys, callback) {
  var shiftNames = shiftEventNames();
  ensureShiftCalendar().then(function() {
    return listEventsOnDates(keys);
  }).then(function(items) {
    var foreign = items.filter(function(e) {
      return !isShiftEvent(e, shiftNames);
    });
    callback(foreign);
  }).catch(function(err) {
    showStatus(null);
    alert('カレンダーの確認に失敗しました: ' + apiErrorMessage(err));
  });
}

// シフト1日分 → Calendar API のイベントリソース
function buildEventResource(dateKey, entry) {
  var shift = entryShift(entry);
  var resource = buildEventTime(dateKey, shift);
  // 日またぎシフトも予定名は種別名のみ（(始)(終) は画面表示用）
  resource.summary = shift.name;
  // シフト種別に設定した Google の色で登録する
  if (shift.colorId) resource.colorId = shift.colorId;
  return resource;
}

/**
 * シフト種別の時間設定 → 予定の start / end（日跨ぎは翌日終了）
 * 時刻なしのシフトは登録対象外なので、ここには来ない前提
 * 冪等性: あり
 * @param {string} dateKey - 'YYYY-MM-DD'
 * @param {Object} shift - 時刻ありのシフト種別
 * @returns {{start:Object,end:Object}}
 */
function buildEventTime(dateKey, shift) {
  var startDt = new Date(dateKey + 'T' + shift.start + ':00+09:00');
  var endDt   = new Date(dateKey + 'T' + shift.end   + ':00+09:00');
  if (endDt <= startDt) endDt.setDate(endDt.getDate() + 1); // 日跨ぎ
  return {
    start: { dateTime: startDt.toISOString(), timeZone: 'Asia/Tokyo' },
    end:   { dateTime: endDt.toISOString(),   timeZone: 'Asia/Tokyo' },
  };
}

/**
 * 入力日のうち、カレンダーに登録するもの（時刻ありのシフトの開始日）だけを返す
 * 日またぎシフトの2日目は、開始日の予定（翌日終了）に含まれるので登録しない
 * 冪等性: あり（entries・shifts が同じなら同じ結果）
 * @param {string[]} keys - 入力した日付
 * @returns {string[]}
 */
function keysToInsert(keys) {
  return keys.filter(function(k) {
    var entry = entries[k], shift = entryShift(entry);
    return !!(shift && shift.start && shift.end && !entry.isEnd);
  });
}

// 実際のカレンダー書き込み（forced=trueは外部予定も含めて削除）
function registerEvents(forced, keys) {
  var regKeys = keys || pendingRegisterKeys || Object.keys(entries).sort();
  if (!regKeys.length) return;

  // S-03 から来た場合などトークン切れに備えて再確認
  authorize(function() {
    var shiftNames = shiftEventNames();
    showStatus('既存の予定を確認中...');

    // ステップ1: 入力日の削除対象を取得して削除（登録先カレンダーは確認済みでも念のため用意する）
    ensureShiftCalendar().then(function() {
      return listEventsOnDates(regKeys);
    }).then(function(items) {
      // シフト名に一致するものは常に削除。forced=trueなら外部予定も削除
      var toDelete = items.filter(function(e) {
        return forced || isShiftEvent(e, shiftNames);
      });
      var done = 0;
      return runSequentially(toDelete, function(e) {
        showStatus('既存の予定を削除中... (' + (++done) + '/' + toDelete.length + ')');
        return deleteEvent(e.id);
      });
    }).then(function() {
      // ステップ2: 新規挿入（時刻なしのシフトは登録しない。上で既存分は削除済み）
      var insertKeys = keysToInsert(regKeys), done = 0;
      return runSequentially(insertKeys, function(k) {
        showStatus('シフトを登録中... (' + (++done) + '/' + insertKeys.length + ')');
        return insertEvent(buildEventResource(k, entries[k]));
      });
    }).then(function() {
      showStatus(null);
      entries = {}; pendingRegisterKeys = null; cursor = 1;
      renderMonth(); updateClearBtn(); updateConfirmBtn(); goTo('s02');
      showToast('「' + SHIFT_CALENDAR_NAME + '」カレンダーに登録しました');
    }).catch(function(err) {
      showStatus(null);
      console.error(err);
      alert('登録に失敗しました: ' + apiErrorMessage(err));
    });
  });
}

// API未設定時のモック動作
function doMockRegister(keys) {
  entries = {}; cursor = 1;
  renderMonth(); updateClearBtn(); updateConfirmBtn();
  showToast('登録しました（モック）');
}

