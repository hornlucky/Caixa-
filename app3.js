"use strict";


function applyP(P){
  const e={kind:P.kind,pid:P.pid,amount:P.amount},bots=[];
  if(P.kind==='in'||P.kind==='var'){
    const had=S.cats.find(c=>c.pid===P.pid&&c.kind===P.kind&&norm(c.name)===norm(P.cat));const c=getCat(P.pid,P.kind,P.cat);
    const tx={id:'t'+uid(),pid:P.pid,type:P.kind,cat:c.id,amount:P.amount,date:P.date,note:P.note||'',ts:Date.now(),src:'chat'};S.tx.push(tx);
    Object.assign(e,{t:'tx',id:tx.id,cat:c.id,newCat:!had,name:c.name,note:tx.note,date:tx.date});
    if(P.kind==='in'&&P.cand){const r=S.receber.find(r=>r.pid===P.pid&&(norm(r.name)===norm(P.cand)||norm(r.name)===norm(c.name)));
      if(r){e.recv={item:{...r},idx:S.receber.indexOf(r)};if(P.amount>=r.amount-0.009){S.receber.splice(e.recv.idx,1);bots.push(`✓ Tirei <b>${esc(r.name)}</b> da lista de a receber.`)}
        else{r.amount=Math.round((r.amount-P.amount)*100)/100;bots.push(`✓ Abati de <b>${esc(r.name)}</b>. Ainda falta receber ${fmt(r.amount)}.`)}}}}
  else if(P.kind==='fix'){
    const f=S.fixos.find(f=>f.pid===P.pid&&norm(f.name)===norm(P.name));
    if(f){e.t='fix';e.id=f.id;e.name=f.name;e.day=f.day;
      if(Math.abs(f.amount-P.amount)>0.009){e.prev=f.amount;f.amount=P.amount;bots.push(`Atualizei <b>${esc(f.name)}</b> de ${fmt(e.prev)} para ${fmt(P.amount)} por mês.`)}
      else{e.same=true;bots.push(`<b>${esc(f.name)}</b> já está nos custos fixos (${fmt(f.amount)} todo dia ${f.day}), então não somei de novo.`)}}
    else{const nf={id:'f'+uid(),pid:P.pid,name:P.name,amount:P.amount,day:Math.min(31,Math.max(1,P.day||1)),color:freeColor(S.fixos.filter(x=>x.pid===P.pid)),start:today().slice(0,7)};
      S.fixos.push(nf);Object.assign(e,{t:'fix',id:nf.id,created:true,name:nf.name,day:nf.day})}}
  else if(P.kind==='rec'){const r={id:'r'+uid(),pid:P.pid,name:P.name,amount:P.amount,date:P.date,color:freeColor(S.receber)};S.receber.push(r);Object.assign(e,{t:'rec',id:r.id,name:r.name,date:r.date})}
  else{let m=S.metas.find(m=>m.pid===P.pid&&norm(m.name)===norm(P.name))||(P.cand.length>=3?S.metas.find(m=>m.pid===P.pid&&norm(m.name).includes(norm(P.cand))):null);
    if(!m){m={id:'m'+uid(),pid:P.pid,name:P.name,saved:0,target:0,color:freeColor(S.metas)};S.metas.push(m);e.created=true}
    Object.assign(e,{t:'meta',id:m.id,name:m.name});
    if(P.kind==='meta_save'){m.saved=Math.round((m.saved+P.amount)*100)/100;if(m.target&&m.saved>=m.target)bots.push(`🎉 Meta <b>${esc(m.name)}</b> atingida!`);else if(m.target)bots.push(`Faltam ${fmt(m.target-m.saved)} para <b>${esc(m.name)}</b> (${fP(metaPct(m))}).`);else bots.push(`Guardado em <b>${esc(m.name)}</b>. Quer definir o valor? Escreva "meta ${esc(m.name.toLowerCase())} 5000".`)}
    else{e.prevTarget=m.target;m.target=P.amount}}
  return{e,bots}}
function revert(e){"use strict";
  if(!e||!e.t)return;
  if(e.t==='tx'){const i=S.tx.findIndex(x=>x.id===e.id);if(i>-1)S.tx.splice(i,1);
    if(e.newCat&&!S.tx.some(t=>t.cat===e.cat))S.cats=S.cats.filter(c=>c.id!==e.cat);
    if(e.recv){const j=S.receber.findIndex(x=>x.id===e.recv.item.id);if(j>-1)S.receber[j].amount=e.recv.item.amount;else S.receber.splice(Math.min(e.recv.idx,S.receber.length),0,e.recv.item)}}
  else if(e.t==='fix'){const i=S.fixos.findIndex(x=>x.id===e.id);if(i>-1){if(e.created)S.fixos.splice(i,1);else if(e.prev!=null)S.fixos[i].amount=e.prev}}
  else if(e.t==='rec'){S.receber=S.receber.filter(x=>x.id!==e.id)}
  else if(e.t==='meta'){const m=S.metas.find(x=>x.id===e.id);if(m){if(e.kind==='meta_save')m.saved=Math.max(0,Math.round((m.saved-e.amount)*100)/100);else m.target=e.prevTarget||0;
    if(e.created&&!m.saved&&!m.target)S.metas=S.metas.filter(x=>x.id!==e.id)}}}

