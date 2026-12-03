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
