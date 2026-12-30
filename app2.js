"use strict";


/* ---------- AGENDA ---------- */"use strict";
function dayData(ds,ids=pids()){
  const tx=S.tx.filter(t=>t.date===ds&&ids.includes(t.pid));
  const fx=S.fixos.filter(f=>ids.includes(f.pid)&&fixoDates(f,ds,ds).length);
  const rec=S.receber.filter(r=>r.date===ds&&ids.includes(r.pid));
  const i=tx.filter(t=>t.type==='in').reduce((s,t)=>s+t.amount,0),o=tx.filter(t=>t.type==='var').reduce((s,t)=>s+t.amount,0)+fx.reduce((s,f)=>s+f.amount,0);
  return{tx,fx,rec,i,o}}
let calAnim='';
function renderCal(dir){
  const[y,m]=S.cal.month.split('-').map(Number),mi=m-1,first=new Date(y,mi,1),n=mlen(y,mi),lead=first.getDay();
  const from=iso(first),to=iso(new Date(y,mi,n)),ma=agg(from,to);
  const cells=[];for(let i=0;i<lead;i++)cells.push(null);for(let d=1;d<=n;d++)cells.push(iso(new Date(y,mi,d)));
  const data=cells.map(ds=>ds&&dayData(ds)),mxo=Math.max(1,...data.filter(Boolean).map(x=>x.o));
  if(!S.cal.day||S.cal.day.slice(0,7)!==S.cal.month)S.cal.day=S.cal.month===today().slice(0,7)?today():from;
  const t=today();
  $('view').innerHTML=`<div class="view${dir}">
   <div class="calh"><button data-cm="-1">${IC.l}</button><b>${cap(MES[mi])} ${y}</b><button data-cm="1">${IC.r}</button></div>
   <div class="calsum"><span>Entradas <b style="color:var(--pos)">${fmt(ma.inT)}</b></span><span>Saídas <b style="color:var(--neg)">${fmt(ma.outT)}</b></span></div>
   <div class="calbox"><div class="dow">${['D','S','T','Q','Q','S','S'].map(x=>`<span>${x}</span>`).join('')}</div>
   <div class="cgrid ${calAnim}" id="cgrid">${cells.map((ds,i)=>{if(!ds)return'<span></span>';const x=data[i],net=x.i-x.o;
     return`<button class="cd ${ds===t?'today':''} ${ds===S.cal.day?'sel':''}" data-day="${ds}" style="--h:${(x.o/mxo).toFixed(2)}"><span class="n">${+ds.slice(8)}</span>
      ${x.i||x.o?`<span class="a ${net>=0?'p':'m'}">${net>=0?'+':'−'}${fmtK(net)}</span>`:''}
      <span class="ds">${x.i?'<i style="background:var(--pos)"></i>':''}${x.tx.some(t=>t.type==='var')?'<i style="background:var(--neg)"></i>':''}${x.fx.length?'<i style="background:#60a5fa"></i>':''}${x.rec.length?'<i style="background:#c084fc"></i>':''}</span></button>`}).join('')}</div></div>
   <div class="lgd"><span><i style="background:var(--pos)"></i>Entrada</span><span><i style="background:var(--neg)"></i>Saída</span><span><i style="background:#60a5fa"></i>Fixo</span><span><i style="background:#c084fc"></i>A receber</span></div>
   <div id="dayBox"></div></div>`;
  calAnim='';renderDay();
  const g=$('cgrid');let sx=null;
  g.addEventListener('pointerdown',e=>{sx={x:e.clientX,y:e.clientY}});
  g.addEventListener('pointerup',e=>{if(!sx)return;const dx=e.clientX-sx.x,dy=e.clientY-sx.y;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){calShift(dx<0?1:-1)}});
  g.onclick=e=>{const b=e.target.closest('[data-day]');if(!b)return;buzz();S.cal.day=b.dataset.day;save();
    document.querySelectorAll('.cd.sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');renderDay()};
}
function calShift(d){buzz();const[y,m]=S.cal.month.split('-').map(Number),n=new Date(y,m-1+d,1);S.cal.month=iso(n).slice(0,7);S.cal.day=null;calAnim=d>0?'in-l':'in-r';save();renderCal('')}
function renderDay(){
  const ds=S.cal.day,x=dayData(ds),d=pd(ds),net=x.i-x.o;
  const rows=[...x.tx.map(t=>{const c=catById(t.cat);return{act:'tx',id:t.id,name:c?.name||'—',color:c?.color||'#888',sub:(t.type==='in'?'Entrada':'Saída')+(t.note?' · '+t.note:''),v:t.amount,sign:t.type==='in'?1:-1,pid:t.pid}}),
    ...x.fx.map(f=>({act:'fix',id:f.id,name:f.name,color:f.color,sub:'Custo fixo · todo dia '+f.day,v:f.amount,sign:-1,pid:f.pid})),
    ...x.rec.map(r=>({act:'rec',id:r.id,name:r.name,color:r.color,sub:'A receber',v:r.amount,sign:0,pid:r.pid}))];
  $('dayBox').innerHTML=`<div class="dayh"><b>${DOW[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}</b>${rows.length?`<span style="color:${net<0?'var(--neg)':'var(--pos)'}">${net>=0?'+':'−'}${fmt(Math.abs(net))}</span>`:''}</div>
   <div class="list">${rows.map((r,i)=>`<div class="row" data-act="${r.act}" data-id="${r.id}" style="animation-delay:${i*30}ms"><div class="row-c">
     ${r.act==='rec'?`<button class="chk" data-recv>${IC.chk}</button>`:`<i class="dot" style="background:${r.color}">${esc(r.name[0]?.toUpperCase()||'?')}</i>`}
     <div class="rt"><b>${esc(r.name)}</b><small>${profBadge(r.pid)}${esc(r.sub)}</small></div><div class="rv"><b class="${r.sign>0?'pos':r.sign<0?'neg':''}">${r.sign>0?'+':r.sign<0?'−':''}${fmt(r.v)}</b></div></div></div>`).join('')||'<div class="empty">Nada neste dia</div>'}
   <button class="addrow" data-addday="${ds}"><i>${IC.plus}</i>Lançar neste dia</button></div>`;
}