/* --- render chat --- */
const comp={kind:null,pid:null,sign:null};
const hm=ts=>new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
function dayLbl(ts){const d=new Date(ts),k=iso(d);if(k===today())return'Hoje';if(k===iso(addD(new Date(),-1)))return'Ontem';return d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'})}
const LEG={in:['k-in','Entrada','↓','+'],fixos:['k-out','Custo fixo','↻','−'],variaveis:['k-out','Saída','↑','−'],receber:['k-rec','A receber','◷',''],meta_save:['k-meta','Guardado','◎','+'],meta_set:['k-meta','Meta','◎','']};
function resLine(m){
  if(m.legacy){const L=LEG[m.eff.kind]||LEG.variaveis;return{cls:L[0],html:`<span>${L[2]} ${L[1]} · ${esc(m.eff.name||'')}</span><b>${L[3]}${fmt(m.eff.amt||0)}</b>`}}
  if(m.err)return{cls:'k-err',html:'<span>⚠︎ Faltou o valor</span><b>toque p/ ajuda</b>'};
  if(m.cmd)return{cls:'k-cmd',html:''};
  const e=m.eff;if(!e)return{cls:'',html:''};const K=KINDS[e.kind];
  let det=esc(e.name||'');if(e.note)det+=` · ${esc(e.note)}`;
  if(e.t==='tx'&&e.date&&e.date!==iso(new Date(m.ts)))det+=` · ${relDay(e.date)}`;
  if(e.t==='fix')det+=` · dia ${e.day}`;if(e.t==='rec'&&e.date)det+=` · ${ddmm(e.date)}`;
  const pe=multi()?(prof(e.pid)?.emoji||'')+' ':'';
  return{cls:K.cls,html:`<span>${pe}${K.icon} ${K.label} · ${det}</span><b>${e.same?'já lançado':K.sign+fmt(e.amount)}</b>`}}
function msgHTML(m,prev,anim=true){
  const cont=prev&&prev.role===m.role&&m.ts-prev.ts<180000&&dayLbl(prev.ts)===dayLbl(m.ts)?' cont':'',st=anim?'':'style="animation:none"';
  if(m.role==='bot')return`<div class="msg bot${cont}" data-mid="${m.id}" ${st}><div class="bub">${m.html}</div></div>`;
  const R=resLine(m);
  return`<div class="msg me ${R.cls}${m.undone?' undone':''}${cont}" data-mid="${m.id}" ${st}><div class="bub"><span class="tx">${esc(m.text)}</span>${R.html?`<div class="res">${R.html}</div>`:''}</div><time>${m.undone?'desfeito · ':''}${hm(m.ts)}</time></div>`}
function renderChat(dir){
  $('view').innerHTML=`<div class="view${dir}"><div class="strip"><button class="pillx" id="pProf">${isAll()?'∑ Todos':esc(prof(S.active).emoji+' '+prof(S.active).name)}</button><button class="pillx" id="pPerB">📅 <b id="pPer"></b></button><div class="pillx pos" id="pBalW">Saldo <b id="pBal"></b></div></div><div class="msgs" id="msgs"></div></div>`;
  $('pProf').onclick=profileSheet;$('pPerB').onclick=()=>go('home');
  renderMsgs();requestAnimationFrame(()=>scrollEnd(false));livePreview();
}
function renderMsgs(){
  const box=$('msgs');if(!box)return;let html='',last='',prev=null;
  if(!S.chat.length)html=msgHTML({role:'bot',id:'w',html:welcome()},null,true);
  const L=S.chat.slice(-300);
  L.forEach(m=>{const dl=dayLbl(m.ts);if(dl!==last){html+=`<div class="day">${dl}</div>`;last=dl;prev=null}html+=msgHTML(m,prev,false);prev=m});
  box.innerHTML=html;updSugs()}
function welcome(){return`Oi! 👋 Me conta o que entrou ou saiu, do seu jeito, e eu lanço no app.
  <div class="ex">${['gastei 45 no mercado','recebi 1500 da transportadora','aluguel 1200 fixo dia 5','uber 25 ontem','vou receber 300 do João dia 20','guardei 200 na viagem'].map(s=>`<button data-try="${s}">${s}</button>`).join('')}</div>
  <p class="note" style="margin-top:10px">🟢 entrou · 🔴 saiu · 🔵 a receber · 🟣 metas. Antes de enviar, toque na etiqueta colorida para trocar o tipo. ${multi()?`Para lançar em outro perfil, cite o nome: "${esc(S.profiles[1]?.name.toLowerCase()||'empresa')} vendi 300".`:''} Digite <b>saldo</b>, <b>desfazer</b> ou <b>ajuda</b> quando quiser.</p>`}
let scrollRaf=0;function scrollEnd(smooth=false){cancelAnimationFrame(scrollRaf);scrollRaf=requestAnimationFrame(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:smooth&&!document.body.classList.contains('kb')?'smooth':'auto'}))}
function appendMsg(m){const box=$('msgs');if(!box)return;
  box.querySelector('[data-mid="w"]')?.remove();
  const prev=S.chat[S.chat.indexOf(m)-1];const dl=dayLbl(m.ts),days=box.querySelectorAll('.day');
  if(!days.length||days[days.length-1].textContent!==dl)box.insertAdjacentHTML('beforeend',`<div class="day">${dl}</div>`);
  box.insertAdjacentHTML('beforeend',msgHTML(m,prev&&dayLbl(prev.ts)===dl?prev:null));requestAnimationFrame(()=>scrollEnd())}
