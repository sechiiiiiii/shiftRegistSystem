// インフラ: Google 認証（GIS）と Calendar API（gapi）のラッパー

var tokenClient = null, gapiInited = false, gisInited = false;
var gapiInitError = null;   // gapi 初期化に失敗したときのエラー
var tokenExpiresAt = 0;     // アクセストークンの有効期限（ミリ秒）
var shiftCalendarId = null; // 登録先「シフト」カレンダーの id（ensureShiftCalendar で確定）

function gapiLoaded() {
  gapi.load('client', function() {
    var opts = { discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'] };
    if (API_KEY) opts.apiKey = API_KEY;  // 空文字の apiKey を渡すと初期化に失敗することがある
    gapi.client.init(opts).then(function() {
      gapiInited = true;
    }, function(err) {
      gapiInitError = err;
      console.error('gapi init failed', err);
    });
  });
}

function gisLoaded() {
  if (!CLIENT_ID) return;
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: '',
    // ポップアップを閉じた・ブロックされた場合
    error_callback: function(err) {
      showStatus(null);
      alert('Googleへのサインインが完了しませんでした（' + (err.type || err.message || err) + '）。\nポップアップがブロックされていないか確認してください。');
    },
  });
  gisInited = true;
}

// 有効なアクセストークンを用意してから callback を呼ぶ
function authorize(callback) {
  var token = gapi.client.getToken();
  if (token && Date.now() < tokenExpiresAt - 60 * 1000) { callback(); return; }

  tokenClient.callback = function(resp) {
    if (resp.error) { showStatus(null); alert('認証に失敗しました: ' + resp.error); return; }
    // 同意画面で一部の権限のチェックを外されると、カレンダーの検索・作成ができないため止める
    if (!google.accounts.oauth2.hasGrantedAllScopes.apply(null, [resp].concat(SCOPES.split(' ')))) {
      showStatus(null);
      alert('カレンダーの権限がすべて許可されませんでした。\nもう一度「登録する」を押し、同意画面ですべての項目にチェックを入れてください。');
      return;
    }
    gapi.client.setToken({ access_token: resp.access_token });
    tokenExpiresAt = Date.now() + (Number(resp.expires_in) || 3600) * 1000;
    callback();
  };
  // prompt:'' → 初回だけ同意画面、以降は省略される
  tokenClient.requestAccessToken({ prompt: '' });
}

// 日付文字列 → ISO 8601 (JST)
function toISO(dateStr, timeStr) {
  return new Date(dateStr + 'T' + timeStr + ':00+09:00').toISOString();
}

// 予定の開始日（JST）を 'YYYY-MM-DD' で返す
function eventStartDateKey(e) {
  if (e.start.date) return e.start.date;
  var d = new Date(new Date(e.start.dateTime).getTime() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

// 開始日が firstKey〜lastKey（JST）の予定を全件取得（ページング対応）
// ※ events.list は範囲に「かかる」予定も返すため、前日開始の夜勤などを除外する
function listEventsStartingIn(firstKey, lastKey) {
  var items = [];
  function page(pageToken) {
    return gapi.client.calendar.events.list({
      calendarId: shiftCalendarId,
      timeMin: toISO(firstKey, '00:00'),
      timeMax: toISO(lastKey, '23:59'),
      singleEvents: true,
      maxResults: 250,
      pageToken: pageToken,
    }).then(function(res) {
      items = items.concat(res.result.items || []);
      if (res.result.nextPageToken) return page(res.result.nextPageToken);
      return items.filter(function(e) {
        var k = eventStartDateKey(e);
        return k >= firstKey && k <= lastKey;
      });
    });
  }
  return page(undefined);
}

function deleteEvent(eventId) {
  return gapi.client.calendar.events.delete({ calendarId: shiftCalendarId, eventId: eventId });
}

function insertEvent(resource) {
  return gapi.client.calendar.events.insert({ calendarId: shiftCalendarId, resource: resource });
}

/**
 * 登録先の「シフト」カレンダーを用意し、その id を返す
 * 書き込み可能な同名カレンダーがあればそれを使い、無ければ新しく作る。結果はページを開いている間覚えておく
 * 冪等性: あり（2回目以降は同じ id を返し、カレンダーを重複して作らない）
 * @returns {Promise<string>} カレンダー id
 */
function ensureShiftCalendar() {
  if (shiftCalendarId) return Promise.resolve(shiftCalendarId);
  return findWritableCalendarByName(SHIFT_CALENDAR_NAME).then(function(id) {
    return id || createCalendar(SHIFT_CALENDAR_NAME);
  }).then(function(id) {
    shiftCalendarId = id;
    return id;
  });
}

/**
 * 書き込み可能なカレンダーから名前が一致するものを探す（ページング対応）
 * 自分だけの表示名（summaryOverride）を付けている場合はそちらで比べる
 * 冪等性: あり
 * @param {string} name - カレンダー名
 * @returns {Promise<?string>} 見つかったカレンダー id。無ければ null
 */
function findWritableCalendarByName(name) {
  function page(pageToken) {
    return gapi.client.calendar.calendarList.list({
      minAccessRole: 'writer', maxResults: 250, pageToken: pageToken,
    }).then(function(res) {
      var hit = (res.result.items || []).find(function(c) { return (c.summaryOverride || c.summary) === name; });
      if (hit) return hit.id;
      return res.result.nextPageToken ? page(res.result.nextPageToken) : null;
    });
  }
  return page(undefined);
}

/**
 * 新しいカレンダーを作る
 * 冪等性: なし（呼ぶたびに作られるので、ensureShiftCalendar からだけ呼ぶ）
 * @param {string} name - カレンダー名
 * @returns {Promise<string>} 作ったカレンダーの id
 */
function createCalendar(name) {
  return gapi.client.calendar.calendars.insert({
    resource: { summary: name, timeZone: 'Asia/Tokyo' },
  }).then(function(res) { return res.result.id; });
}

// 非同期処理を1件ずつ順番に実行（同時に大量リクエストするとレート制限に掛かるため）
function runSequentially(list, fn) {
  return list.reduce(function(p, item) {
    return p.then(function() { return fn(item); });
  }, Promise.resolve());
}

// API エラーを読みやすい文字列に変換
function apiErrorMessage(err) {
  var e = (err && err.result && err.result.error) || {};
  if (e.code === 401) { gapi.client.setToken(null); tokenExpiresAt = 0; }  // 次回は再認証させる
  if (e.code === 401) return '認証の有効期限が切れました。もう一度「登録する」を押してください。';
  if (e.code === 403) return '権限がありません（' + (e.message || '403') + '）。OAuth同意画面のテストユーザー・スコープ設定を確認してください。';
  return e.message || (err && err.message) || String(err);
}