/* ---------- METAS ---------- */
function renderMetas(dir){
  const ms=metasNow(),sv=ms.reduce((a,m)=>a+m.saved,0),tg=ms.reduce((a,m)=>a+(m.target||0),0);
  $('view').innerHTML=`<div class="view${dir}"><div class="card" style="margin-top:0"><div class="chart"><div class="donut rings" id="donut"><svg viewBox="0 0 200 200" id="rings"></svg>
    <div class="center"><div><div class="c-l">Progresso geral</div><div class="c-v">${fP(tg?Math.min(100,sv/tg*100):0)}</div><div class="c-p">${fmtS(sv)} de ${fmtS(tg)}</div></div></div></div></div>
    <div class="legend">${ms.map(m=>`<span><i style="background:${m.color}"></i>${esc(m.name)} ${fP(metaPct(m))}</span>`).join('')}</div></div>
    <div class="lh"><b>Suas metas</b><span id="lhV"></span></div>
    <div class="list">${ms.map((m,i)=>{const p=metaPct(m),left=Math.max(0,(m.target||0)-m.saved);
      return`<div class="row" data-act="meta" data-id="${m.id}" data-sw="1" style="animation-delay:${i*35}ms"><button class="del-u" data-del>Apagar</button><div class="row-c">
       <i class="dot" style="background:${m.color}">${esc(m.name[0]?.toUpperCase()||'?')}</i>
       <div class="rt"><b>${esc(m.name)}</b><small>${profBadge(m.pid)}${!m.target?'Toque para definir o valor da meta':left?'Faltam '+fmt(left):'<span style="color:var(--accent)">Meta atingida 🎉</span>'}</small><div class="mb"><i data-w="${p}" style="background:${m.color}"></i></div></div>
       <div class="rv"><b>${fP(p)}</b><small>${fmtS(m.saved)}</small></div></div></div>`}).join('')||'<div class="empty"><b>Nenhuma meta ainda</b>Crie uma abaixo ou diga no chat: "meta viagem 5000"</div>'}
    <button class="addrow" data-add><i>${IC.plus}</i>Nova meta</button></div>
    <p class="hint">Para guardar dinheiro numa meta, escreva no chat: "guardei 200 na viagem"</p></div>`;
  countTo($('lhV'),sv);
  const g=$('rings'),L=ms.slice(0,6),k=L.length,sw=k<=3?14:k<=4?11:9,step=sw+4;
  g.innerHTML=L.map((m,i)=>{const r=90-i*step;return`<circle class="ring-t" cx="100" cy="100" r="${r}" stroke-width="${sw}"/><circle class="ring-p" cx="100" cy="100" r="${r}" stroke-width="${sw}" stroke="${m.color}" style="stroke-dasharray:0 ${2*Math.PI*r}"/>`}).join('');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{g.querySelectorAll('.ring-p').forEach((el,i)=>{const r=90-i*step,c=2*Math.PI*r;el.style.strokeDasharray=`${c*metaPct(L[i])/100} ${c}`});
    document.querySelectorAll('.mb i').forEach(b=>b.style.width=b.dataset.w+'%')}));
}

/* ================= gestos de lista ================= */
let sw=null;
function closeOpen(ex){document.querySelectorAll('.row-c.open').forEach(c=>{if(c!==ex){c.classList.remove('open');c.style.transform=''}})}
document.addEventListener('pointerdown',e=>{
  const c=e.target.closest('.row-c');closeOpen(c);
  if(!c||e.target.closest('[data-recv]')||c.closest('#sheet'))return;
  sw={c,x:e.clientX,y:e.clientY,dx:0,base:c.classList.contains('open')?-88:0,lock:null,can:!!c.closest('.row')?.dataset.sw};
});
document.addEventListener('pointermove',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
  if(!sw.lock&&(Math.abs(dx)>8||Math.abs(dy)>8))sw.lock=Math.abs(dx)>Math.abs(dy)&&sw.can?'x':'y';
  if(sw.lock==='x'){sw.dx=dx;const tx=Math.min(0,Math.max(-120,sw.base+dx));sw.c.style.transition='none';sw.c.style.transform=`translateX(${tx}px)`}});
document.addEventListener('pointerup',()=>{if(!sw)return;const{c,lock,base,dx}=sw;sw=null;c.style.transition='';
  if(lock==='x'){const open=base+dx<-44;if(open)buzz();c.classList.toggle('open',open);c.style.transform=open?'translateX(-88px)':''}
  else if(!lock){if(c.classList.contains('open')){c.classList.remove('open');c.style.transform=''}else openRow(c.closest('.row'))}});