function replaceMsg(m){const el=document.querySelector(`.msg[data-mid="${m.id}"]`);if(!el)return;const i=S.chat.indexOf(m);el.outerHTML=msgHTML(m,S.chat[i-1]);}
let botQ=Promise.resolve();
function botSay(html,delay=320){botQ=botQ.then(()=>new Promise(res=>{
  const box=$('msgs');const tid='ty'+uid();
  if(box&&S.tab==='chat'){box.insertAdjacentHTML('beforeend',`<div class="msg bot" id="${tid}"><div class="bub"><div class="typing"><i></i><i></i><i></i></div></div></div>`);scrollEnd()}
  setTimeout(()=>{$(tid)?.remove();const m={id:uid(),role:'bot',html,ts:Date.now()};S.chat.push(m);save();if(S.tab==='chat')appendMsg(m);res()},delay)}))}
function summaryHTML(){const{r,a}=curAgg(),rec=pendingRec().reduce((s,x)=>s+x.amount,0);
  return`Resumo · ${r.label} ${r.sub}${isAll()?' · todos os perfis':multi()?' · '+esc(prof(S.active).name):''}<div class="sum"><span>Entradas</span><b style="color:var(--pos)">${fmt(a.inT)}</b><span>Custos fixos</span><b style="color:var(--neg)">${fmt(a.fixT)}</b>
  <span>Variáveis</span><b style="color:var(--neg)">${fmt(a.varT)}</b><span>Saldo</span><b>${fmt(a.inT-a.outT)}</b><span>A receber</span><b style="color:#60a5fa">${fmt(rec)}</b></div>
  ${a.varC[0]?`<p class="note">Maior gasto variável: ${esc(a.varC[0].name)} (${fmt(a.varC[0].total)})</p>`:''}`}
function helpHTML(){return`Escreva com um valor, do seu jeito:
  <ul><li><b style="color:var(--neg)">gastei 30 no uber</b> → saída (Transporte)</li><li><b style="color:var(--neg)">internet 120 fixo dia 10</b> → custo fixo mensal</li>
  <li><b style="color:var(--pos)">recebi 800 de tattoo</b> → entrada</li><li><b style="color:var(--neg)">mercado 230 ontem</b> → com data</li>
  <li><b style="color:#60a5fa">vou receber 300 do João dia 20</b></li><li><b style="color:#c084fc">guardei 200 na viagem</b> · <b style="color:#c084fc">meta carro 20 mil</b></li></ul>
  <p class="note">Vários de uma vez: "uber 20, mercado 80". Comece com + ou − para forçar entrada ou saída.${multi()?` Cite o perfil para lançar nele: "${esc(S.profiles.map(p=>p.name.toLowerCase()).join('", "'))}".`:''} Toque numa mensagem para corrigir.</p>`}

