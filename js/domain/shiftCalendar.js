// ドメイン: ShiftCalendar（入力中のシフト）と日付ユーティリティ
// entries = { 'YYYY-MM-DD': { id: シフト種別 id, isEnd: 日またぎシフトの2日目なら true } }
// 名前ではなく id で持つので、入力後にシフト名を変えても崩れない

var entries = {}, cursor = null, year = null, month = null;

/**
 * 表示する年月を、渡された日付の年月に設定する
 * 冪等性: あり（同じ日付を渡せば同じ結果）。現在日時は呼び出し元から注入すること
 * @param {Date} today - 基準となる日付
 */
function initCalendarMonth(today) {
  year = today.getFullYear();
  month = today.getMonth() + 1;
}

function pad(n){ return String(n).padStart(2,'0'); }
function dateKey(d){ return year+'-'+pad(month)+'-'+pad(d); }
function adjMonth(delta){ var m=month+delta,y=year; if(m>12){m=1;y++;} if(m<1){m=12;y--;} return {y:y,m:m}; }

/**
 * 'YYYY-MM-DD' の n 日後の日付キーを返す（月・年またぎ対応）
 * 冪等性: あり
 * @param {string} key - 基準日 'YYYY-MM-DD'
 * @param {number} n - 進める日数
 * @returns {string} 'YYYY-MM-DD'
 */
function addDaysKey(key, n) {
  var p = key.split('-').map(Number);
  // 時差の影響を受けないよう UTC で計算する
  var d = new Date(Date.UTC(p[0], p[1]-1, p[2] + n));
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth()+1) + '-' + pad(d.getUTCDate());
}

/**
 * 入力1件のシフト種別を返す
 * 冪等性: あり
 * @param {?Object} entry - entries の値
 * @returns {?Object}
 */
function entryShift(entry) {
  return entry ? findShift(entry.id) : null;
}

/**
 * 入力1件の表示名（日またぎシフトは 名前(始)／名前(終)）
 * 冪等性: あり
 * @param {?Object} entry - entries の値
 * @returns {string}
 */
function entryLabel(entry) {
  var shift = entryShift(entry);
  if (!shift) return '';
  if (!isOvernight(shift)) return shift.name;
  return shift.name + (entry.isEnd ? '(終)' : '(始)');
}

/**
 * key の入力と、日またぎシフトで対になっている日の日付キーを返す
 * 冪等性: あり（entries が同じなら同じ結果）
 * @param {string} key - 'YYYY-MM-DD'
 * @returns {string[]} 入力が無ければ []
 */
function pairedKeys(key) {
  var entry = entries[key];
  if (!entry) return [];
  var partner = addDaysKey(key, entry.isEnd ? -1 : 1);
  var p = entries[partner];
  // 相手側が同じ種別の逆の日なら対として扱う
  var isPair = p && p.id === entry.id && p.isEnd !== entry.isEnd;
  return isPair ? [key, partner].sort() : [key];
}

/**
 * key の入力を消す。日またぎシフトは対になる日も一緒に消す
 * @param {string} key - 'YYYY-MM-DD'
 * @returns {string[]} 消した日付キー（昇順）
 */
function removeEntryAt(key) {
  var keys = pairedKeys(key);
  keys.forEach(function(k) { delete entries[k]; });
  return keys;
}

/**
 * startKey からシフトを入力する（日またぎなら翌日も）。重なる既存入力は対ごと上書きする
 * @param {string} startKey - 'YYYY-MM-DD'
 * @param {Object} shift - シフト種別
 * @returns {string} 入力した最後の日の翌日
 */
function placeShift(startKey, shift) {
  var days = isOvernight(shift) ? 2 : 1;
  for (var i = 0; i < days; i++) removeEntryAt(addDaysKey(startKey, i));
  entries[startKey] = { id: shift.id, isEnd: false };
  if (days === 2) entries[addDaysKey(startKey, 1)] = { id: shift.id, isEnd: true };
  return addDaysKey(startKey, days);
}

/**
 * 指定した種別の入力をすべて消す（種別を削除したとき用）
 * @param {number} id - シフト種別 id
 */
function removeEntriesOfShift(id) {
  Object.keys(entries).forEach(function(k) { if (entries[k].id === id) delete entries[k]; });
}

/**
 * fromKey 以降で最初の未入力日を返す（見つからなければ fromKey）
 * 冪等性: あり（entries が同じなら同じ結果）
 * @param {string} fromKey - 探し始める日 'YYYY-MM-DD'
 * @returns {string} 'YYYY-MM-DD'
 */
function nextEmptyKey(fromKey) {
  // 入力は数か月分が上限の想定なので、1年先までで打ち切る
  for (var i = 0; i < 366; i++) {
    var k = addDaysKey(fromKey, i);
    if (!entries[k]) return k;
  }
  return fromKey;
}
