// アプリ設定（Google Calendar 接続情報）
// CLIENT_ID が空のときは Google に接続せずモック動作になる

var CLIENT_ID = '1058445505194-ck0rld9cra9ogs3lde5a3j7gqio6vu4r.apps.googleusercontent.com';
var API_KEY   = '';  // 例: 'AIzaSy...'
// 登録先カレンダーの名前。この名前の書き込み可能なカレンダーがあればそこへ、無ければ新しく作って登録する
var SHIFT_CALENDAR_NAME = 'シフト';
// 必要な権限（Google Cloud の OAuth 同意画面にも同じスコープを登録すること）
//   calendarlist.readonly : 既存の「シフト」カレンダーを名前で探す
//   app.created           : 「シフト」カレンダーを新しく作る
//   events                : 自分で作った既存の「シフト」カレンダーにも予定を書き込む
var SCOPES = [
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.app.created',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');