let lastSent={t:'',at:0};
function send(raw){
  const text=String(raw||'').trim();if(!text)return;
  if(text===lastSent.t&&Date.now()-lastSent.at<600)return;lastSent={t:text,at:Date.now()};
  const t=norm(text),forced=comp.kind,sign=comp.sign;comp.kind=null;setSign(null);
  $('cin').value='';$('cin').style.height='';pvSig='';livePreview();
  const cmd=c=>{const m={id:uid(),role:'me',text,ts:Date.now(),cmd:true};S.chat.push(m);save();appendMsg(m);c()};
  if(/^(ajuda|help|\?|como funciona|exemplos?)$/.test(t))return cmd(()=>botSay(helpHTML()));
  if(/^(saldo|resumo|quanto (eu )?tenho|como (eu )?estou|extrato|total)\??$/.test(t))return cmd(()=>botSay(summaryHTML()));
  if(/^(recuperar|restaurar lancamentos)$/.test(t))return cmd(()=>{snapshot('Lançamentos recuperados');const n=rebuildFromChat();save();renderSummary();botSay(n?`Recuperei <b>${n}</b> lançamento${n>1?'s':''} a partir do histórico do chat.`:'Tudo o que está no chat já está nas listas.')});
  if(/^(desfazer|desfaz|cancelar|apagar ultimo|undo)$/.test(t))return cmd(()=>{const m=[...S.chat].reverse().find(x=>x.role==='me'&&x.eff&&!x.undone&&!x.legacy);
    if(!m)return botSay('Não há lançamento para desfazer.');revert(m.eff);m.undone=true;save();replaceMsg(m);renderSummary();botSay(`Desfeito: "${esc(m.text)}".`)});
  const parts=text.split(/\s*[;\n]\s*|,\s+(?=[^,]*\d)|\s+e\s+(?=[^\d]*\d)/).map(s=>s.trim()).filter(Boolean);
  const many=parts.length>1&&parts.every(p=>/\d/.test(p));
  (many?parts:[text]).forEach((p,i)=>i?setTimeout(()=>sendOne(p,null,sign),i*120):sendOne(p,forced,sign));
}
function sendOne(text,forced,sign){
  buzz();const before=alertState(curAgg().a)?.lvl||null;
  const P=parseMsg(text,{kind:forced||undefined,sign}),m={id:uid(),role:'me',text,ts:Date.now(),sign:sign||undefined};
  if(P.err){m.err=true;S.chat.push(m);save();appendMsg(m);botSay('Não achei um valor nessa mensagem. Tente algo como <b>"pão 8"</b> ou <b>"gastei 30 no uber"</b>.<div class="ex"><button data-try="ajuda">Ver exemplos</button></div>');return}
  const{e,bots}=applyP(P);m.eff=e;m.pid=P.pid;S.chat.push(m);save();appendMsg(m);requestAnimationFrame(renderSummary);
  bots.forEach(b=>botSay(b));
  if(e.t==='tx'&&e.date){const r=range();if((e.date<r.from||e.date>r.to)&&Date.now()-(window._oop||0)>6e5){window._oop=Date.now();botSay(`Lancei em ${ddmm(e.date)}. O período que você está vendo é ${r.label} ${r.sub}. <div class="ex"><button data-gonow>Ir para hoje</button></div>`)}}
  const a=alertState(curAgg().a);if(a&&a.lvl!==before&&(P.kind==='var'||P.kind==='fix'))botSay(`<b style="color:${a.lvl==='danger'?'var(--danger)':'var(--warn)'}">⚠︎ ${esc(a.t)}</b><p class="note" style="margin-top:4px">${esc(a.p)}</p>`,650);
}
function autosize(){const c=$('cin');c.style.height='auto';c.style.height=Math.min(120,c.scrollHeight)+'px'}
function updSugs(){$('sugs').classList.toggle('hide',!!$('cin').value||S.chat.filter(m=>m.role==='me').length>=4)}
let pvSig='',pvRaf=0;
function livePreview(){cancelAnimationFrame(pvRaf);pvRaf=requestAnimationFrame(livePreviewNow)}
function setSign(sg){comp.sign=sg;$('composer').dataset.sign=sg||'';$('sgIn').classList.toggle('on',sg==='in');$('sgOut').classList.toggle('on',sg==='out');
  $('signhint').textContent=sg==='in'?'＋ Entrada: quanto entrou e de quê?':sg==='out'?'− Saída: quanto saiu e com quê?':'';
  $('cin').placeholder=sg==='in'?'Ex.: 500 tattoo':sg==='out'?'Ex.: 40 uber':'Ex.: gastei 30 no uber'}
function livePreviewNow(){
  const v=$('cin').value.trim(),pv=$('pv'),sb=$('send');
  const sig=v+'|'+comp.kind+'|'+comp.pid+'|'+comp.sign;if(sig===pvSig)return;pvSig=sig;
  sb.className='send';
  if(!v){pv.classList.remove('on');pv.innerHTML='';comp.kind=null;updSugs();if(comp.sign)sb.classList.add(comp.sign==='in'?'in':'var');return}
  sb.classList.add('on');updSugs();
  if(/^(ajuda|saldo|resumo|desfazer|help|\?)$/i.test(norm(v))){pv.classList.remove('on');return}
  const P=parseMsg(v,{kind:comp.kind||undefined,sign:comp.sign});
  if(P.err){pv.innerHTML='<span class="warn">⚠︎ Falta o valor</span>';pv.classList.add('on');return}
  const K=KINDS[P.kind];sb.classList.add(P.kind);
  const nm=P.kind==='in'||P.kind==='var'?P.cat:P.name,dt=P.kind==='fix'?`dia ${P.day}`:P.date&&P.date!==today()?relDay(P.date):'';
  pv.innerHTML=`<button class="kind ${P.kind}" id="pvK">${K.icon} ${K.label} ${IC.cyc}</button><span>${esc(nm)}</span>${P.note?`<span style="color:var(--muted)">${esc(P.note)}</span>`:''}${dt?`<span>📅 ${dt}</span>`:''}
    ${multi()?`<button id="pvP">${prof(P.pid)?.emoji} ${esc(prof(P.pid)?.name)}</button>`:''}<span class="amt">${K.sign}${fmt(P.amount)}</span>`;
  pv.classList.add('on');
  $('pvK').onclick=()=>{buzz();const cur=P.kind==='meta_set'?'meta_save':P.kind;comp.kind=CYCLE[(CYCLE.indexOf(cur)+1)%CYCLE.length];livePreview();$('cin').focus()};
  if($('pvP'))$('pvP').onclick=()=>{buzz();const i=S.profiles.findIndex(p=>p.id===P.pid);comp.pid=S.profiles[(i+1)%S.profiles.length].id;livePreview();$('cin').focus()};
}
$('cin').addEventListener('input',()=>{autosize();if(!$('cin').value.trim())comp.kind=null;livePreview()});
['sgIn','sgOut'].forEach(id=>$(id).onclick=()=>{buzz();const sg=id==='sgIn'?'in':'out';setSign(comp.sign===sg?null:sg);comp.kind=null;pvSig='';livePreview();$('cin').focus()});
$('cin').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send($('cin').value)}});
['send','pv','sugs','sgIn','sgOut'].forEach(id=>$(id).addEventListener('pointerdown',e=>{if(document.activeElement===$('cin'))e.preventDefault()}));
$('send').onclick=()=>send($('cin').value);
$('sugs').onclick=e=>{const b=e.target.closest('[data-s]');if(b){$('cin').value=b.dataset.s;autosize();livePreview();$('cin').focus()}};
document.addEventListener('click',e=>{
  const tr=e.target.closest('[data-try]');if(tr){send(tr.dataset.try);return}
  if(e.target.closest('[data-gonow]')){S.period.anchor=today();save();renderSummary();return}
  const me=e.target.closest('.msg.me');if(me&&S.tab==='chat')msgActions(me.dataset.mid)});
