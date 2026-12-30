"use strict";
/* ================= base ================= */
const PALETTE=['#3b82f6','#4ade80','#fb923c','#d946ef','#facc15','#22d3ee','#f87171','#a78bfa','#2dd4bf','#f472b6','#84cc16','#e879f9'];
const ACCENTS=['#4ade80','#60a5fa','#a78bfa','#f472b6','#fb923c','#facc15','#2dd4bf','#f87171','#e5e7eb'];
const EMOJIS=['🙂','💼','🏢','🏠','✂️','🎨','🚚','🛍️','💈','📦','💡','⭐','🍔','💻','🐾','🎵','🧾','❤️'];
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MES3=MES.map(m=>m.slice(0,3));
const DOW=['dom','seg','ter','qua','qui','sex','sáb'];
const uid=()=>Math.random().toString(36).slice(2,10);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const mlen=(y,m)=>new Date(y,m+1,0).getDate();
const today=()=>iso(new Date());
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>(n<-0.004?'-':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtS=n=>Math.abs(n)>=1e4?(n<0?'-':'')+'R$ '+(Math.abs(n)/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':fmt(n);
const fmtC=n=>Math.abs(n)>=1000?(n<0?'-':'')+'R$ '+(Math.abs(n)/1000).toLocaleString('pt-BR',{maximumFractionDigits:Math.abs(n)>=1e5?0:Math.abs(n)>=1e4?1:2})+' mil':fmt(n);
const fmtK=n=>{const a=Math.abs(n);return a>=1000?(a/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+'k':Math.round(a).toString()};
const fmtNum=n=>(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=(v,t)=>t?v/t*100:0;
const fP=p=>(isFinite(p)?p:0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const parseNum=s=>{s=String(s).replace(/[^\d,.-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=parseFloat(s);return isNaN(n)?0:Math.max(0,Math.round(n*100)/100)};
const ddmm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const relDay=d=>{if(!d)return'';const t=today();if(d===t)return'hoje';if(d===iso(addD(new Date(),-1)))return'ontem';if(d===iso(addD(new Date(),1)))return'amanhã';return ddmm(d)};
const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
const $=id=>document.getElementById(id);
const ANDROID=/; wv\)/.test(navigator.userAgent)||(location.protocol==='file:'&&/Android/.test(navigator.userAgent));
let _pop=false;

/* ================= estado ================= */
const KEY='caixa-v3',KEY2='caixa-financas-v2';
function blank(){
  const p1={id:'p'+uid(),name:'Pessoal',emoji:'🙂',color:'#4ade80'},p2={id:'p'+uid(),name:'Empresa',emoji:'💼',color:'#60a5fa'};
  return{v:3,settings:{mode:'dark',accent:'#4ade80',limit:70,itemLimit:25},profiles:[p1,p2],active:p1.id,
    period:{type:'month',anchor:today()},home:{seg:'in',chart:'donut'},titles:{},tab:'chat',cal:{month:today().slice(0,7),day:today()},
    cats:[],tx:[],fixos:[],receber:[],metas:[],chat:[],filter:null}}
let S;
function getCat(pid,kind,name,color){
  name=(name||'').trim()||(kind==='in'?'Outras entradas':'Diversos');
  const n=norm(name);let c=S.cats.find(c=>c.pid===pid&&c.kind===kind&&norm(c.name)===n);
  if(!c){c={id:'c'+uid(),pid,kind,name,color:color||freeColor(S.cats.filter(c=>c.pid===pid&&c.kind===kind))};S.cats.push(c)}return c}
function freeColor(arr){const used=arr.map(x=>x.color);return PALETTE.find(p=>!used.includes(p))||PALETTE[arr.length%PALETTE.length]}
function seed(){const pid=S.profiles[0].id,d=today().slice(0,8)+'01';
  [['Transportadora',1500,'#3b82f6'],['Pompadas',900,'#4ade80'],['Tattoo',6965,'#fb923c'],['Brique',325,'#d946ef']].forEach(([n,v,c])=>{
    const cat=getCat(pid,'in',n,c);S.tx.push({id:'t'+uid(),pid,type:'in',cat:cat.id,amount:v,date:d,note:'',ts:Date.now(),src:'manual'})})}
function migrate(o){
  S=blank();Object.assign(S.settings,o.settings||{});const pid=S.profiles[0].id;
  const lastTs=(o.chat||[]).reduce((a,m)=>Math.max(a,m.ts||0),0);const date=iso(lastTs?new Date(lastTs):new Date());
  (o.data.in||[]).forEach(it=>{const c=getCat(pid,'in',it.name,it.color);if(+it.value>0)S.tx.push({id:'t'+uid(),pid,type:'in',cat:c.id,amount:+it.value,date,note:'',ts:Date.now(),src:'manual'})});
  (o.data.variaveis||[]).forEach(it=>{const c=getCat(pid,'var',it.name,it.color);if(+it.value>0)S.tx.push({id:'t'+uid(),pid,type:'var',cat:c.id,amount:+it.value,date,note:'',ts:Date.now(),src:'manual'})});
  (o.data.fixos||[]).forEach(it=>S.fixos.push({id:'f'+uid(),pid,name:it.name||'Conta fixa',amount:+it.value||0,day:10,color:it.color||PALETTE[0],start:date.slice(0,7)}));
  (o.data.receber||[]).forEach(it=>S.receber.push({id:'r'+uid(),pid,name:it.name||'A receber',amount:+it.value||0,date:it.date||'',color:it.color||PALETTE[0]}));
  (o.data.metas||[]).forEach(it=>S.metas.push({id:'m'+uid(),pid,name:it.name||'Meta',saved:+it.saved||0,target:+it.target||0,color:it.color||PALETTE[0]}));
  S.chat=(o.chat||[]).map(m=>({...m,pid,legacy:m.role==='me'&&!!m.eff}));
  S.period.anchor=date;S.cal={month:date.slice(0,7),day:date};
}
try{const raw=localStorage.getItem(KEY);if(raw)S=JSON.parse(raw);else{const o=JSON.parse(localStorage.getItem(KEY2)||'null');if(o&&o.data)migrate(o)}}catch(e){S=null}
if(!S||S.v!==3){S=blank()}
['cats','tx','fixos','receber','metas','chat'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});
if(!S.profiles?.length)S.profiles=blank().profiles;
if(S.active!=='all'&&!S.profiles.some(p=>p.id===S.active))S.active=S.profiles[0].id;
S.titles=S.titles||{};if(S.lastOpen&&S.lastOpen!==today()){S.period.anchor=today();S.cal={month:today().slice(0,7),day:today()}}S.lastOpen=today();S.home=S.home||{seg:'in',chart:'donut'};S.cal=S.cal||{month:today().slice(0,7),day:today()};
let saveT,storeOK=true;
function flush(){clearTimeout(saveT);try{localStorage.setItem(KEY,JSON.stringify(S));storeOK=true}catch(e){storeOK=false}}
const save=()=>{clearTimeout(saveT);saveT=setTimeout(flush,120)};
addEventListener('pagehide',flush);addEventListener('beforeunload',flush);addEventListener('blur',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
const storageWorks=(()=>{try{const k='__caixa_t';localStorage.setItem(k,'1');const ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);return ok}catch(e){return false}})();
const embedded=(()=>{try{return window.self!==window.top}catch(e){return true}})();
save();

const prof=id=>S.profiles.find(p=>p.id===id);
const isAll=()=>S.active==='all';
const pids=()=>isAll()?S.profiles.map(p=>p.id):[S.active];
const targetPid=()=>isAll()?S.profiles[0].id:S.active;
const catById=id=>S.cats.find(c=>c.id===id);
const multi=()=>S.profiles.length>1;

/* ================= período ================= */
const PTYPES=[['week','Semana'],['quinz','Quinzena'],['month','Mês'],['sem','Semestre'],['year','Ano']];
function range(p=S.period){
  const a=pd(p.anchor),y=a.getFullYear(),m=a.getMonth();let from,to,label,subs=[];
  if(p.type==='week'){const dow=(a.getDay()+6)%7;from=addD(a,-dow);to=addD(from,6);
    label=`${from.getDate()} ${MES3[from.getMonth()]} – ${to.getDate()} ${MES3[to.getMonth()]}`;
    for(let i=0;i<7;i++){const d=addD(from,i);subs.push({from:iso(d),to:iso(d),label:DOW[d.getDay()],long:`${DOW[d.getDay()]}, ${d.getDate()} ${MES3[d.getMonth()]}`})}}
  else if(p.type==='quinz'){const first=a.getDate()<=15;from=new Date(y,m,first?1:16);to=new Date(y,m,first?15:mlen(y,m));
    label=`${from.getDate()}–${to.getDate()} de ${MES[m]}`;
    for(let d=new Date(from);d<=to;d=addD(d,1))subs.push({from:iso(d),to:iso(d),label:String(d.getDate()),long:`${d.getDate()} de ${MES[m]}`})}
  else if(p.type==='month'){from=new Date(y,m,1);to=new Date(y,m,mlen(y,m));label=cap(MES[m]);
    for(let s=1;s<=mlen(y,m);s+=7){const e=Math.min(s+6,mlen(y,m));subs.push({from:iso(new Date(y,m,s)),to:iso(new Date(y,m,e)),label:`${s}–${e}`,long:`${s} a ${e} de ${MES[m]}`})}}
  else{const n=p.type==='sem'?6:12,s0=p.type==='sem'?(m<6?0:6):0;from=new Date(y,s0,1);to=new Date(y,s0+n-1,mlen(y,s0+n-1));
    label=p.type==='sem'?`${s0?'2º':'1º'} semestre`:String(y);
    for(let i=0;i<n;i++)subs.push({from:iso(new Date(y,s0+i,1)),to:iso(new Date(y,s0+i,mlen(y,s0+i))),label:MES3[s0+i],long:cap(MES[s0+i])})}
  const sub=p.type==='year'?'':String(y);
  return{from:iso(from),to:iso(to),label,sub,subs,days:Math.round((to-from)/864e5)+1}}
function shiftPeriod(dir){const p=S.period,a=pd(p.anchor);let n;
  if(p.type==='week')n=addD(a,7*dir);
  else if(p.type==='quinz'){const first=a.getDate()<=15,y=a.getFullYear(),m=a.getMonth();
    n=dir>0?(first?new Date(y,m,16):new Date(y,m+1,1)):(first?new Date(y,m-1,16):new Date(y,m,1))}
  else{const k={month:1,sem:6,year:12}[p.type];n=new Date(a.getFullYear(),a.getMonth()+k*dir,1)}
  p.anchor=iso(n)}
const inPeriodNow=()=>{const r=range();const t=today();return t>=r.from&&t<=r.to};

/* ================= agregação ================= */
function fixoDates(f,from,to){const out=[];let d=pd(from.slice(0,7)+'-01');const end=pd(to);
  while(d<=end){const y=d.getFullYear(),m=d.getMonth(),ym=`${y}-${pad(m+1)}`;
    if(!f.start||ym>=f.start){const ds=iso(new Date(y,m,Math.min(f.day||1,mlen(y,m))));if(ds>=from&&ds<=to)out.push(ds)}
    d=new Date(y,m+1,1)}return out}
function agg(from,to,ids=pids()){
  const all=ids.length>1,inC=new Map(),varC=new Map();
  for(const t of S.tx){if(!ids.includes(t.pid)||t.date<from||t.date>to)continue;const c=catById(t.cat);if(!c)continue;
    const mp=t.type==='in'?inC:varC,k=all?c.kind+':'+norm(c.name):c.id;let g=mp.get(k);
    if(!g){g={key:k,name:c.name,color:c.color,kind:c.kind,total:0,n:0,cats:new Set()};mp.set(k,g)}g.total+=t.amount;g.n++;g.cats.add(c.id)}
  const fx=S.fixos.filter(f=>ids.includes(f.pid)).map(f=>{const ds=fixoDates(f,from,to);return{key:'f:'+f.id,f,name:f.name,color:f.color,kind:'fix',total:ds.length*f.amount,n:ds.length,dates:ds}});
  const s=m=>[...m.values()].sort((a,b)=>b.total-a.total);
  const inA=s(inC),varA=s(varC),inT=inA.reduce((a,g)=>a+g.total,0),varT=varA.reduce((a,g)=>a+g.total,0),fixT=fx.reduce((a,g)=>a+g.total,0);
  return{inC:inA,varC:varA,fx:fx.sort((a,b)=>b.total-a.total),inT,varT,fixT,outT:varT+fixT}}
function curAgg(){const r=range();return{r,a:agg(r.from,r.to)}}
const pendingRec=()=>S.receber.filter(x=>pids().includes(x.pid)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
const metasNow=()=>S.metas.filter(x=>pids().includes(x.pid));
const metaPct=m=>m.target?Math.min(100,m.saved/m.target*100):0;

/* ================= tema ================= */
function applyTheme(){const st=S.settings,r=document.documentElement;r.dataset.mode=st.mode;r.style.setProperty('--accent',st.accent);
  const h=st.accent.slice(1),[R,G,B]=[0,2,4].map(i=>parseInt(h.substr(i,2),16));
  r.style.setProperty('--on-accent',(0.299*R+0.587*G+0.114*B)/255>0.6?'#0a0b0d':'#fff');
  document.querySelector('meta[name=theme-color]').content=st.mode==='dark'?'#000000':'#f2f2f7'}
function renderProfilePill(){
  if(isAll()){$('ppE').textContent='∑';$('ppE').style.background='var(--f3)';$('ppN').textContent='Todos os perfis'}
  else{const p=prof(S.active);$('ppE').textContent=p.emoji;$('ppE').style.background=`color-mix(in srgb,${p.color} 30%,transparent)`;$('ppN').textContent=p.name}}

/* ================= animações de número ================= */
const tw=new WeakMap();
function countTo(el,to,f=fmt){if(!el)return;const p=tw.get(el),from=p?.v??0;cancelAnimationFrame(p?.raf);const t0=performance.now();
  const st=t=>{const k=Math.min(1,(t-t0)/750),v=from+(to-from)*(1-Math.pow(1-k,4));el.textContent=f(v);tw.set(el,{v,raf:k<1?requestAnimationFrame(st):0})};
  tw.set(el,{v:from,raf:requestAnimationFrame(st)})}

/* ================= ícones ================= */
const IC={donut:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/><path d="M12 4v8l6 5"/></svg>',
  bars:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 6h12M4 12h16M4 18h8"/></svg>',
  chk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  l:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  r:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  cyc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13l-3-3M20 15H7l3 3"/></svg>'};

/* ================= resumo / alerta ================= */
let dismissed=null;
function alertState(a){
  const i=a.inT,o=a.outT,L=S.settings.limit;if(o<=0)return null;
  const big=[...a.varC,...a.fx].sort((x,y)=>y.total-x.total)[0],bt=big?` Maior gasto: ${big.name} (${fmt(big.total)}).`:'';
  if(i<=0)return{lvl:'danger',t:'Saídas sem nenhuma entrada',p:`${fmt(o)} em saídas e nenhuma entrada neste período.`+bt,r:100};
  const r=o/i*100;
  if(o>i)return{lvl:'danger',t:`Saídas passam as entradas em ${fmt(o-i)}`,p:`Saídas em ${fP(r)} das entradas.`+bt,r};
  if(r>=L)return{lvl:'warn',t:`Saídas altas: ${fP(r)} das entradas`,p:`Seu limite é ${L}%. Sobram ${fmt(i-o)}.`+bt,r};
  return null}
function renderSummary(){
  const{r,a}=curAgg(),b=a.inT-a.outT,rec=pendingRec().reduce((s,x)=>s+x.amount,0);
  if($('hBal')){countTo($('hBal'),b);countTo($('mIn'),a.inT,fmtC);countTo($('mOut'),a.outT,fmtC);countTo($('mRec'),rec,fmtC);
    $('hero').classList.toggle('neg',b<0);
    const anyTx=S.tx.some(t=>pids().includes(t.pid));
    if(!a.inT&&!a.outT&&anyTx){const nx={week:['month','o mês'],quinz:['month','o mês'],month:['year','o ano'],sem:['year','o ano'],year:['month','o mês atual']}[S.period.type];
      $('hSub').innerHTML=`Nada neste período · <span class="today-btn" data-pt="${nx[0]}">Ver ${nx[1]}</span>`}else
    $('hSub').textContent=a.inT?`${fP(Math.max(0,pct(b,a.inT)))} das entradas sobrando`+(rec?` · com a receber: ${fmt(b+rec)}`:''):(a.outT?'Nenhuma entrada neste período':'Nada lançado neste período ainda')}
  if($('pBal')){countTo($('pBal'),b);$('pBalW').className='pillx '+(b<0?'neg':'pos');$('pPer').textContent=r.label+(r.sub?' '+r.sub:'')}
  const al=alertState(a);$('homeBd').classList.toggle('hidden',!al);
  const el=$('alert');if(!el)return;const key=al?al.lvl+Math.round(al.r/5)+r.from:null;
  if(!al||dismissed===key){el.classList.remove('show');return}
  el.className='alert show '+al.lvl;$('aT').textContent=al.t;$('aP').textContent=al.p;
  $('aM').style.width=Math.min(100,al.r)+'%';$('aL').style.left=S.settings.limit+'%';el.dataset.key=key}

/* ================= views ================= */
const TITLES={home:'Resumo',stats:'Análise',chat:'Chat',cal:'Agenda',metas:'Metas'};
const ORDER=['home','stats','chat','cal','metas'];
let lastTab=S.tab,sel=null;
function renderView(){
  if(!ORDER.includes(S.tab))S.tab='home';
  const k=S.tab,dir=ORDER.indexOf(k)<ORDER.indexOf(lastTab)?' l':'';lastTab=k;
  $('bigT').textContent=TITLES[k];$('navT').textContent=TITLES[k];
  document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===k));
  document.body.classList.toggle('is-chat',k==='chat');
  $('addTop').classList.toggle('hidden',k==='chat');
  renderProfilePill();
  ({home:renderHome,stats:renderStats,chat:renderChat,cal:renderCal,metas:renderMetas})[k](dir);
  renderSummary();
}
function periodBar(){const r=range();
  return`<div class="pbar"><div class="ptypes">${PTYPES.map(([k,l])=>`<button data-pt="${k}" class="${S.period.type===k?'on':''}">${l}</button>`).join('')}</div>
  <div class="pnav"><button data-pn="-1" aria-label="Anterior">${IC.l}</button><b>${r.label}${r.sub?`<small>${r.sub}${inPeriodNow()?'':' · <span class="today-btn" data-pnow>Hoje</span>'}</small>`:(inPeriodNow()?'':'<small><span class="today-btn" data-pnow>Hoje</span></small>')}</b><button data-pn="1" aria-label="Próximo">${IC.r}</button></div></div>`}
function heroHTML(){return`<section class="hero" id="hero"><div class="l">Saldo do período</div><div class="v" id="hBal">R$ 0,00</div><div class="s" id="hSub"></div>
  <div class="minis"><button class="mini" data-seg="in"><span><i style="background:var(--pos)"></i>Entradas</span><b id="mIn"></b></button>
  <button class="mini" data-seg="out"><span><i style="background:var(--neg)"></i>Saídas</span><b id="mOut"></b></button>
  <button class="mini" data-seg="receber"><span><i style="background:var(--blue)"></i>A receber</span><b id="mRec"></b></button></div>
  <div class="quick"><button class="qi" data-quick="in"><b>+</b> Entrada</button><button class="qo" data-quick="var"><b>−</b> Saída</button></div></section>
  <div class="alert" id="alert"><div class="a-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg></div>
  <div style="flex:1;min-width:0"><b id="aT"></b><p id="aP"></p><div class="meter"><div class="mf" id="aM"></div><div class="lim" id="aL"></div></div></div><button class="a-x" id="aX" aria-label="Dispensar">×</button></div>`}
function segHTML(id,opts,cur,cls=''){return`<div class="segc ${cls}" id="${id}"><div class="k"></div>${opts.map(([k,l])=>`<button data-s="${k}" class="${k===cur?'on':''}">${l}</button>`).join('')}</div>`}
function posSegs(){document.querySelectorAll('.segc').forEach(sc=>{const b=sc.querySelector('button.on'),k=sc.querySelector('.k');if(b&&k){k.style.left=b.offsetLeft+'px';k.style.width=b.offsetWidth+'px'}})}

/* ---------- RESUMO ---------- */
const OUTG=['out','fixos','variaveis'];
function renderHome(dir){
  const seg=S.home.seg,top=OUTG.includes(seg)?'out':seg;
  $('view').innerHTML=`<div class="view${dir}">${periodBar()}${heroHTML()}
    ${segHTML('seg1',[['in','Entradas'],['out','Saídas'],['receber','A receber']],top)}
    ${top==='out'?segHTML('seg2',[['out','Todas'],['fixos','Fixos'],['variaveis','Variáveis']],seg,'sm'):''}
    <div class="card"><div class="card-h"><input class="title-in" id="title" aria-label="Título do gráfico" enterkeyhint="done">
      <div class="tgl" id="tgl"><button data-ty="donut" aria-label="Rosca">${IC.donut}</button><button data-ty="bars" aria-label="Barras">${IC.bars}</button></div></div>
      <div class="chart"><div class="donut" id="donut"><svg viewBox="0 0 200 200"><circle class="track" cx="100" cy="100" r="78" stroke-width="24"/><g id="segs"></g></svg>
      <div class="center"><div><div class="c-l" id="cL"></div><div class="c-v" id="cV"></div><div class="c-p" id="cP"></div></div></div></div>
      <div class="bars hidden" id="bars"></div></div><div class="legend" id="legend"></div></div>
    <div class="lh"><b id="lhT"></b><span id="lhV"></span></div><div class="list" id="list"></div><p class="hint" id="hint"></p></div>`;
  requestAnimationFrame(posSegs);
  $('seg1').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;setSeg(b.dataset.s)};
  if($('seg2'))$('seg2').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;setSeg(b.dataset.s)};
  const TT={in:'Entradas',out:'Saídas',fixos:'Custos fixos',variaveis:'Custos variáveis',receber:'A receber'};
  $('title').value=S.titles[seg]||TT[seg];
  $('title').oninput=e=>{S.titles[S.home.seg]=e.target.value;save()};
  $('title').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('tgl').onclick=e=>{const b=e.target.closest('[data-ty]');if(!b)return;S.home.chart=b.dataset.ty;save();homeChart()};
  $('aX').onclick=()=>{dismissed=$('alert').dataset.key;$('alert').classList.remove('show')};
  homeChart();homeList();
}
function setSeg(s){if(s===S.home.seg)return;buzz();const wasOut=OUTG.includes(S.home.seg);S.home.seg=s;sel=null;save();
  if(wasOut!==OUTG.includes(s)||!$('seg1')){renderHome('');renderSummary();return}
  document.querySelectorAll('#seg1 button,#seg2 button').forEach(b=>b.classList.toggle('on',b.dataset.s===s||(b.parentNode.id==='seg1'&&b.dataset.s==='out'&&OUTG.includes(s))));posSegs();
  $('segs').innerHTML='';homeChart();homeList();$('title').value=S.titles[s]||{in:'Entradas',out:'Saídas',fixos:'Custos fixos',variaveis:'Custos variáveis',receber:'A receber'}[s]}
function homeRows(){
  const{a}=curAgg(),seg=S.home.seg;
  if(seg==='in')return a.inC.map(g=>({...g,act:'cat'}));
  if(seg==='variaveis')return a.varC.map(g=>({...g,act:'cat'}));
  if(seg==='fixos')return a.fx.map(g=>({...g,act:'fix',id:g.f.id}));
  if(seg==='out')return[...a.fx.filter(g=>g.total>0).map(g=>({...g,act:'fix',id:g.f.id})),...a.varC.map(g=>({...g,act:'cat'}))].sort((x,y)=>y.total-x.total);
  return pendingRec().map(x=>({key:x.id,id:x.id,name:x.name,color:x.color,total:x.amount,act:'rec',date:x.date,pid:x.pid}))}
const C=2*Math.PI*78;
function homeChart(){
  const rows=homeRows().filter(x=>x.total>0),t=rows.reduce((s,x)=>s+x.total,0),type=S.home.chart;
  $('donut').classList.toggle('hidden',type!=='donut');$('bars').classList.toggle('hidden',type!=='bars');
  document.querySelectorAll('#tgl button').forEach(b=>b.classList.toggle('on',b.dataset.ty===type));
  const g=$('segs'),gap=rows.length>1?3:0;let acc=0;const seen=new Set();
  rows.forEach(it=>{seen.add(it.key);let el=[...g.children].find(c=>c.dataset.k===it.key);
    if(!el){el=document.createElementNS('http://www.w3.org/2000/svg','circle');el.setAttribute('class','seg-c');
      el.setAttribute('cx',100);el.setAttribute('cy',100);el.setAttribute('r',78);el.setAttribute('stroke-width',24);el.dataset.k=it.key;
      el.style.strokeDasharray=`0 ${C}`;el.style.strokeDashoffset=-acc;el.addEventListener('click',()=>{buzz();sel=sel===it.key?null:it.key;hl()});g.appendChild(el);el.getBoundingClientRect()}
    const len=t?it.total/t*C:0;el.style.stroke=it.color;el.style.strokeDasharray=`${Math.max(0,len-gap)} ${C}`;el.style.strokeDashoffset=-acc;acc+=len});
  [...g.children].forEach(el=>{if(!seen.has(el.dataset.k)){el.style.strokeDasharray=`0 ${C}`;setTimeout(()=>el.remove(),900)}});
  const hl=()=>{$('donut').classList.toggle('sel',!!sel);[...g.children].forEach(el=>el.classList.toggle('hl',el.dataset.k===sel));
    const it=rows.find(x=>x.key===sel);
    if(it){$('cL').textContent=it.name;tw.delete($('cV'));$('cV').textContent=fmt(it.total);$('cP').textContent=fP(pct(it.total,t))}
    else{$('cL').textContent='Total';countTo($('cV'),t);$('cP').textContent=rows.length+(rows.length===1?' item':' itens')}};hl();
  const mx=Math.max(1,...rows.map(x=>x.total));
  $('bars').innerHTML=rows.length?rows.map(it=>`<div><div class="bt"><span>${esc(it.name)}</span><span>${fmt(it.total)}</span></div><div class="btr"><div class="bf" data-w="${it.total/mx*100}" style="background:${it.color}"></div></div></div>`).join(''):'<div class="empty" style="padding:20px">Nada neste período</div>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#bars .bf').forEach(b=>b.style.width=b.dataset.w+'%')));
  $('legend').innerHTML=rows.slice(0,10).map(it=>`<span><i style="background:${it.color}"></i>${esc(it.name)} ${fP(pct(it.total,t))}</span>`).join('');
}
function profBadge(pid){return isAll()&&multi()?`<span>${prof(pid)?.emoji||''}</span>`:''}
function homeList(){
  const seg=S.home.seg,rows=homeRows(),t=rows.reduce((s,x)=>s+x.total,0),{a}=curAgg(),inc=a.inT,lim=S.settings.itemLimit;
  $('lhT').textContent={in:'Por categoria',out:'Todas as saídas',fixos:'Custos fixos',variaveis:'Por categoria',receber:'Pendentes'}[seg];countTo($('lhV'),t);
  const html=rows.map((it,i)=>{
    const d=`style="animation-delay:${Math.min(i,10)*30}ms"`,dot=`<i class="dot" style="background:${it.color}">${esc((it.name||'?')[0].toUpperCase())}</i>`;
    const hi=it.act!=='rec'&&seg!=='in'&&((inc>0&&it.total>=inc*lim/100)||(!inc&&it.total>0))?'<span class="tag alto">▲ alto</span>':'';
    if(it.act==='rec'){const late=it.date&&it.date<today();
      return`<div class="row" data-act="rec" data-id="${it.id}" data-sw="1" ${d}><button class="del-u" data-del>Apagar</button><div class="row-c"><button class="chk" data-recv aria-label="Recebido">${IC.chk}</button>
        <div class="rt"><b>${esc(it.name)}</b><small>${profBadge(it.pid)}${it.date?(late?`<span class="late">Atrasado · ${ddmm(it.date)}</span>`:`Previsto ${ddmm(it.date)}`):'Sem data'}</small></div><div class="rv"><b>${fmt(it.total)}</b></div></div></div>`}
    if(it.act==='fix'){const f=it.f;
      return`<div class="row" data-act="fix" data-id="${f.id}" data-sw="1" ${d}><button class="del-u" data-del>Apagar</button><div class="row-c">${dot}
        <div class="rt"><b>${esc(f.name)}</b><small>${profBadge(f.pid)}${seg==='out'?'<span class="tag fix">Fixo</span>':''}${hi}Todo dia ${f.day}${it.n>1?` · ×${it.n}`:''}</small></div>
        <div class="rv"><b>${fmt(it.total||0)}</b>${it.n?'':`<small>${fmt(f.amount)}/mês</small>`}</div></div></div>`}
    return`<div class="row" data-act="cat" data-key="${esc(it.key)}" data-kind="${it.kind}" ${d}><div class="row-c">${dot}
      <div class="rt"><b>${esc(it.name)}</b><small>${seg==='out'?'<span class="tag var">Variável</span>':''}${hi}${it.n} lançamento${it.n>1?'s':''} · ${fP(pct(it.total,t))}</small></div>
      <div class="rv"><b>${fmt(it.total)}</b></div></div></div>`}).join('');
  const add={in:'Nova entrada',out:'Nova saída',fixos:'Novo custo fixo',variaveis:'Nova saída variável',receber:'Novo valor a receber'}[seg];
  $('list').innerHTML=(html||emptyHint())+`<button class="addrow" data-add>${'<i>'+IC.plus+'</i>'}${add}</button>`;
  $('hint').textContent=rows.length?(seg==='receber'?'Toque no círculo quando receber · deslize para apagar':seg==='in'||seg==='variaveis'?'Toque numa categoria para ver e editar os lançamentos':'Toque para editar · deslize fixos para apagar'):'';
}

