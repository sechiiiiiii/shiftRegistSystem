// ドメイン: ShiftType（シフト種別マスタ）
// シフト種別 = { id, name, start, end, colorId, isDayOff }
//   start/end : 'HH:MM'。終了が開始以前なら「日またぎシフト」（例：夜勤 18:00〜09:00）
//               日またぎシフトは画面上で2日分（名前(始)・名前(終)）を使い、カレンダーには1件で登録する
//   colorId   : Googleカレンダーの予定の色番号（'1'〜'11'）
//   isDayOff  : 「休み」の特別な種別。削除できず、時刻なし（カレンダーに登録しない）

// Googleカレンダーで予定に付けられる11色（番号は Calendar API の colorId）
//   hex       : 今のGoogleカレンダー画面での見た目の色
//   legacyHex : Calendar API が返す旧来の淡い色（旧データの自由色を移行するときの照合用）
var GOOGLE_EVENT_COLORS = [
  { id:'1',  name:'ラベンダー',   hex:'#7986cb', legacyHex:'#a4bdfc' },
  { id:'2',  name:'セージ',       hex:'#33b679', legacyHex:'#7ae7bf' },
  { id:'3',  name:'ブドウ',       hex:'#8e24aa', legacyHex:'#dbadff' },
  { id:'4',  name:'フラミンゴ',   hex:'#e67c73', legacyHex:'#ff887c' },
  { id:'5',  name:'バナナ',       hex:'#f6bf26', legacyHex:'#fbd75b' },
  { id:'6',  name:'ミカン',       hex:'#f4511e', legacyHex:'#ffb878' },
  { id:'7',  name:'ピーコック',   hex:'#039be5', legacyHex:'#46d6db' },
  { id:'8',  name:'グラファイト', hex:'#616161', legacyHex:'#e1e1e1' },
  { id:'9',  name:'ブルーベリー', hex:'#3f51b5', legacyHex:'#5484ed' },
  { id:'10', name:'バジル',       hex:'#0b8043', legacyHex:'#51b749' },
  { id:'11', name:'トマト',       hex:'#d50000', legacyHex:'#dc2127' },
];

var DEFAULT_SHIFTS = [
  { id:1, name:'夜勤', start:'18:00', end:'09:00', colorId:'7', isDayOff:false },
  { id:3, name:'早番', start:'08:00', end:'17:00', colorId:'5', isDayOff:false },
  { id:4, name:'遅番', start:'12:00', end:'21:00', colorId:'6', isDayOff:false },
  { id:5, name:'休み', start:null, end:null, colorId:'8', isDayOff:true },
];
var shifts = DEFAULT_SHIFTS.map(function(s){ return Object.assign({}, s); });
var nextId = 10;

/**
 * colorId から Google の色定義を返す（不明な番号はグラファイト）
 * 冪等性: あり
 * @param {string} colorId - Calendar API の色番号
 * @returns {{id:string,name:string,hex:string}}
 */
function googleColor(colorId) {
  return GOOGLE_EVENT_COLORS.find(function(c){ return c.id === colorId; }) || GOOGLE_EVENT_COLORS[7];
}

/**
 * '#rrggbb' に一番近い Google の色番号を返す（旧データの自由色を移行するため）
 * 色味（色相）で比べ、彩度の低い色はグラファイトにする
 * 冪等性: あり
 * @param {string} hex - '#rrggbb'
 * @returns {string} colorId
 */
function nearestColorId(hex) {
  var target = hexToHueSat(hex || '#e1e1e1');
  if (target.sat < 0.15) return '8';
  var best = '8', bestDist = Infinity;
  GOOGLE_EVENT_COLORS.forEach(function(c) {
    if (c.id === '8') return;
    // 旧データは淡い色が多いため、淡い旧来色の色相と比べる
    var diff = Math.abs(hexToHueSat(c.legacyHex).hue - target.hue);
    var dist = Math.min(diff, 360 - diff);  // 色相は円なので近い方の差
    if (dist < bestDist) { bestDist = dist; best = c.id; }
  });
  return best;
}