document.addEventListener('pointercancel',()=>{if(sw){sw.c.style.transform='';sw=null}});
function openRow(row){if(!row)return;const a=row.dataset.act,id=row.dataset.id;
  if(a==='cat')catSheet(row.dataset.kind,row.dataset.key);
  else if(a==='fix')openForm('fix',id);else if(a==='rec')openForm('rec',id);else if(a==='tx'){const t=S.tx.find(x=>x.id===id);if(t)openForm(t.type,id)}
  else if(a==='meta')metaForm(id)}
function delEntity(act,id){
  const col={fix:'fixos',rec:'receber',meta:'metas',tx:'tx'}[act];const arr=S[col],i=arr.findIndex(x=>x.id===id);if(i<0)return;
  snapshot(`"${arr[i].name||catById(arr[i].cat)?.name||'Item'}" apagado`);arr.splice(i,1);detach([id]);save();rerender();toast()}

/* clicks globais */
document.addEventListener('click',e=>{
  const t=e.target;
  const del=t.closest('[data-del]');if(del){const row=del.closest('.row');row.classList.add('gone');buzz();setTimeout(()=>delEntity(row.dataset.act,row.dataset.id),300);return}
  const rc=t.closest('[data-recv]');if(rc){const row=rc.closest('.row');rc.classList.add('done');buzz();setTimeout(()=>receive(row.dataset.id),380);return}
  const pt=t.closest('[data-pt]');if(pt){buzz();S.period.type=pt.dataset.pt;S.filter=null;save();rerender();return}
  const pn=t.closest('[data-pn]');if(pn){buzz();shiftPeriod(+pn.dataset.pn);S.filter=null;save();rerender();return}
  if(t.closest('[data-pnow]')){buzz();S.period.anchor=today();save();rerender();return}
  const cm=t.closest('[data-cm]');if(cm){calShift(+cm.dataset.cm);return}
  const sg=t.closest('.mini[data-seg]');if(sg){setSeg(sg.dataset.seg);return}
  if(t.closest('[data-add]')){addCurrent();return}
  const qk=t.closest('[data-quick]');if(qk){buzz();openForm(qk.dataset.quick,null,{date:inPeriodNow()?today():range().from});return}
  const ad=t.closest('[data-addday]');if(ad){openForm('var',null,{date:ad.dataset.addday});return}
});
function receive(id){const i=S.receber.findIndex(x=>x.id===id);if(i<0)return;const r=S.receber[i];snapshot(`${fmt(r.amount)} foi para Entradas`);
  S.receber.splice(i,1);const c=getCat(r.pid,'in',r.name,r.color);S.tx.push({id:'t'+uid(),pid:r.pid,type:'in',cat:c.id,amount:r.amount,date:today(),note:'recebido',ts:Date.now(),src:'rec'});
  save();rerender();toast()}
function rerender(){if(S.tab==='chat'){renderSummary();return}renderView()}

/* ================= desfazer ================= */
let snap=null,tT;
function snapshot(m){snap=JSON.stringify(S);$('toastMsg').textContent=m}
function toast(msg,noUndo){if(msg)$('toastMsg').textContent=msg;$('undo').classList.toggle('hidden',!!noUndo);$('toast').classList.add('show');clearTimeout(tT);tT=setTimeout(()=>$('toast').classList.remove('show'),4500)}
$('undo').onclick=()=>{if(!snap)return;S=JSON.parse(snap);snap=null;save();$('toast').classList.remove('show');applyTheme();renderView()};

/* ================= sheet ================= */
const sheet=$('sheet');
function openSheet(html){if(ANDROID&&!(history.state&&history.state.sheet)){try{history.pushState({sheet:1},'')}catch(e){}}$('cin').blur();$('sheetBody').innerHTML=html;sheet.scrollTop=0;sheet.classList.add('show');$('scrim').classList.add('show')}
function closeSheet(){if(ANDROID&&!_pop&&history.state&&history.state.sheet){history.back();return}closeSheetRaw()}
function closeSheetRaw(){sheet.classList.remove('show');$('scrim').classList.remove('show');sheet.style.transform='';if(document.activeElement&&sheet.contains(document.activeElement))document.activeElement.blur()}
$('scrim').onclick=closeSheet;
let dg=null;
$('grab').addEventListener('pointerdown',e=>{dg={y:e.clientY,dy:0};sheet.classList.add('drag');$('grab').setPointerCapture(e.pointerId)});
$('grab').addEventListener('pointermove',e=>{if(!dg)return;dg.dy=Math.max(0,e.clientY-dg.y);sheet.style.transform=`translateY(${dg.dy}px)`});
$('grab').addEventListener('pointerup',()=>{if(!dg)return;sheet.classList.remove('drag');if(dg.dy>110)closeSheet();else sheet.style.transform='';dg=null});
const arm=(b,txt,fn)=>{if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent=txt;buzz();return}fn()};
const profChips=(cur)=>multi()?`<div class="fld"><label>Perfil</label><div class="chips names" id="fPid">${S.profiles.map(p=>`<button data-p="${p.id}" class="${p.id===cur?'on':''}">${p.emoji} ${esc(p.name)}</button>`).join('')}</div></div>`:'';
function bindPid(o){const el=$('fPid');if(!el)return;el.onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;buzz();o.pid=b.dataset.p;el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));o.onPid&&o.onPid()}}
function colorPicker(cur){return`<div class="fld"><label>Cor</label><div class="cols" id="fCols">${PALETTE.map(c=>`<button data-col="${c}" style="background:${c}" class="${c===cur?'on':''}"></button>`).join('')}<label><input type="color" id="fColIn" value="${cur}"></label></div></div>`}
function bindColor(o){const mark=()=>document.querySelectorAll('#fCols [data-col]').forEach(b=>b.classList.toggle('on',b.dataset.col===o.color));
  $('fCols').onclick=e=>{const b=e.target.closest('[data-col]');if(b){buzz();o.color=b.dataset.col;mark()}};$('fColIn').oninput=e=>{o.color=e.target.value;mark()}}