/* ---------- ANÁLISE ---------- */
function renderStats(dir){
  const{r,a}=curAgg(),b=a.inT-a.outT;
  const cats=[...a.inC.map(g=>({...g,k:'in'})),...a.varC.map(g=>({...g,k:'var'})),...a.fx.filter(g=>g.total>0).map(g=>({...g,k:'fix'}))];
  if(S.filter&&!cats.some(c=>c.key===S.filter.key))S.filter=null;
  const mx=Math.max(1,...cats.map(c=>c.total));
  const td=today(),eDays=r.from<=td&&td<=r.to?Math.round((pd(td)-pd(r.from))/864e5)+1:r.days,txA=agg(r.from,r.from<=td&&td<=r.to?td:r.to);
  const mIn=txA.inT/eDays*30.44,mVar=txA.varT/eDays*30.44,mFix=S.fixos.filter(f=>pids().includes(f.pid)&&(!f.start||f.start<=r.to.slice(0,7))).reduce((s,f)=>s+f.amount,0);
  const mSob=mIn-mVar-mFix,ms=metasNow().filter(m=>m.target>m.saved);
  $('view').innerHTML=`<div class="view${dir}">${periodBar()}
   <div class="kpis"><div class="kpi"><span>Entradas</span><b style="color:var(--pos)" id="kIn"></b></div><div class="kpi"><span>Saídas</span><b style="color:var(--neg)" id="kOut"></b><small>fixos ${fmtS(a.fixT)} · var. ${fmtS(a.varT)}</small></div>
   <div class="kpi"><span>Saldo</span><b id="kBal" style="color:${b<0?'var(--neg)':'var(--text)'}"></b></div><div class="kpi"><span>Poupança</span><b>${a.inT?fP(Math.max(-999,b/a.inT*100)):'—'}</b><small>das entradas</small></div></div>
   <div class="card" id="flowCard"><div class="card-h"><h3>Entradas × saídas</h3><small>${S.filter?esc(S.filter.name):'todas as categorias'}</small></div>
    <div class="fchips" id="fchips"><button data-f="" class="${S.filter?'':'on'}">Tudo</button>${cats.map(c=>`<button data-f="${esc(c.key)}" class="${S.filter?.key===c.key?'on':''}"><i style="background:${c.color}"></i>${esc(c.name)}</button>`).join('')}</div>
    <div class="flow" id="flow"></div><div class="ftip" id="ftip"></div>
    <div class="lgd"><span><i style="background:var(--pos)"></i>Entradas</span><span><i style="background:var(--neg)"></i>Saídas</span></div></div>
   <div class="card"><div class="card-h"><h3>Por categoria</h3><small>toque para filtrar</small></div>
    <div class="cbars">${cats.length?['in','var','fix'].map(k=>{const L=cats.filter(c=>c.k===k);if(!L.length)return'';
      return`<div class="cbar-h">${{in:'Entradas',var:'Saídas variáveis',fix:'Custos fixos'}[k]}</div>`+L.map(c=>`<div class="cb ${S.filter?.key===c.key?'on':''}" data-f="${esc(c.key)}"><div class="t"><span><i style="background:${c.color}"></i>${esc(c.name)}</span><b style="color:${k==='in'?'var(--pos)':'var(--neg)'}">${k==='in'?'+':'−'}${fmt(c.total)}</b></div>
        <div class="tr"><div data-w="${c.total/mx*100}" style="background:${c.color}"></div></div></div>`).join('')}).join(''):'<div class="empty">Nada lançado neste período</div>'}</div></div>
   ${multi()?`<div class="card"><div class="card-h"><h3>Por perfil</h3><small>toque para abrir</small></div><div style="margin-top:6px">${S.profiles.map(p=>{const x=agg(r.from,r.to,[p.id]),tt=x.inT+x.outT;
      return`<div class="prof-row" data-goprof="${p.id}"><div class="pe" style="background:color-mix(in srgb,${p.color} 25%,transparent)">${p.emoji}</div>
       <div class="sp"><b>${esc(p.name)}</b><div class="split"><i style="width:${tt?x.inT/tt*100:0}%;background:var(--pos)"></i><i style="width:${tt?x.outT/tt*100:0}%;background:var(--neg)"></i></div></div>
       <div class="vv"><b style="color:${x.inT-x.outT<0?'var(--neg)':'var(--pos)'}">${fmtS(x.inT-x.outT)}</b>+${fmtK(x.inT)} / −${fmtK(x.outT)}</div></div>`}).join('')}</div></div>`:''}
   <div class="card"><div class="card-h"><h3>Projeção</h3><small>no ritmo deste período</small></div>
    <p class="pline">Por mês: entram <b style="color:var(--pos)">${fmt(mIn)}</b>, saem <b style="color:var(--neg)">${fmt(mVar+mFix)}</b> (${fmt(mFix)} fixos). Sobra <b style="color:${mSob<0?'var(--neg)':'var(--pos)'}">${fmt(mSob)}</b> por mês.</p>
    <div class="proj"><div><span>3 meses</span><b>${fmtS(mSob*3)}</b></div><div><span>6 meses</span><b>${fmtS(mSob*6)}</b></div><div><span>12 meses</span><b>${fmtS(mSob*12)}</b></div></div>
    ${ms.length?`<p class="pline">${mSob>0?ms.slice(0,3).map(m=>`🎯 <b>${esc(m.name)}</b>: faltam ${fmt(m.target-m.saved)} — cerca de <b>${Math.ceil((m.target-m.saved)/mSob)} ${Math.ceil((m.target-m.saved)/mSob)===1?'mês':'meses'}</b>`).join('<br>'):'No ritmo atual não sobra dinheiro para as metas.'}</p>`:''}
    ${a.inT===0&&a.outT===0?'<p class="note">Lance entradas e saídas neste período para a projeção ficar útil.</p>':''}</div></div>`;
  countTo($('kIn'),a.inT,fmtS);countTo($('kOut'),a.outT,fmtS);countTo($('kBal'),b,fmtS);
  drawFlow();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelectorAll('.cb .tr div').forEach(x=>x.style.width=x.dataset.w+'%')}));
  const pick=e=>{const b=e.target.closest('[data-f]');if(!b)return;buzz();const k=b.dataset.f;
    if(!k||S.filter?.key===k)S.filter=null;else{const c=cats.find(c=>c.key===k);S.filter={key:k,name:c.name,kind:c.k,color:c.color}}
    save();renderStats('');if(e.currentTarget.classList.contains('cbars'))$('flowCard').scrollIntoView({behavior:'smooth',block:'center'})};
  $('fchips').onclick=pick;document.querySelector('.cbars').onclick=pick;
  document.querySelectorAll('[data-goprof]').forEach(x=>x.onclick=()=>{buzz();S.active=x.dataset.goprof;save();renderView()});
}
function drawFlow(){
  const r=range(),f=S.filter;
  const ser=r.subs.map(s=>{const a=agg(s.from,s.to);let i=a.inT,o=a.outT;
    if(f){i=0;o=0;const L=f.kind==='in'?a.inC:f.kind==='var'?a.varC:a.fx,g=L.find(x=>x.key===f.key);if(g){if(f.kind==='in')i=g.total;else o=g.total}}
    return{...s,i,o}});
  const W=340,H=170,B=150,n=ser.length,gw=W/n,bw=Math.max(3,Math.min(14,gw*.34)),mx=Math.max(1,...ser.flatMap(s=>[s.i,s.o]));
  const step=n>16?2:1,col=f&&f.kind!=='in'?f.color:null;
  $('flow').innerHTML=`<svg viewBox="0 0 ${W} ${H}"><line x1="0" x2="${W}" y1="${B+.5}" y2="${B+.5}"/>
   ${[.5,1].map(q=>`<line x1="0" x2="${W}" y1="${B-q*(B-12)}" y2="${B-q*(B-12)}" stroke-dasharray="2 4" opacity=".6"/><text x="${W}" y="${B-q*(B-12)-3}" text-anchor="end">${fmtK(mx*q)}</text>`).join('')}
   ${ser.map((s,i)=>{const cx=i*gw+gw/2,hi=s.i/mx*(B-12),ho=s.o/mx*(B-12);
     return`<g class="grp" data-i="${i}"><rect x="${i*gw}" y="0" width="${gw}" height="${H}" fill="transparent"/>
      <rect class="fb" x="${cx-bw-1}" y="${B-hi}" width="${bw}" height="${Math.max(0,hi)}" rx="${Math.min(4,bw/2)}" fill="${f&&f.kind==='in'?f.color:'var(--pos)'}" style="transition-delay:${i*25}ms"/>
      <rect class="fb" x="${cx+1}" y="${B-ho}" width="${bw}" height="${Math.max(0,ho)}" rx="${Math.min(4,bw/2)}" fill="${col||'var(--neg)'}" style="transition-delay:${i*25+40}ms"/>
      ${i%step===0?`<text x="${cx}" y="${H-4}" text-anchor="middle">${s.label}</text>`:''}</g>`}).join('')}</svg>`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#flow .fb').forEach(x=>x.classList.add('on'))));
  const tip=i=>{const s=ser[i];document.querySelectorAll('#flow .grp').forEach(g=>g.classList.toggle('dim',i!=null&&+g.dataset.i!==i));
    if(i==null){const ti=ser.reduce((a,s)=>a+s.i,0),to=ser.reduce((a,s)=>a+s.o,0);$('ftip').innerHTML=`<span>Total do período</span><span><b class="p">+${fmt(ti)}</b> · <b class="n">−${fmt(to)}</b></span>`;return}
    $('ftip').innerHTML=`<span><b>${cap(s.long)}</b></span><span><b class="p">+${fmt(s.i)}</b> · <b class="n">−${fmt(s.o)}</b> · saldo <b>${fmt(s.i-s.o)}</b></span>`};
  let cur=null;tip(null);
  $('flow').onclick=e=>{const g=e.target.closest('.grp');if(!g)return;buzz();const i=+g.dataset.i;cur=cur===i?null:i;tip(cur)};
}