function msgActions(mid){
  const m=S.chat.find(x=>x.id===mid);if(!m)return;
  if(m.err){$('cin').value=m.text+' ';autosize();livePreview();$('cin').focus();return}
  if(m.cmd)return;
  if(m.legacy){openSheet(`<div class="sh"><button id="xC">Fechar</button><b>Lançamento antigo</b><span class="sp"></span></div><div class="qt">“${esc(m.text)}”<br>Esse lançamento veio da versão anterior do app. Para mudar, edite pela tela Resumo.</div>`);$('xC').onclick=closeSheet;return}
  buzz();const e=m.eff,K=KINDS[e.kind];
  const opts=[['var','Saída','var(--neg)'],['in','Entrada','var(--pos)'],['fix','Custo fixo','#60a5fa'],['rec','A receber','var(--blue)'],['meta_save','Meta (guardei)','var(--purple)']];
  const curName=e.name||'';
  openSheet(`<div class="sh"><button id="xC">Fechar</button><b>Lançamento</b><button class="pri ${m.undone?'hidden':''}" id="mSave">Salvar</button></div>
    <div class="qt">“${esc(m.text)}”<br><b>${m.undone?'Desfeito':`${K.label} · ${esc(curName)} · ${fmt(e.amount)}`}</b></div>
    ${m.undone?`<button class="btn acc" id="redo">Lançar de novo</button><button class="danger-btn" id="rm">Remover do chat</button>`:`
    <div class="fld"><label>Tipo</label><div class="kinds" style="margin-top:6px">${opts.map(([k,l,c])=>`<button data-k="${k}" class="${k===(e.kind==='meta_set'?'meta_save':e.kind)?'on':''}"><i style="background:${c}"></i>${l}</button>`).join('')}</div></div>
    ${amtField('aAmt','Valor',e.amount)}
    <div class="fld"><label>${e.t==='tx'?'Categoria':'Nome'}</label><input id="aName" value="${esc(curName)}" maxlength="40"></div>
    ${e.t==='tx'||e.t==='rec'?`<div class="fld"><label>Data</label><input type="date" id="aDate" value="${e.date||today()}"></div>`:''}
    ${profChips(e.pid)}
    <button class="danger-btn" id="undoMsg">Desfazer lançamento</button>`}`);
  $('xC').onclick=closeSheet;
  const o={pid:e.pid,kind:e.kind==='meta_set'?'meta_save':e.kind};bindPid(o);bindAmts();
  document.querySelectorAll('.kinds [data-k]').forEach(b=>b.onclick=()=>{buzz();o.kind=b.dataset.k;document.querySelectorAll('.kinds [data-k]').forEach(x=>x.classList.toggle('on',x===b))});
  const redo=ov=>{revert(m.eff);const P=parseMsg(m.text,{sign:m.sign,...ov});if(P.err){m.undone=true;save();return}const r=applyP(P);m.eff=r.e;m.undone=false;m.pid=P.pid;save();closeSheet();replaceMsg(m);renderSummary();buzz();r.bots.forEach(b=>botSay(b))};
  if($('mSave'))$('mSave').onclick=()=>{const nm=$('aName').value.trim(),kindChanged=o.kind!==(e.kind==='meta_set'?'meta_save':e.kind);
    const ov={kind:o.kind==='meta_save'&&e.kind==='meta_set'?'meta_set':o.kind,pid:o.pid,amount:parseNum($('aAmt').value)||e.amount,date:$('aDate')?.value||undefined};
    if(nm&&(!kindChanged||nm!==curName))ov.cat=nm;if(!kindChanged)ov.note=e.note;redo(ov)};
  if($('redo'))$('redo').onclick=()=>{m.undone=true;redo({})};
  if($('undoMsg'))$('undoMsg').onclick=()=>{revert(m.eff);m.undone=true;save();closeSheet();replaceMsg(m);renderSummary();toast('Lançamento desfeito',true)};
  if($('rm'))$('rm').onclick=()=>{S.chat=S.chat.filter(x=>x.id!==m.id);save();closeSheet();renderMsgs()};
}