function amtField(id,label,v,chips){return`<div class="fld"><label>${label}</label><div class="amt"><span>R$</span><input id="${id}" inputmode="decimal" value="${v?fmtNum(v):''}" placeholder="0,00"></div>${chips||''}</div>`}
function bindAmts(){document.querySelectorAll('.amt input').forEach(i=>{i.onfocus=()=>setTimeout(()=>i.select(),0);i.onblur=()=>{if(i.value)i.value=fmtNum(parseNum(i.value))}})}

/* ---------- formulário unificado (entrada / saída / fixo / a receber) ---------- */
const MODES=[['in','Entrada'],['var','Saída'],['fix','Fixo'],['rec','A receber']];
function openForm(mode,id,preset={}){
  let src=null;
  if(id){src=mode==='fix'?S.fixos.find(x=>x.id===id):mode==='rec'?S.receber.find(x=>x.id===id):S.tx.find(x=>x.id===id);if(!src)return}
  const o={mode,orig:mode,id,pid:src?.pid||preset.pid||targetPid()};
  if(src){if(mode==='in'||mode==='var'){const c=catById(src.cat);o.name=c?.name||'';o.color=c?.color;o.amount=src.amount;o.date=src.date;o.note=src.note||''}
    else{o.name=src.name;o.color=src.color;o.amount=src.amount;o.date=src.date||today();o.day=src.day}}
  else{o.name=preset.name||'';o.amount=preset.amount||0;o.date=preset.date||today();o.day=+(preset.date||today()).slice(8);o.note=''}
  const draw=()=>{
    const m=o.mode,names=m==='in'||m==='var'?S.cats.filter(c=>c.pid===o.pid&&c.kind===m).map(c=>[c.name,c.color]):m==='fix'?S.fixos.filter(f=>f.pid===o.pid).map(f=>[f.name,f.color]):[];
    if(!o.color)o.color=(m==='in'||m==='var')?(S.cats.find(c=>c.pid===o.pid&&c.kind===m&&norm(c.name)===norm(o.name))?.color||freeColor(S.cats.filter(c=>c.pid===o.pid&&c.kind===m))):freeColor(m==='fix'?S.fixos:S.receber);
    openSheet(`<div class="sh"><button id="fX">Cancelar</button><b>${id?'Editar':'Novo lançamento'}</b><button class="pri" id="fOk">${id?'Salvar':'Adicionar'}</button></div>
      ${segHTML('fMode',MODES,m)}<div style="height:12px"></div>
      ${amtField('fAmt',m==='fix'?'Valor por mês':'Valor',o.amount)}
      <div class="fld"><label>${m==='in'||m==='var'?'Categoria':m==='fix'?'Nome da conta':'Quem / o quê'}</label><input id="fName" value="${esc(o.name)}" placeholder="${{in:'Ex.: Salário, Tattoo',var:'Ex.: Mercado, Transporte',fix:'Ex.: Aluguel',rec:'Ex.: Cliente João'}[m]}" maxlength="40" autocomplete="off">
        ${names.length?`<div class="chips names" id="fNames">${names.slice(0,14).map(([n,c])=>`<button data-n="${esc(n)}"><i style="background:${c}"></i>${esc(n)}</button>`).join('')}</div>`:''}</div>
      ${m==='fix'?`<div class="fld two"><div><label>Dia do mês</label><input id="fDay" type="number" inputmode="numeric" min="1" max="31" value="${o.day||1}"></div><div><label>Desde</label><input id="fStart" type="month" value="${src?.start||today().slice(0,7)}"></div></div>`
        :`<div class="fld"><label>${m==='rec'?'Data prevista':'Data'}</label><input id="fDate" type="date" value="${o.date||''}"></div>`}
      ${m==='in'||m==='var'?`<div class="fld"><label>Observação</label><input id="fNote" value="${esc(o.note||'')}" placeholder="Opcional" maxlength="60"></div>`:''}
      ${profChips(o.pid)}${colorPicker(o.color)}
      ${m==='rec'&&id?`<button class="btn posb" id="fRecv">✓ Marcar como recebido</button>`:''}
      ${id?`<button class="danger-btn" id="fDel">Apagar</button>`:''}`);
    requestAnimationFrame(posSegs);bindAmts();bindColor(o);
    const keep=()=>{o.amount=parseNum($('fAmt').value);o.name=$('fName').value;if($('fDate'))o.date=$('fDate').value;if($('fDay'))o.day=+$('fDay').value;if($('fNote'))o.note=$('fNote').value};
    bindPid(Object.assign(o,{onPid:()=>{keep();o.color=null;draw()}}));
    $('fMode').onclick=e=>{const b=e.target.closest('[data-s]');if(!b||b.dataset.s===o.mode)return;buzz();keep();o.mode=b.dataset.s;o.color=null;draw()};
    if($('fNames'))$('fNames').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;buzz();$('fName').value=b.dataset.n;const nm=names.find(x=>x[0]===b.dataset.n);if(nm){o.color=nm[1];document.querySelectorAll('#fCols [data-col]').forEach(x=>x.classList.toggle('on',x.dataset.col===o.color))}};
    $('fX').onclick=()=>{sheetBack=null;closeSheet()};
    $('fOk').onclick=()=>{keep();if(!o.amount){$('fAmt').focus();$('fAmt').parentNode.parentNode.style.boxShadow='inset 0 0 0 2px var(--danger)';return}
      if(id&&o.mode!==o.orig&&!((o.orig==='in'||o.orig==='var')&&(o.mode==='in'||o.mode==='var')))detach([id]);
      if(id){const col={fix:'fixos',rec:'receber'}[o.orig]||'tx',i=S[col].findIndex(x=>x.id===id);if(i>-1)S[col].splice(i,1)}
      const nid=id||(o.mode[0]+uid());
      if(o.mode==='in'||o.mode==='var'){const c=getCat(o.pid,o.mode,o.name,o.color);c.color=o.color;
        S.tx.push({id:nid,pid:o.pid,type:o.mode,cat:c.id,amount:o.amount,date:o.date||today(),note:(o.note||'').trim(),ts:Date.now(),src:'manual'})}
      else if(o.mode==='fix')S.fixos.push({id:nid,pid:o.pid,name:o.name.trim()||'Conta fixa',amount:o.amount,day:Math.min(31,Math.max(1,o.day||1)),color:o.color,start:$('fStart')?.value||today().slice(0,7)});
      else S.receber.push({id:nid,pid:o.pid,name:o.name.trim()||'A receber',amount:o.amount,date:o.date||'',color:o.color});
      buzz();save();closeSheet();rerender();if(sheetBack){const f=sheetBack;sheetBack=null;setTimeout(f,420)}};
    if($('fRecv'))$('fRecv').onclick=()=>{closeSheet();receive(id)};
    if($('fDel'))$('fDel').onclick=e=>arm(e.currentTarget,'Toque de novo para apagar',()=>{closeSheet();delEntity(o.orig==='in'||o.orig==='var'?'tx':o.orig,id)});
    if(!id&&!o.amount)setTimeout(()=>$('fAmt')?.focus(),380);
  };draw();
}
let sheetBack=null;
function catSheet(kind,key){
  const r=range(),ids=pids();
  const cats=key.startsWith('c')&&catById(key)?[catById(key)]:S.cats.filter(c=>ids.includes(c.pid)&&c.kind+':'+norm(c.name)===key);
  if(!cats.length)return;const cids=cats.map(c=>c.id),c0=cats[0];
  const txs=S.tx.filter(t=>cids.includes(t.cat)&&t.date>=r.from&&t.date<=r.to).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
  const tot=txs.reduce((s,t)=>s+t.amount,0),o={color:c0.color};
  openSheet(`<div class="sh"><button id="cX">Fechar</button><b>${esc(c0.name)}</b><button class="pri" id="cOk">Salvar</button></div>
    <div class="qt">${kind==='in'?'Entradas':'Saídas variáveis'} · ${range().label} ${range().sub}<br><b style="font-size:22px;color:${kind==='in'?'var(--pos)':'var(--neg)'}">${kind==='in'?'+':'−'}${fmt(tot)}</b> · ${txs.length} lançamento${txs.length===1?'':'s'}</div>
    <div class="fld"><label>Nome da categoria</label><input id="cName" value="${esc(c0.name)}" maxlength="40"></div>
    ${colorPicker(c0.color)}
    <div class="lh" style="margin-top:14px"><b>Lançamentos</b></div>
    <div class="txl">${txs.map(t=>`<div class="row" data-act="tx" data-id="${t.id}"><div class="row-c"><div class="rt"><b>${relDay(t.date)==='hoje'?'Hoje':cap(relDay(t.date))}${t.note?' · '+esc(t.note):''}</b><small>${profBadge(t.pid)}${t.src==='chat'?'pelo chat':t.src==='rec'?'recebido':'manual'}</small></div><div class="rv"><b class="${kind==='in'?'pos':'neg'}">${fmt(t.amount)}</b></div></div></div>`).join('')||'<div class="empty">Nenhum lançamento neste período</div>'}
    <button class="addrow" id="cAdd"><i>${IC.plus}</i>Lançar em ${esc(c0.name)}</button></div>
    <button class="danger-btn" id="cDel">Apagar categoria e todos os lançamentos</button>`);
  bindColor(o);
  $('cX').onclick=closeSheet;
  $('cOk').onclick=()=>{const n=$('cName').value.trim();cats.forEach(c=>{if(n)c.name=n;c.color=o.color});save();closeSheet();rerender()};
  $('cAdd').onclick=()=>{closeSheet();setTimeout(()=>openForm(kind,null,{name:c0.name,pid:c0.pid}),300)};
  $('sheetBody').querySelector('.txl').addEventListener('click',e=>{const row=e.target.closest('.row[data-id]');if(!row)return;const t=S.tx.find(x=>x.id===row.dataset.id);if(!t)return;
    sheetBack=()=>catSheet(kind,key);closeSheet();setTimeout(()=>openForm(t.type,t.id),300)});
  $('cDel').onclick=e=>arm(e.currentTarget,'Toque de novo para apagar tudo',()=>{snapshot(`"${c0.name}" apagada`);detach(S.tx.filter(t=>cids.includes(t.cat)).map(t=>t.id));S.tx=S.tx.filter(t=>!cids.includes(t.cat));S.cats=S.cats.filter(c=>!cids.includes(c.id));save();closeSheet();rerender();toast()});
}
function metaForm(id){
  const src=id?S.metas.find(x=>x.id===id):null;const o={pid:src?.pid||targetPid(),color:src?.color||freeColor(S.metas)};
  openSheet(`<div class="sh"><button id="mX">Cancelar</button><b>${id?'Editar meta':'Nova meta'}</b><button class="pri" id="mOk">${id?'Salvar':'Criar'}</button></div>
    <div class="fld"><label>Nome</label><input id="mName" value="${esc(src?.name||'')}" placeholder="Ex.: Viagem, Reserva" maxlength="40"></div>
    ${amtField('mSaved','Já guardado',src?.saved,'<div class="chips" id="mChips"><button data-c="50">+50</button><button data-c="100">+100</button><button data-c="500">+500</button><button data-c="1000">+1.000</button></div>')}
    ${amtField('mTarget','Valor da meta',src?.target)}
    ${profChips(o.pid)}${colorPicker(o.color)}${id?'<button class="danger-btn" id="mDel">Apagar meta</button>':''}`);
  bindAmts();bindColor(o);bindPid(o);
  $('mChips').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;buzz();$('mSaved').value=fmtNum(parseNum($('mSaved').value)+ +b.dataset.c)};
  $('mX').onclick=closeSheet;
  $('mOk').onclick=()=>{const v={name:$('mName').value.trim()||'Meta',saved:parseNum($('mSaved').value),target:parseNum($('mTarget').value),color:o.color,pid:o.pid};
    if(src)Object.assign(src,v);else S.metas.push({id:'m'+uid(),...v});buzz();save();closeSheet();rerender()};
  if($('mDel'))$('mDel').onclick=e=>arm(e.currentTarget,'Toque de novo para apagar',()=>{closeSheet();delEntity('meta',id)});
  if(!id)setTimeout(()=>$('mName').focus(),380);
}
function addCurrent(){
  if(S.tab==='metas')return metaForm();
  if(S.tab==='cal')return openForm('var',null,{date:S.cal.day||today()});
  if(S.tab==='home'){const s=S.home.seg;return openForm(s==='in'?'in':s==='fixos'?'fix':s==='receber'?'rec':'var',null,{date:inPeriodNow()?today():range().from})}
  openForm('var')}
