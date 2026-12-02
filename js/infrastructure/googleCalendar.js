// インフラ: Google 認証（GIS）と Calendar API（gapi）の初期化・認可

var isAuthed = false;
var tokenClient = null, gapiInited = false, gisInited = false;

function gapiLoaded() {
  gapi.load('client', function() {
    gapi.client.init({
      apiKey: API_KEY,
      discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'],
    }).then(function() { gapiInited = true; });
  });
}

function gisLoaded() {
  if (!CLIENT_ID) return;
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: '',
  });
  gisInited = true;
}

function authorize(callback) {
  if (gapi.client.getToken() !== null) { callback(); return; }
  tokenClient.callback = function(resp) {
    if (resp.error) { showStatus(null); alert('認証に失敗しました: ' + resp.error); return; }
    isAuthed = true;
    callback();
  };
  tokenClient.requestAccessToken({ prompt: '' });
}

// 日付文字列 → ISO 8601 (JST)
function toISO(dateStr, timeStr) {
  return new Date(dateStr + 'T' + timeStr + ':00+09:00').toISOString();
}
