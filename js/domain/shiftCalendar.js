// ドメイン: ShiftCalendar（日付キー → シフト名 のフラットなMap）と日付ユーティリティ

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
 * startKey から names を1日ずつ割り当てた { 日付キー: シフト名 } を返す
 * 冪等性: あり
 * @param {string} startKey - 1日目 'YYYY-MM-DD'
 * @param {string[]} names - 1日目から順のシフト名
 * @returns {Object<string,string>}
 */
function buildSequenceEntries(startKey, names) {
  var result = {};
  names.forEach(function(name, i) { result[addDaysKey(startKey, i)] = name; });
  return result;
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
