// UI: S-02 入力画面（カレンダー描画・カーソル・シフトボタン）

var pressTimer = null;

function updateNavBtns(){
  var p=adjMonth(-1), n=adjMonth(1);
  document.getElementById('prev-btn').textContent='← '+p.m+'月へ';
  document.getElementById('next-btn').textContent=n.m+'月へ →';
}

/**
 * 表示月を delta だけ移動する（入力中のシフトは月をまたいで保持する）
 * @param {number} delta - 移動する月数（-1 / 1）
 */
function changeMonth(delta){
  month+=delta; if(month>12){month=1;year++;} if(month<1){month=12;year--;}
  cursor=1;
  renderMonth(); updateNavBtns(); updateClearBtn(); updateConfirmBtn();
}

function renderMonth(){
  document.getElementById('month-label').textContent=year+'年'+month+'月';
  var days=[['日','sun'],['月',''],['火',''],['水',''],['木',''],['金',''],['土','sat']];
  var head=''; days.forEach(function(d){ head+='<div class="cal-head-cell '+d[1]+'">'+d[0]+'</div>'; });
  document.getElementById('cal-head').innerHTML=head;
  var first=new Date(year,month-1,1).getDay(), last=new Date(year,month,0).getDate();
  var html='';
  for(var i=0;i<first;i++) html+='<div class="cal-cell empty"><div class="day-top"></div><div class="day-sep"></div><div class="day-bottom"></div></div>';
  for(var d=1;d<=last;d++){
    var k=dateKey(d), label=escapeHtml(entryLabel(entries[k])), style=shiftStyle(entryShift(entries[k])), sel=cursor===d?'selected':'';
    html+='<div class="cal-cell '+sel+'" onclick="setCursor('+d+')">';
    html+='<div class="day-top">'+d+'</div><div class="day-sep"></div>';
    html+='<div class="day-bottom" style="'+style+'">'+label+'</div></div>';
  }
  document.getElementById('cal').innerHTML=html;
}

function setCursor(d){ cursor=d; renderMonth(); updateClearBtn(); }

function updateClearBtn(){
  var btn=document.getElementById('clear-btn');
  var curKey=cursor?dateKey(cursor):null, prevKey=cursor>1?dateKey(cursor-1):null;
  var mode=(curKey&&entries[curKey])?'cur':(prevKey&&entries[prevKey])?'prev':'';
  btn.dataset.mode=mode;
  // 日またぎシフトは2日まとめて消えるので、ボタンにも両方の日付を出す
  btn.textContent=mode ? clearLabel(pairedKeys(mode==='cur'?curKey:prevKey)) : 'クリア';
}

/**
 * 消える日付からボタン文言を作る（例: 12月10日〜11日をクリアする）
 * @param {string[]} keys - 消える日付（昇順、1〜2件）
 * @returns {string}
 */
function clearLabel(keys){
  var f=keys[0].split('-').map(Number), t=keys[keys.length-1].split('-').map(Number);
  var range=f[1]+'月'+f[2]+'日';
  if(keys.length>1) range+='〜'+(t[1]!==f[1]?t[1]+'月':'')+t[2]+'日';
  return range+'をクリアする';
}

/**
 * クリアボタン: カーソル日（無ければ前日）の入力を消す
 * 日またぎシフトは対の日も一緒に消え、カーソルは消した最初の日へ移る
 */
function clearEntry(){
  var mode=document.getElementById('clear-btn').dataset.mode;
  if(mode!=='prev' && mode!=='cur') return;
  var key=dateKey(mode==='prev' ? cursor-1 : cursor);
  var removed=removeEntryAt(key);
  moveCursorTo(removed[0]); updateConfirmBtn();
}

function addLongPress(el, onTap, onLong){
  el.addEventListener('touchstart', function(){ pressTimer=setTimeout(function(){ pressTimer=null; onLong(); },500); },{passive:true});
  el.addEventListener('touchend', function(e){ if(pressTimer){ clearTimeout(pressTimer); pressTimer=null; onTap(); } e.preventDefault(); });
  el.addEventListener('touchmove', function(){ clearTimeout(pressTimer); pressTimer=null; },{passive:true});
  el.addEventListener('mousedown', function(){ pressTimer=setTimeout(function(){ pressTimer=null; onLong(); },500); });
  el.addEventListener('mouseup', function(){ if(pressTimer){ clearTimeout(pressTimer); pressTimer=null; } });
  el.addEventListener('click', function(){ if(!/Mobi/.test(navigator.userAgent)) onTap(); });
}

function renderShiftBtns(){
  var c=document.getElementById('shift-btns'); c.innerHTML='';
  shifts.forEach(function(s){
    var b=document.createElement('button');
    b.textContent=s.name;
    b.style.cssText=shiftStyle(s);
    addLongPress(b, function(){ applyShift(s); }, function(){ openEditModal(s.id); });
    c.appendChild(b);
  });
  var ab=document.createElement('button');
  ab.textContent='+ 追加'; ab.className='add-btn';
  ab.onclick=function(){ openAddModal(); };
  c.appendChild(ab);
}

/**
 * カーソル日から押したシフトを入力し（日またぎなら2日分）、次の未入力日へ進む
 * 既に入力がある日は上書きする（ボタンを押した＝そのシフトを入れたい意図のため）
 * @param {Object} shift - 押されたシフト種別
 */
function applyShift(shift){
  if(!cursor) return;
  var afterKey=placeShift(dateKey(cursor), shift);
  moveCursorTo(nextEmptyKey(afterKey));
  updateConfirmBtn();
}

/**
 * 指定日にカーソルを移し、その月を表示する
 * @param {string} key - 'YYYY-MM-DD'
 */
function moveCursorTo(key){
  var p=key.split('-').map(Number);
  year=p[0]; month=p[1]; cursor=p[2];
  renderMonth(); updateNavBtns(); updateClearBtn();
}

function updateConfirmBtn(){ document.getElementById('confirm-btn').disabled=Object.keys(entries).length===0; }