$('addTop').onclick=addCurrent;

/* ================= perfis ================= */
$('ppill').onclick=()=>profileSheet();
function profileSheet(){
  const r=range();
  const row=(p)=>{const a=agg(r.from,r.to,p?[p.id]:S.profiles.map(x=>x.id)),b=a.inT-a.outT,on=p?S.active===p.id:isAll();
    return`<div class="prow ${on?'on':''}" data-sp="${p?p.id:'all'}"><div class="pe" style="background:${p?`color-mix(in srgb,${p.color} 25%,transparent)`:'var(--f3)'}">${p?p.emoji:'∑'}</div>
     <div class="tt"><b>${p?esc(p.name):'Todos os perfis'}</b><small>Saldo ${r.label.toLowerCase()}: <span style="color:${b<0?'var(--neg)':'var(--pos)'}">${fmt(b)}</span></small></div>
     ${p?`<button class="ed" data-pe="${p.id}" aria-label="Editar">${IC.edit}</button>`:''}<span class="ck">${IC.chk}</span></div>`};
  openSheet(`<div class="sh"><span class="sp"></span><b>Perfis</b><button class="pri" id="pX">OK</button></div>
    <div class="plist">${S.profiles.map(row).join('')}</div>${multi()?`<div class="plist">${row(null)}</div>`:''}
    <button class="btn acc" id="pNew">+ Novo perfil</button>
    <p class="note" style="text-align:center;margin-top:12px">Separe suas finanças pessoais das de cada negócio. "Todos os perfis" soma tudo para você comparar.</p>`);
  $('pX').onclick=closeSheet;$('pNew').onclick=()=>profileForm();
  $('sheetBody').onclick=e=>{const ed=e.target.closest('[data-pe]');if(ed){e.stopPropagation();profileForm(ed.dataset.pe);return}
    const r=e.target.closest('[data-sp]');if(!r)return;buzz();S.active=r.dataset.sp;S.filter=null;comp.pid=null;save();closeSheet();renderView()};
}
function profileForm(id){
  const p=id?prof(id):null,o={emoji:p?.emoji||'🏢',color:p?.color||freeColor(S.profiles)};
  openSheet(`<div class="sh"><button id="pfX">Voltar</button><b>${p?'Editar perfil':'Novo perfil'}</b><button class="pri" id="pfOk">${p?'Salvar':'Criar'}</button></div>
    <div class="fld"><label>Nome</label><input id="pfName" value="${esc(p?.name||'')}" placeholder="Ex.: Estúdio, Loja, Casa" maxlength="24"></div>
    <div class="fld"><label>Ícone</label><div class="emojis" id="pfE">${EMOJIS.map(x=>`<button data-e="${x}" class="${x===o.emoji?'on':''}">${x}</button>`).join('')}</div></div>
    ${colorPicker(o.color)}
    ${p&&multi()?'<button class="danger-btn" id="pfDel">Apagar perfil e todos os dados dele</button>':''}`);
  bindColor(o);
  $('pfE').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;buzz();o.emoji=b.dataset.e;$('pfE').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
  $('pfX').onclick=()=>profileSheet();
  $('sheetBody').onclick=null;
  $('pfOk').onclick=()=>{const n=$('pfName').value.trim()||'Perfil';if(p)Object.assign(p,{name:n,emoji:o.emoji,color:o.color});else{const np={id:'p'+uid(),name:n,emoji:o.emoji,color:o.color};S.profiles.push(np);S.active=np.id}
    save();renderView();profileSheet()};
  if($('pfDel'))$('pfDel').onclick=e=>arm(e.currentTarget,'Toque de novo — isso apaga tudo dele',()=>{snapshot(`Perfil "${p.name}" apagado`);
    detach([...S.tx,...S.fixos,...S.metas].filter(x=>x.pid===id).map(x=>x.id));S.profiles=S.profiles.filter(x=>x.id!==id);['cats','tx','fixos','receber','metas'].forEach(k=>S[k]=S[k].filter(x=>x.pid!==id));
    if(S.active===id||!multi())S.active=S.profiles[0].id;save();closeSheet();renderView();toast()});
  if(!p)setTimeout(()=>$('pfName').focus(),380);
}