/* teclado iOS */
let kbRaf=0,kbLast=-1;
function kb(){cancelAnimationFrame(kbRaf);kbRaf=requestAnimationFrame(()=>{const vv=window.visualViewport;if(!vv)return;const h=Math.round(Math.max(0,window.innerHeight-vv.height-vv.offsetTop));
  if(h===kbLast)return;kbLast=h;document.documentElement.style.setProperty('--kb',h+'px');document.body.classList.toggle('kb',h>80&&S.tab==='chat')})}
window.visualViewport?.addEventListener('resize',()=>{kb();if(document.activeElement===$('cin'))scrollEnd()});
window.visualViewport?.addEventListener('scroll',kb);
$('cin').addEventListener('focus',()=>setTimeout(()=>{kb();scrollEnd()},250));
$('cin').addEventListener('blur',()=>setTimeout(kb,120));

/* ================= ajustes ================= */
$('openSet').onclick=()=>{
  const st=S.settings;
  openSheet(`<div class="sh"><span class="sp"></span><b>Ajustes</b><button class="pri" id="sOk">OK</button></div>
    <div class="fld"><label>Modo</label><div class="modes" style="margin-top:6px">
      <button class="mode" data-m="dark"><div class="pv2" style="background:#111"><b></b></div>Escuro</button>
      <button class="mode" data-m="light"><div class="pv2" style="background:#eef0f3"><b></b></div>Claro</button></div></div>
    <div class="fld"><label>Cor de destaque</label><div class="cols" id="sCols">${ACCENTS.map(c=>`<button data-col="${c}" style="background:${c}"></button>`).join('')}<label><input type="color" id="sColIn" value="${st.accent}"></label></div></div>
    <div class="fld"><label>Alerta de saídas altas</label><div class="rng"><input type="range" id="sLim" min="30" max="100" step="5" value="${st.limit}"><b id="sLimV">${st.limit}%</b></div>
      <p class="note">Avisa quando as saídas do período passam dessa porcentagem das entradas. Gastos com ${st.itemLimit}% ou mais ganham a etiqueta "alto".</p></div>
    <div class="fld"><label>Seus dados</label><p class="note" style="margin-top:2px">${dataCounts()}</p>
      <button class="btn" id="sRebuild">Recuperar lançamentos pelo chat</button>
      <p class="note">Refaz entradas, saídas, fixos e metas que estão no histórico do chat mas sumiram das listas. Não duplica o que já existe.</p></div>
    <div class="fld"><label>Perfis</label><p class="note" style="margin-top:2px">${S.profiles.map(p=>p.emoji+' '+esc(p.name)).join(' · ')}</p><button class="btn" id="sProf">Gerenciar perfis</button></div>
    <div class="fld"><label>Backup</label><p class="note" style="margin-top:2px">O app salva sozinho a cada lançamento, mas só neste aparelho. O backup é uma cópia de segurança que você guarda nas Notas.${S.lastBackup?` Último backup: ${ddmm(S.lastBackup)}.`:''}</p>
      <button class="btn acc" id="sCopy">Salvar backup nas Notas</button><button class="btn" id="sPaste">Restaurar backup</button></div>
    <div class="fld ios-only"><label>Usar como app</label><p class="note" style="margin-top:2px">No Safari: <b>Compartilhar</b> → <b>Adicionar à Tela de Início</b>.</p></div>
    <button class="danger-btn" id="sReset">Apagar tudo e começar do zero</button>`);
  const mark=()=>{document.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===S.settings.mode));
    document.querySelectorAll('#sCols [data-col]').forEach(b=>b.classList.toggle('on',b.dataset.col===S.settings.accent))};mark();
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{buzz();S.settings.mode=b.dataset.m;save();applyTheme();mark()});
  $('sCols').onclick=e=>{const b=e.target.closest('[data-col]');if(b){buzz();S.settings.accent=b.dataset.col;save();applyTheme();mark()}};
  $('sColIn').oninput=e=>{S.settings.accent=e.target.value;save();applyTheme();mark()};
  $('sLim').oninput=e=>{S.settings.limit=+e.target.value;$('sLimV').textContent=e.target.value+'%';save();renderSummary()};
  $('sOk').onclick=closeSheet;$('sProf').onclick=profileSheet;
  $('sRebuild').onclick=()=>{snapshot('Lançamentos recuperados');const n=rebuildFromChat();save();closeSheet();renderView();if(n)toast(`${n} lançamento${n>1?'s':''} recuperado${n>1?'s':''} do chat`);else toast('Nada para recuperar: tudo do chat já está nas listas',true)};
  $('sCopy').onclick=()=>{closeSheet();doBackup()};
  $('sPaste').onclick=()=>doRestore();
  $('sReset').onclick=e=>arm(e.currentTarget,'Toque de novo para apagar tudo',()=>{snapshot('Dados apagados');const st2=S.settings;S=blank();S.settings=st2;save();closeSheet();renderView();toast()});
};

