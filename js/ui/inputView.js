// UI: S-02 入力画面（カレンダー描画・カーソル・シフトボタン）

var pressTimer = null;

function updateNavBtns(){
  var p=adjMonth(-1), n=adjMonth(1);
  document.getElementById('prev-btn').textContent='← '+p.m+'月へ';
  document.getElementById('next-btn').textContent=n.m+'月へ →';
}

/**
 * 表示月を delta だけ移動する
 * @param {number} delta - 移動する月数（-1 / 1）
 * @param {boolean} keep - true なら入力中のシフトを残す（月末まで入力して自動で翌月へ進む場合）
 */
function changeMonth(delta, keep){
  // 手動の月移動は入力を破棄するため、誤操作で消えないよう確認する
  if(!keep && Object.keys(entries).length && !confirm('入力中のシフトが消えます。月を移動しますか？')) return;
  month+=delta; if(month>12){month=1;year++;} if(month<1){month=12;year--;}
  if(!keep) entries={}; cursor=1;
  renderMonth(); updateNavBtns(); updateClearBtn(); updateConfirmBtn();
}

function renderMonth(){
  document.getElementById('month-label').textContent=year+'年'+month+'月';
  var days=[['日','sun'],['月',''],['火',''],['水',''],['木',''],['金',''],['土','sat']];
  var head=''; days.forEach(function(d){ head+='<div class="cal-head-cell '+d[1]+'">'+d[0]+'</div>'; });
  document.getElementById('cal-head').innerHTML=head;
  var first=new Date(year,month-1,1).getDay(), last=new Date(year,month,0).getDate();
  var cm=colorMap(), html='';
  for(var i=0;i<first;i++) html+='<div class="cal-cell empty"><div class="day-top"></div><div class="day-sep"></div><div class="day-bottom"></div></div>';
  for(var d=1;d<=last;d++){
    var k=dateKey(d), sn=entries[k]||'', bg=sn&&cm[sn]?cm[sn]:'', sel=cursor===d?'selected':'';
    html+='<div class="cal-cell '+sel+'" onclick="setCursor('+d+')">';
    html+='<div class="day-top">'+d+'</div><div class="day-sep"></div>';
    html+='<div class="day-bottom" style="'+(bg?'background:'+bg+';':'')+'">'+sn+'</div></div>';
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
    if(s.color) b.style.background=s.color;
    addLongPress(b, function(){ applyShift(s.name); }, function(){ openEditModal(s.id); });
    c.appendChild(b);
  });
  var ab=document.createElement('button');
  ab.textContent='+ 追加'; ab.className='add-btn';
  ab.onclick=function(){ openAddModal(); };
  c.appendChild(ab);
}

function applyShift(name){
  if(!cursor) return;
  entries[dateKey(cursor)]=name;
  var last=new Date(year,month,0).getDate(), next=null;
  for(var d=cursor+1;d<=last;d++){ if(!entries[dateKey(d)]){ next=d; break; } }
  if(next!==null){ cursor=next; renderMonth(); updateClearBtn(); }
  else { renderMonth(); changeMonth(1,true); }
  updateConfirmBtn();
}

function updateConfirmBtn(){ document.getElementById('confirm-btn').disabled=Object.keys(entries).length===0; }