/* ================= CHAT ================= */
const KINDS={in:{cls:'k-in',label:'Entrada',icon:'↓',sign:'+'},var:{cls:'k-out',label:'Saída',icon:'↑',sign:'−'},fix:{cls:'k-out',label:'Custo fixo',icon:'↻',sign:'−'},
  rec:{cls:'k-rec',label:'A receber',icon:'◷',sign:''},meta_save:{cls:'k-meta',label:'Guardado',icon:'◎',sign:'+'},meta_set:{cls:'k-meta',label:'Meta',icon:'◎',sign:''}};
const CYCLE=['var','in','fix','rec','meta_save'];
const RX={
  rec:/\b(a receber|vou receber|vai cair|vao me pagar|vai me pagar|me deve|me devem|deve me|devendo|cobrar|receber)\b/,
  metaSave:/\b(guardei|guardar|guardando|economizei|poupei|reservei|juntei|apliquei)\b/,
  metaSet:/\bmeta\b/,
  inn:/\b(recebi|ganhei|entrou|entrada|entradas|caiu|vendi|faturei|lucrei|me pagou|me pagaram|pagaram|deposito|recebido|recebimento|salario|freela|comissao|reembolso|estorno|rendimento)\b/,
  vari:/\b(variavel|variaveis|avulso)\b/,
  fixWord:/\b(fixo|fixa|fixos|fixas|mensal|mensalidade|todo mes|todo dia \d{1,2})\b/,
  fix:/\b(aluguel|condominio|internet|luz|energia|agua|plano|assinatura|netflix|spotify|financiamento|prestacao|academia|faculdade|escola|seguro|iptu|ipva|consorcio|streaming)\b/,
};
const STOP=new Set('de do da dos das no na nos nas em com pra pro pras pros para o a os as um uma uns umas e que eu me meu minha meus minhas hoje ontem anteontem agora reais real rs r valor foi mais esse essa este esta isso mes vou vai ja la so tambem por pelo pela ao aos dia dias amanha semana proxima vem pago paga mil k todo ai aqui pix cartao credito debito dinheiro conta contas minha seu sua num numa uns gastos'.split(' '));
const KW=new Set('recebi ganhei entrou entrada entradas caiu vendi faturei lucrei pagou pagaram deposito recebido recebimento receber deve devem devendo cobrar guardei guardar guardando economizei poupei reservei juntei apliquei meta fixo fixa fixos fixas mensal gastei gasto paguei comprei saiu despesa pagar torrei variavel variaveis saida saidas cair avulso estorno'.split(' '));
const DICT_VAR={'Transporte':['uber','99','taxi','onibus','metro','gasolina','combustivel','estacionamento','pedagio','posto','passagem','trem','moto','oficina','etanol'],
  'Alimentação':['ifood','restaurante','lanche','almoco','janta','jantar','pizza','hamburguer','cafe','padaria','pao','acai','sorvete','cerveja','marmita','rappi','delivery','comida','salgado','churrasco','sushi','bar'],
  'Mercado':['mercado','supermercado','feira','atacadao','hortifruti','acougue'],
  'Saúde':['farmacia','remedio','medico','consulta','exame','dentista','hospital','terapia','psicologo'],
  'Lazer':['cinema','show','festa','balada','passeio','jogo','game','ingresso','role','viagem'],
  'Compras':['roupa','roupas','tenis','sapato','shopping','loja','presente','amazon','shopee','magalu','eletronico','celular'],
  'Casa':['gas','reforma','movel','moveis','limpeza','ferramenta','conserto','manutencao'],
  'Beleza':['cabelo','barbeiro','barbearia','salao','manicure','unha','estetica','perfume','maquiagem'],
  'Pets':['pet','racao','veterinario','petshop','cachorro','gato'],
  'Educação':['curso','livro','livros','apostila','aula']};