/* ================= navegação ================= */
function go(k){if(k===S.tab)return;
  if(ANDROID&&!_pop){try{if(k==='chat'&&history.state&&history.state.tab)history.back();else if(k!=='chat'&&!(history.state&&history.state.tab))history.pushState({tab:1},'')}catch(e){}}
  buzz();S.tab=k;sel=null;save();window.scrollTo({top:0});renderView();kb()}
$('tabbar').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)go(b.dataset.t)});
addEventListener('scroll',()=>$('nav').classList.toggle('show',scrollY>60&&S.tab!=='chat'),{passive:true});
addEventListener('resize',posSegs);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderView()});

function storageBanner(){
  const b=$('sban');let show=false;
  if(!storageWorks){b.classList.add('bad');$('sbT').textContent='⚠︎ Este navegador não está salvando seus dados';
    $('sbP').textContent='Ao fechar, tudo some. Abra o link da versão própria do Caixa (instalada pela Tela de Início) ou copie um backup antes de sair.';show=true}
  else if(embedded&&!S.embedAck){$('sbT').textContent='Os dados ficam salvos só neste aparelho';
    $('sbP').textContent='Aberto por um link do Claude, o iPhone pode apagar os dados quando o app é fechado. Para garantir, use a versão própria do Caixa e copie um backup de vez em quando.';show=true}
  const since=S.lastBackup?Math.round((pd(today())-pd(S.lastBackup))/864e5):99;b.dataset.kind='';
  if(!show&&S.tx.length>=3&&since>=7&&S.bkSnooze!==today()){b.classList.remove('bad');b.dataset.kind='bk';$('sbT').textContent=S.lastBackup?`💾 ${since} dias sem backup`:'💾 Faça seu primeiro backup';
    $('sbP').textContent='Um toque guarda uma cópia dos seus dados nas Notas. Se o celular apagar o app, você recupera tudo.';$('sbBk').textContent='Salvar backup';$('sbX').textContent='Depois';show=true}
  b.classList.toggle('hidden',!show)}
$('sbX').onclick=()=>{if($('sban').dataset.kind==='bk')S.bkSnooze=today();else S.embedAck=true;save();$('sban').classList.add('hidden')};
$('sbBk').onclick=()=>doBackup();
storageBanner();

function dataCounts(){return S.profiles.map(p=>{const n=S.tx.filter(t=>t.pid===p.id).length,f=S.fixos.filter(x=>x.pid===p.id).length;return`${p.emoji} ${esc(p.name)}: ${n} lançamento${n===1?'':'s'}, ${f} fixo${f===1?'':'s'}`}).join('<br>')+`<br>💬 ${S.chat.filter(m=>m.role==='me').length} mensagens no chat`}
function emptyHint(){
  const ids=pids(),mine=S.tx.filter(t=>ids.includes(t.pid)),r=range();
  let h='<div class="empty"><b>Nada neste período</b>';
  if(mine.length){const last=mine.map(t=>t.date).sort().pop();
    h+=`Você tem ${mine.length} lançamento${mine.length>1?'s':''} em outras datas (último em ${ddmm(last)}).<div class="chips" style="justify-content:center;margin-top:12px">
      ${S.period.type!=='month'?'<button data-pt="month">Ver o mês</button>':''}<button data-jump="${last}">Ir para ${ddmm(last)}</button><button data-pt="year">Ver o ano</button></div>`}
  else{const other=S.profiles.find(p=>!ids.includes(p.id)&&S.tx.some(t=>t.pid===p.id));
    if(other)h+=`Seus lançamentos estão no perfil <b style="display:inline">${esc(other.emoji+' '+other.name)}</b>.<div class="chips" style="justify-content:center;margin-top:12px"><button data-goprof="${other.id}">Abrir ${esc(other.name)}</button><button data-goprof="all">Ver todos</button></div>`;
    else if(S.chat.some(m=>m.role==='me'&&m.eff&&!m.undone))h+=`O chat tem lançamentos que não aparecem aqui.<div class="chips" style="justify-content:center;margin-top:12px"><button data-rebuild>Recuperar pelo chat</button></div>`;
    else h+='Lance pelo chat ou adicione abaixo'}
  return h+'</div>'}