/** '#rrggbb' → { hue: 0〜360, sat: 0〜1 }（HSL） */
function hexToHueSat(hex) {
  var c = hexToRgb(hex).map(function(v) { return v / 255; });
  var max = Math.max.apply(null, c), min = Math.min.apply(null, c), d = max - min;
  var light = (max + min) / 2;
  var sat = d === 0 ? 0 : d / (1 - Math.abs(2 * light - 1));
  var hue = 0;
  if (d !== 0 && max === c[0]) hue = 60 * (((c[1] - c[2]) / d + 6) % 6);
  else if (d !== 0 && max === c[1]) hue = 60 * ((c[2] - c[0]) / d + 2);
  else if (d !== 0) hue = 60 * ((c[0] - c[1]) / d + 4);
  return { hue: hue, sat: sat };
}

function hexToRgb(hex) {
  var n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * 背景色の上で読みやすい文字色（黒 or 白）を返す
 * 冪等性: あり
 * @param {string} hex - 背景色 '#rrggbb'
 * @returns {string} '#000' または '#fff'
 */
function readableTextColor(hex) {
  var c = hexToRgb(hex);
  // 人の目の感度に合わせた輝度（YIQ）で判定
  return (c[0]*299 + c[1]*587 + c[2]*114) / 1000 >= 150 ? '#000' : '#fff';
}

/**
 * 保存データを現在の形式にそろえる（旧形式の color → colorId。廃止した followIds は捨てる）
 * 冪等性: あり（何度通しても同じ形になる）
 * @param {Object} s - 保存されていたシフト種別
 * @returns {Object} 現在の形式のシフト種別
 */
function normalizeShift(s) {
  return {
    id: s.id, name: s.name, start: s.start || null, end: s.end || null,
    colorId: s.colorId || nearestColorId(s.color),
    isDayOff: !!s.isDayOff,
  };
}

/**
 * 「休み」の特別な種別が必ず1つある一覧を返す
 * 旧データでは名前が「休み」の種別を特別扱いにし、無ければ末尾に追加する
 * 冪等性: あり（何度通しても同じ一覧になる）
 * @param {Object[]} list - シフト種別の一覧
 * @param {number} newId - 追加が必要なときに使う id
 * @returns {Object[]}
 */
function ensureDayOff(list, newId) {
  if (list.some(function(s){ return s.isDayOff; })) return list;
  var named = list.find(function(s){ return s.name === '休み'; });
  if (named) {
    return list.map(function(s){ return s === named ? Object.assign({}, s, { start:null, end:null, isDayOff:true }) : s; });
  }
  return list.concat([{ id:newId, name:'休み', start:null, end:null, colorId:'8', isDayOff:true }]);
}

/**
 * 旧データの「明け」種別（時刻なし）を取り除く
 * 明けは日またぎシフトの2日目として表示するようになり、単独の種別は不要になったため
 * 冪等性: あり
 * @param {Object[]} list - シフト種別の一覧
 * @returns {Object[]}
 */
function removeLegacyAke(list) {
  return list.filter(function(s){ return !(s.name === '明け' && !s.start && !s.isDayOff); });
}

/**
 * id からシフト種別を返す
 * 冪等性: あり
 * @param {number} id - シフト種別 id
 * @returns {?Object} 見つからなければ null
 */
function findShift(id) {
  return shifts.find(function(x){ return x.id === id; }) || null;
}

/**
 * 日またぎシフト（終了時刻が開始時刻以前）かどうか
 * 'HH:MM' は文字列のまま大小比較できる
 * 冪等性: あり
 * @param {Object} shift - シフト種別
 * @returns {boolean}
 */
function isOvernight(shift) {
  return !!(shift && shift.start && shift.end && shift.end <= shift.start);
}

/**
 * シフト種別 → 表示用スタイル（背景色・文字色）の CSS 文字列
 * 冪等性: あり
 * @param {?Object} shift - シフト種別
 * @returns {string} 例 'background:#039be5;color:#fff;'。種別が無ければ ''
 */
function shiftStyle(shift) {
  if (!shift) return '';
  var hex = googleColor(shift.colorId).hex;
  return 'background:' + hex + ';color:' + readableTextColor(hex) + ';';
}