const DICT_IN={'Salário':['salario','holerite'],'Vendas':['venda','vendi','vendas'],'Freelance':['freela','freelance','bico','job'],'Reembolso':['reembolso','estorno','devolucao'],'Rendimentos':['rendimento','rendimentos','juros','dividendos','cdb','poupanca']};

function parseAmount(t){
  const re=/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(\s*(?:mil\b|k\b))?/g;let m;
  while((m=re.exec(t))){let s=m[1],n;
    if(s.includes(','))n=parseFloat(s.replace(/\./g,'').replace(',','.'));else if(/^\d{1,3}(\.\d{3})+$/.test(s))n=parseFloat(s.replace(/\./g,''));else n=parseFloat(s);
    if(m[2])n*=1000;if(n>0)return{n:Math.round(n*100)/100,raw:m[0]}}return null}
function classify(t){
  const s=t.trim();
  if(/^\+/.test(s))return'in';
  if(/^[-−]/.test(s))return RX.fixWord.test(s)?'fix':'var';
  if(RX.rec.test(s))return'rec';
  if(RX.metaSave.test(s))return'meta_save';
  if(RX.metaSet.test(s))return'meta_set';
  if(RX.inn.test(s))return'in';
  if(RX.vari.test(s))return'var';
  if(RX.fixWord.test(s)||RX.fix.test(s))return'fix';
  return'var'}
