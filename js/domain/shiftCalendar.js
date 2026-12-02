// ドメイン: ShiftCalendar（日付キー → シフト名 のフラットなMap）と日付ユーティリティ

var entries = {}, cursor = null, year = 2026, month = 11;

function pad(n){ return String(n).padStart(2,'0'); }
function dateKey(d){ return year+'-'+pad(month)+'-'+pad(d); }
function adjMonth(delta){ var m=month+delta,y=year; if(m>12){m=1;y++;} if(m<1){m=12;y--;} return {y:y,m:m}; }
