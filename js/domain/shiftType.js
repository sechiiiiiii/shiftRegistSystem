// ドメイン: ShiftType（シフト種別マスタ）

var DEFAULT_SHIFTS = [
  { id:1, name:'夜勤', start:'16:30', end:'09:00', color:'#a9cce3' },
  { id:2, name:'明け', start:null, end:null, color:'#a9dfbf' },
  { id:3, name:'早番', start:'08:00', end:'17:00', color:'#f9e79f' },
  { id:4, name:'遅番', start:'12:00', end:'21:00', color:'#f0b27a' },
  { id:5, name:'休み', start:null, end:null, color:'#d5d8dc' },
];
var shifts = DEFAULT_SHIFTS.map(function(s){ return Object.assign({},s); });
var nextId = 10;

function colorMap(){ var m={}; shifts.forEach(function(s){ m[s.name]=s.color; }); return m; }
