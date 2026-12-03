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
    var k=dateKey(d), sn=entries[k]||'', style=sn?shiftStyle(sn):'', sel=cursor===d?'selected':'';
    html+='<div class="cal-cell '+sel+'" onclick="setCursor('+d+')">';
    html+='<div class="day-top">'+d+'</div><div class="day-sep"></div>';
    html+='<div class="day-bottom" style="'+style+'">'+sn+'</div></div>';
  }
  document.getElementById('cal').innerHTML=html;
}

function setCursor(d){ cursor=d; renderMonth(); updateClearBtn(); }

function updateClearBtn(){
  var btn=document.getElementById('clear-btn');
  if(!cursor){ btn.textContent='クリア'; btn.dataset.mode=''; return; }
  var curHas=!!entries[dateKey(cursor)];
  if(curHas){ btn.textContent=month+'月'+cursor+'日をクリアする'; btn.dataset.mode='cur'; }
  else if(cursor>1&&entries[dateKey(cursor-1)]){ btn.textContent=month+'月'+(cursor-1)+'日をクリアする'; btn.dataset.mode='prev'; }
  else { btn.textContent='クリア'; btn.dataset.mode=''; }
}

function clearEntry(){
  var mode=document.getElementById('clear-btn').dataset.mode;
  if(mode==='prev'){ delete entries[dateKey(cursor-1)]; cursor=cursor-1; }
  else if(mode==='cur'){ delete entries[dateKey(cursor)]; }
  else return;
  renderMonth(); updateClearBtn(); updateConfirmBtn();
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
    b.style.cssText=shiftStyle(s.name);
    // 続けて入る日があるボタンは「夜勤→明け→休み」のように並びを表示する
    var seq=shiftSequence(s);
    if(seq.length>1){ b.textContent=seq.join('→'); b.title=seq.join(' → '); }
    addLongPress(b, function(){ applyShift(s); }, function(){ openEditModal(s.id); });
    c.appendChild(b);
  });
  var ab=document.createElement('button');
  ab.textContent='+ 追加'; ab.className='add-btn';
  ab.onclick=function(){ openAddModal(); };
  c.appendChild(ab);
}

/**
 * カーソル日から、押したシフト（＋続けて入れる日）を入力し、次の未入力日へ進む
 * 既に入力がある日は上書きする（ボタンを押した＝その並びで入れたい意図のため）
 * @param {Object} shift - 押されたシフト種別
 */
function applyShift(shift){
  if(!cursor) return;
  var startKey=dateKey(cursor), names=shiftSequence(shift);
  Object.assign(entries, buildSequenceEntries(startKey, names));
  moveCursorTo(nextEmptyKey(addDaysKey(startKey, names.length)));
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