document.addEventListener('click',e=>{
  const j=e.target.closest('[data-jump]');if(j){buzz();S.period.anchor=j.dataset.jump;save();rerender();return}
  const g=e.target.closest('.empty [data-goprof]');if(g){buzz();S.active=g.dataset.goprof;comp.pid=null;save();renderView();return}
  if(e.target.closest('[data-rebuild]')){snapshot('Lançamentos recuperados');const n=rebuildFromChat();save();rerender();toast(n?`${n} lançamento${n>1?'s':''} recuperado${n>1?'s':''}`:'Nada para recuperar',!n)}
});
function detach(ids){const set=new Set(ids);S.chat.forEach(m=>{if(m.eff&&set.has(m.eff.id))m.detached=1})}
function rebuildFromChat(){
  let n=0;const okPid=id=>S.profiles.some(p=>p.id===id)?id:S.profiles[0].id;const fresh=new Set();
  const emptyP=new Set(S.profiles.filter(p=>!S.tx.some(t=>t.pid===p.id)).map(p=>p.id));
  S.chat.forEach(m=>{if(m.role!=='me'||m.undone||m.detached||!m.eff)return;
    if(m.legacy){const pid=okPid(m.pid);if(!emptyP.has(pid)||m.relegacy)return;const e=m.eff,k=e.kind,amt=+e.amt||0,d=iso(new Date(m.ts));
      if(k==='in'||k==='variaveis'){const ty=k==='in'?'in':'var',c=getCat(pid,ty,e.name);S.tx.push({id:'t'+uid(),pid,type:ty,cat:c.id,amount:amt,date:d,note:'',ts:m.ts,src:'chat'});m.relegacy=1;n++}
      else if(k==='fixos'&&!S.fixos.some(f=>f.pid===pid&&norm(f.name)===norm(e.name))){S.fixos.push({id:'f'+uid(),pid,name:e.name||'Conta fixa',amount:amt,day:10,color:freeColor(S.fixos),start:d.slice(0,7)});m.relegacy=1;n++}
      return}
    const e=m.eff,pid=okPid(e.pid);
    if(e.t==='tx'){if(S.tx.some(t=>t.id===e.id))return;const c=getCat(pid,e.kind==='in'?'in':'var',e.name);e.cat=c.id;e.pid=pid;
      S.tx.push({id:e.id,pid,type:e.kind==='in'?'in':'var',cat:c.id,amount:+e.amount||0,date:e.date||iso(new Date(m.ts)),note:e.note||'',ts:m.ts,src:'chat'});n++}
    else if(e.t==='fix'){if(S.fixos.some(f=>f.id===e.id)||S.fixos.some(f=>f.pid===pid&&norm(f.name)===norm(e.name)))return;
      S.fixos.push({id:e.id,pid,name:e.name||'Conta fixa',amount:+e.amount||0,day:e.day||1,color:freeColor(S.fixos.filter(x=>x.pid===pid)),start:iso(new Date(m.ts)).slice(0,7)});e.pid=pid;n++}
    else if(e.t==='meta'){let mt=S.metas.find(x=>x.id===e.id);
      if(!mt){mt={id:e.id,pid,name:e.name||'Meta',saved:0,target:0,color:freeColor(S.metas)};S.metas.push(mt);fresh.add(mt.id)}
      if(fresh.has(mt.id)){if(e.kind==='meta_save')mt.saved=Math.round((mt.saved+(+e.amount||0))*100)/100;else mt.target=+e.amount||0;n++}}});
  return n}

const BK='CAIXA-BACKUP ';
async function doBackup(){
  const txt=BK+JSON.stringify(S);let ok=false;
  try{if(navigator.share){await navigator.share({title:'Backup do Caixa '+ddmm(today()),text:txt});ok=true}}catch(e){if(e&&e.name==='AbortError')return}
  if(!ok){try{await navigator.clipboard.writeText(txt);ok=true;toast('Backup copiado. Agora cole numa nota',true)}catch(e){}}
  if(!ok){openSheet(`<div class="sh"><button id="xC">Fechar</button><b>Backup</b><span class="sp"></span></div><div class="fld"><label>Selecione tudo e copie</label><textarea readonly>${esc(txt)}</textarea></div>`);$('xC').onclick=closeSheet;}
  S.lastBackup=today();save();storageBanner()}
function applyBackup(raw){const t=String(raw||'').trim().replace(/^CAIXA-BACKUP\s*/,'');const o=JSON.parse(t);
  snapshot('Backup restaurado');if(o.v===3&&Array.isArray(o.profiles))S=o;else if(o.data)migrate(o);else throw 0;
  ['cats','tx','fixos','receber','metas','chat'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});save();applyTheme();closeSheet();renderView();toast()}
async function doRestore(){
  try{const clip=await navigator.clipboard.readText();if(clip&&/^\s*(CAIXA-BACKUP|\{)/.test(clip)){applyBackup(clip);return}}catch(e){}
  openSheet(`<div class="sh"><button id="xC">Cancelar</button><b>Restaurar</b><button class="pri" id="rOk">Restaurar</button></div>
    <p class="note" style="margin-bottom:10px">Abra a nota do backup, copie todo o texto e cole aqui.</p>
    <div class="fld"><label>Backup</label><textarea id="rTxt" placeholder="CAIXA-BACKUP {…}"></textarea></div><p class="note" id="rErr"></p>`);
  $('xC').onclick=closeSheet;$('rOk').onclick=()=>{try{applyBackup($('rTxt').value)}catch(e){$('rErr').textContent='Esse texto não parece um backup do Caixa.';$('rErr').style.color='var(--danger)'}}}

if(ANDROID){
  addEventListener('popstate',()=>{_pop=true;try{
    if(sheet.classList.contains('show'))closeSheetRaw();
    else if(S.tab!=='chat')go('chat');}finally{_pop=false}});
  document.documentElement.classList.add('android');
}
let autoRec=0;try{autoRec=rebuildFromChat();if(autoRec)save()}catch(e){}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
applyTheme();renderView();
if(autoRec)setTimeout(()=>toast(`Recuperei ${autoRec} lançamento${autoRec>1?'s':''} do chat automaticamente`,true),800);
document.fonts?.ready.then(posSegs);