function parseMsg(text,ov={}){
  const orig=String(text).trim();let t=' '+norm(orig).replace(/\s+/g,' ')+' ';
  let pid=ov.pid||null,pw=[];
  for(const p of S.profiles){const pn=norm(p.name);if(pn&&new RegExp('(^|[\\s#@])'+escRe(pn)+'(?=[\\s,.!?]|$)').test(t)){pw=pn.split(' ');if(!pid&&multi())pid=p.id;break}}
  pid=pid||comp.pid||targetPid();
  let date=null,day=null,dm=t.match(/\bdia\s+(\d{1,2})(?:\/(\d{1,2}))?\b/)||t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/);
  if(dm&&+dm[1]>=1&&+dm[1]<=31){day=+dm[1];t=t.replace(dm[0],' ');const now=new Date();const mo=dm[2]?+dm[2]-1:now.getMonth();date={y:now.getFullYear(),m:mo,d:day,explicitMonth:!!dm[2]}}
  else if(/\banteontem\b/.test(t))date=iso(addD(new Date(),-2));
  else if(/\bontem\b/.test(t))date=iso(addD(new Date(),-1));
  else if(/\bamanha\b/.test(t))date=iso(addD(new Date(),1));
  else if(/\b(semana que vem|proxima semana)\b/.test(t))date=iso(addD(new Date(),7));
  else if(/\b(mes que vem|proximo mes)\b/.test(t))date=iso(new Date(new Date().getFullYear(),new Date().getMonth()+1,10));
  const am=ov.amount?{n:ov.amount}:parseAmount(t);
  if(!am)return{err:'noamount'};
  let kind=ov.kind||classify(t);
  if(!ov.kind&&ov.sign==='in')kind='in';else if(!ov.kind&&ov.sign==='out')kind=kind==='fix'?'fix':'var';
  if(date&&typeof date==='object'){let dt=new Date(date.y,date.m,Math.min(date.d,mlen(date.y,date.m)));
    if(kind==='rec'&&!date.explicitMonth&&iso(dt)<today())dt=new Date(date.y,date.m+1,Math.min(date.d,mlen(date.y,date.m+1)));date=iso(dt)}
  const words=[];
  orig.replace(/\bdia\s+\d{1,2}(\/\d{1,2})?\b/gi,' ').split(/\s+/).forEach(tok=>{const c=tok.replace(/[^\p{L}\p{N}]/gu,'');if(!c||/\d/.test(c))return;const n=norm(c);
    if(STOP.has(n)||KW.has(n)||pw.includes(n))return;if(n.length<2)return;words.push(c)});
  const cand=words.join(' ').slice(0,40),ncand=norm(cand);
  if(kind==='var'&&!ov.kind&&!RX.vari.test(t)&&ncand&&S.fixos.some(f=>f.pid===pid&&norm(f.name)===ncand))kind='fix';
  const P={kind,pid,amount:am.n,date:typeof date==='string'?date:null,day,cand,note:''};
  if(kind==='in'||kind==='var'){
    if(ov.cat){P.cat=ov.cat;P.note=ov.note??''}
    else{const ex=S.cats.filter(c=>c.pid===pid&&c.kind===kind);
      let hit=ncand&&(ex.find(c=>norm(c.name)===ncand)||ex.find(c=>words.some(w=>norm(w).length>=3&&norm(c.name).split(' ').includes(norm(w)))));
      if(hit){P.cat=hit.name;P.note=norm(hit.name)===ncand?'':cand.toLowerCase()}
      else{const dict=kind==='in'?DICT_IN:DICT_VAR,toks=t.split(/[\s,.!?]+/);let dn=null;
        for(const[k,ws]of Object.entries(dict))if(toks.some(w=>ws.includes(w))){dn=k;break}
        const exDn=dn&&ex.find(c=>norm(c.name)===norm(dn));
        if(dn){P.cat=exDn?exDn.name:dn;P.note=ncand&&ncand!==norm(dn)?cand.toLowerCase():''}
        else P.cat=cand?cap(cand):(kind==='in'?'Outras entradas':'Diversos')}}
    P.date=P.date||ov.date||today()}
  else if(kind==='fix'){P.name=ov.cat||(cand?cap(cand):'Conta fixa');P.day=day||+(ov.date||today()).slice(8)}
  else if(kind==='rec'){P.name=ov.cat||(cand?cap(cand):'A receber');P.date=P.date||ov.date||iso(addD(new Date(),7))}
  else P.name=ov.cat||(cand?cap(cand):kind==='meta_save'?'Reserva':'Nova meta');
  if(ov.date&&(kind==='in'||kind==='var'||kind==='rec'))P.date=ov.date;
  return P}