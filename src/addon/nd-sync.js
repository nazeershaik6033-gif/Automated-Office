/* =====================================================================
   NOTING DESK · SYNC  (PC  <->  iPhone, fully offline)
   1. Pen-drive sync file – one .json file, made by the app's own
      backup (ndBackup), so it holds exactly what Backup and the Excel
      backup of Switch PC hold. Merging uses ndMerge: nothing is
      replaced, the newer edit wins, deleted items stay deleted.
   2. QR quick sync – the changes since the last send are compressed
      and shown as a loop of QR codes; the other device scans them with
      its camera. No cable, no internet.
   ===================================================================== */
(function(){
'use strict';
if(window.NDSYNC)return;
const q=(s,r)=>(r||document).querySelector(s);
const LS={dev:'ndsync_dev',last:'ndsync_last',dy:'ndsync_dyseen'};
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const WEB=/^https?:$/.test(location.protocol);
const h=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
const say=m=>{try{toast(m)}catch(e){console.log(m)}};
const pad=n=>String(n).padStart(2,'0');
const stamp=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
const when=t=>t?new Date(t).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'never';
const mb=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';

/* ---------------- this device ---------------- */
function dev(){let d=lsGet(LS.dev,null);if(!d||!d.id){d={id:Math.random().toString(36).slice(2,10),name:IOS?'iPhone':(/Android/i.test(navigator.userAgent)?'Phone':'PC')};lsSet(LS.dev,d)}return d}
function last(){return lsGet(LS.last,{sent:0,recv:0,from:'',fromSaved:''})}
function lastSet(o){lsSet(LS.last,Object.assign(last(),o));draw()}

/* diary rows carry no edit time – remember when this device first saw each row */
function dyStamp(){if(typeof DY==='undefined'||!DY||!Array.isArray(DY.rows))return {};let s=lsGet(LS.dy,null);const first=!s;s=s||{};let ch=first;const now=Date.now();
  for(const r of DY.rows){if(r&&r.id&&!s[r.id]){s[r.id]=first?1:now;ch=true}}if(ch)lsSet(LS.dy,s);return s}

/* =====================================================================
   ONE DATA PATH for every backup, restore and sync
   - ndBackup (Automate ▸ Backup, History ▸ Backup) and the Excel backup
     of "Switch PC" (it calls ndBackup({raw:true})) carry the phone-layer
     data too: the Excel sheets of 👥 Members and the learned notings.
   - ndMerge is what every restore ends in (JSON backup, Excel backup,
     sync file, QR codes), so the same data comes back in every case.
   - Every "Restore" button opens .json (backup / sync) AND .xlsx
     (Excel backup); the file decides which reader is used.
   ===================================================================== */
async function extras(o,since){since=+since||0;
  try{if(window.NDMEM)o.members=await NDMEM.pack(since)}catch(e){console.warn('members',e)}
  try{if(window.NDLEARN)o.learnDocs=NDLEARN.pack(since)}catch(e){console.warn('learned',e)}
  try{if(window.NDPDF){const sg=NDPDF.sigPack(since);if(sg)o.pdfSig=sg}}catch(e){console.warn('signature',e)}
  return o}
function link(){
  if(typeof ndBackup==='function'&&!ndBackup.__link){const _b=ndBackup;
    const w=async function(opt){opt=opt||{};if(!opt.raw)say('Preparing the backup…');
      const o=await _b.call(this,Object.assign({},opt,{raw:true}));if(o&&typeof o==='object')await extras(o,0);if(opt.raw)return o;
      const blob=new Blob([JSON.stringify(o)],{type:'application/json'});saveBlob(blob,`NotingDesk_backup_${todayISO()}.json`);
      try{ND2.lastBackup=Date.now();nd2Save();ndChips();if(ndCurView==='auto')autoDraw()}catch(e){}
      say(`Backup downloaded (${mb(blob.size)}) – keep it on the pen drive or e-mail it to yourself`)};
    w.__link=true;ndBackup=w;try{histBackup=()=>ndBackup()}catch(e){}}
  if(typeof ndMerge==='function'&&!ndMerge.__link){const _m=ndMerge;
    const w=async function(j,opt){const R=await _m.apply(this,arguments);if(!j||typeof j!=='object')return R;let xl=0,ld=0;
      try{if(j.members&&window.NDMEM)xl=await NDMEM.merge(j.members)}catch(e){console.warn('members merge',e)}
      try{if(j.learnDocs&&window.NDLEARN)ld=NDLEARN.merge(j.learnDocs)}catch(e){console.warn('learned merge',e)}
      try{if(j.pdfSig&&window.NDPDF&&NDPDF.sigMerge(j.pdfSig)&&R&&typeof R==='object')R.pdfSig=1}catch(e){console.warn('signature merge',e)}
      if(R&&typeof R==='object'){if(xl)R.xl=xl;if(ld)R.learnDocs=ld}
      if(xl||ld)setTimeout(()=>say([xl?`${xl} Excel file${xl>1?'s':''} for 👥 Members`:'',ld?`${ld} learned noting${ld>1?'s':''}`:''].filter(Boolean).join(' and ')+' brought in too'),1200);
      return R};
    w.__link=true;ndMerge=w}
  try{histRestore=restoreFile}catch(e){}
  const hi=q('#hImp');if(hi)hi.accept=ACCEPT}

/* ---------------- one "restore" for every kind of file ---------------- */
const ACCEPT='.json,.xlsx,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
async function isXlsx(f){if(/\.xlsx$/i.test(f.name||''))return true;try{const u=new Uint8Array(await f.slice(0,2).arrayBuffer());return u[0]===0x50&&u[1]===0x4b}catch(e){return false}}
async function restoreFile(f){if(!f)return false;
  if(await isXlsx(f)){if(!window.ND8||!ND8.excelRestore){say('This version cannot read Excel backups');return false}
    const R=await ND8.excelRestore(f);if(R)lastSet({recv:Date.now(),from:'Excel backup',fromSaved:''});return !!R}
  return receive(await f.text(),f.name)}
function pick(){const i=document.createElement('input');i.type='file';i.accept=ACCEPT;i.multiple=true;
  i.onchange=async()=>{const fs=[...i.files].sort((a,b)=>a.lastModified-b.lastModified);for(const f of fs){try{await restoreFile(f)}catch(e){console.error(e);alert('Could not read '+f.name+': '+(e.message||e))}}};i.click()}

/* ---------------- build a sync package: the full backup, trimmed to what changed ---------------- */
async function build(opt){opt=opt||{};const since=+opt.since||0,withPdf=!!opt.pdf;
  const o=await ndBackup({raw:true,pdf:withPdf});
  if(since){const nw=r=>((r&&(r.mod||r.t))||0)>since;
    o.history=(o.history||[]).filter(x=>(x.ts||0)>since);
    if(o.circ){o.circ.uc=(o.circ.uc||[]).filter(nw);o.circ.ovr=(o.circ.ovr||[]).filter(x=>(x.mod||0)>since)}
    ['ord','mail','spt'].forEach(k=>{o[k]=(o[k]||[]).filter(nw)});
    if(o.diary&&Array.isArray(o.diary.rows)){const seen=dyStamp();o.diary=Object.assign({},o.diary,{rows:o.diary.rows.filter(r=>(seen[r.id]||0)>since)});if(Array.isArray(o.diary.bin))o.diary.bin=[]}
    if(o.pohw&&o.pohw.cases){const c={};for(const id in o.pohw.cases){const x=o.pohw.cases[id];if(((x&&x.savedAt)||0)>since)c[id]=x}o.pohw=Object.assign({},o.pohw,{cases:c})}
    if(Array.isArray(o.mem))o.mem=o.mem.filter(m=>(m.t||0)>since);
    if(o.plan&&o.plan.days){const d0=new Date(since-864e5).toISOString().slice(0,10),days={};for(const [d,day] of Object.entries(o.plan.days))if(d>=d0||(day&&(day.t||0)>since))days[d]=day;o.plan=Object.assign({},o.plan,{days})}
    await extras(o,since)}
  const d=dev();o.sync={from:d.name,dev:d.id,since,kind:opt.kind||'file'};return o}
function count(p){return (((p.members&&p.members.books)||[]).length+((p.circ&&p.circ.uc)||[]).length+(p.ord||[]).length+(p.mail||[]).length+(p.spt||[]).length+(p.history||[]).length+((p.diary&&p.diary.rows||[]).length)+(p.mem||[]).length+(p.att||[]).length+(p.learnDocs||[]).length+Object.keys((p.pohw&&p.pohw.cases)||{}).length+Object.values((p.plan&&p.plan.days)||{}).reduce((a,x)=>a+((x&&x.tasks)||[]).length,0))}

/* ---------------- receive (file or QR) ---------------- */
async function receive(text,name){let j;try{j=JSON.parse(text)}catch(e){say('This is not an EPFO Desk sync or backup file');return false}
  if(!j||(j.app!=='NotingDesk'&&j.app!=='NotingDeskData')){say('This is not an EPFO Desk sync or backup file');return false}
  await ndRestore(new File([text],name||'sync.json',{type:'application/json'}));
  dyStamp();lastSet({recv:Date.now(),from:(j.sync&&j.sync.from)||'backup file',fromSaved:j.saved||''});return true}

/* ---------------- 1. pen-drive file ---------------- */
async function fileOut(){const pdf=!!(q('#nsPdf')&&q('#nsPdf').checked);say('Preparing the sync file…');
  try{const p=await build({pdf,kind:'file'});const blob=new Blob([JSON.stringify(p)],{type:'application/json'});
    const nm=`EPFODesk_sync_${dev().name.replace(/[^A-Za-z0-9]+/g,'')}_${stamp(new Date())}.json`;
    saveBlob(blob,nm);lastSet({sent:Date.now()});safeMark();
    say(`Sync file ready (${mb(blob.size)}) – ${IOS?'choose “Save to Files” and pick the pen drive':'save it on the pen drive'}`)}
  catch(e){console.error(e);alert('Could not make the sync file: '+(e.message||e))}}
/* a sync file holds everything, so it counts as a backup ("⚠ Not backed up" goes away) */
function safeMark(){try{ND2.lastBackup=Date.now();nd2Save();ndChips()}catch(e){}try{window.ND8&&ND8.banner&&ND8.banner()}catch(e){}}
async function excelOut(){const pdf=!!(q('#nsPdf')&&q('#nsPdf').checked);if(!window.ND8||!ND8.excelDownload){say('This version cannot make Excel backups');return}
  try{await ND8.excelDownload(pdf);safeMark()}catch(e){console.error(e);alert('Could not make the Excel backup: '+(e.message||e))}}

/* ---------------- 2. QR quick sync ---------------- */
const CH=620;                       /* characters per QR frame */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
async function gz(str){if(typeof CompressionStream==='undefined')return null;return new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())}
async function ungz(u){return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
let QS=null;   /* sender state   */
let QR=null;   /* receiver state */

function sinceOf(v){const L=last();if(v==='last')return L.sent||0;if(v==='1d')return Date.now()-864e5;if(v==='7d')return Date.now()-7*864e5;if(v==='30d')return Date.now()-30*864e5;return 0}
async function qrOut(){if(typeof qrcode!=='function'){say('QR maker is missing');return}
  const v=(q('#nsSince')||{}).value||'last';say('Packing the changes…');
  const p=await build({since:sinceOf(v),kind:'qr'});const n0=count(p);
  const json=JSON.stringify(p);const z=await gz(json);const data=z?'z'+b64(z):'j'+b64(new TextEncoder().encode(json));
  const sid=Math.random().toString(36).slice(2,6);const n=Math.ceil(data.length/CH);
  const frames=[];for(let i=0;i<n;i++)frames.push(`NDQ1|${sid}|${i+1}|${n}|${data.slice(i*CH,(i+1)*CH)}`);
  QS={frames,i:0,ms:300,timer:null,n0};
  const box=q('#nsQrOut');box.hidden=false;
  box.innerHTML=`<div class="ns-qrhead"><b>${n0} item${n0===1?'':'s'}</b> · ${n} QR code${n>1?'s':''} · ${mb(data.length)}${n>120?' <span class="ns-warn">– that is a lot; the pen-drive file is quicker</span>':''}</div>
    <canvas id="nsQrCv" width="560" height="560" aria-label="Sync QR code"></canvas>
    <div class="ns-row ns-c"><span id="nsQrN">1 / ${n}</span></div>
    <div class="ns-row ns-c"><button class="btn" type="button" id="nsSlow">🐢 Slower</button><button class="btn" type="button" id="nsPause">⏸ Pause</button><button class="btn" type="button" id="nsFast">🐇 Faster</button></div>
    <p class="hint">On the other device open <b>Sync ▸ Scan QR codes</b> and hold the camera steady on this code – the codes loop until every piece is caught, in any order.</p>
    <div class="ns-row ns-c"><button class="btn pri" type="button" id="nsQrDone">✓ Received on the other device</button><button class="btn" type="button" id="nsQrStop">Close</button></div>`;
  q('#nsSlow').onclick=()=>{QS.ms=Math.min(1500,QS.ms+150);qrLoop()};q('#nsFast').onclick=()=>{QS.ms=Math.max(120,QS.ms-80);qrLoop()};
  q('#nsPause').onclick=e=>{if(QS.timer){clearInterval(QS.timer);QS.timer=null;e.target.textContent='▶ Play'}else{qrLoop();e.target.textContent='⏸ Pause'}};
  q('#nsQrDone').onclick=()=>{lastSet({sent:Date.now()});qrStop();say('Marked as sent – next time only newer changes are sent')};
  q('#nsQrStop').onclick=qrStop;qrDraw();qrLoop();box.scrollIntoView({block:'nearest',behavior:'smooth'})}
function qrDraw(){const cv=q('#nsQrCv');if(!cv||!QS)return;const s=QS.frames[QS.i];
  const qr=qrcode(0,'L');qr.addData(s,'Byte');qr.make();const m=qr.getModuleCount(),quiet=4,cell=Math.floor(cv.width/(m+quiet*2)),off=Math.floor((cv.width-cell*m)/2);
  const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';
  for(let r=0;r<m;r++)for(let c=0;c<m;c++)if(qr.isDark(r,c))g.fillRect(off+c*cell,off+r*cell,cell,cell);
  const n=q('#nsQrN');if(n)n.textContent=`${QS.i+1} / ${QS.frames.length}`}
function qrLoop(){if(!QS)return;clearInterval(QS.timer);if(QS.frames.length<2)return;QS.timer=setInterval(()=>{QS.i=(QS.i+1)%QS.frames.length;qrDraw()},QS.ms)}
function qrStop(){if(QS){clearInterval(QS.timer);QS=null}const b=q('#nsQrOut');if(b){b.hidden=true;b.innerHTML=''}}

async function qrIn(){if(typeof jsQR!=='function'){say('QR reader is missing');return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){alert('This browser cannot use the camera here. Use the pen-drive sync file instead.');return}
  const box=q('#nsQrIn');box.hidden=false;
  box.innerHTML=`<div class="ns-cam"><video id="nsVid" playsinline muted autoplay></video><div class="ns-aim"></div></div>
    <div class="ns-prog"><i id="nsBar"></i></div><div class="ns-row ns-c"><span id="nsGot">Point the camera at the QR code on the other screen…</span></div>
    <div class="ns-row ns-c"><button class="btn" type="button" id="nsCamStop">Cancel</button></div>`;
  q('#nsCamStop').onclick=camStop;
  let st;try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}
  catch(e){box.innerHTML=`<p class="ns-warn">Camera not available (${h(e.name||e.message||e)}). Allow camera access${IOS?' in Settings ▸ Safari ▸ Camera':''}, or use the pen-drive sync file.</p>`;return}
  const vid=q('#nsVid');vid.srcObject=st;try{await vid.play()}catch(e){}
  QR={st,sid:'',n:0,parts:new Map(),cv:document.createElement('canvas'),busy:false,timer:null};
  QR.timer=setInterval(scan,90)}
function scan(){if(!QR||QR.busy)return;const vid=q('#nsVid');if(!vid||vid.readyState<2)return;
  const vw=vid.videoWidth,vh=vid.videoHeight;if(!vw)return;const side=Math.min(vw,vh),S=Math.min(720,side);
  const cv=QR.cv;cv.width=S;cv.height=S;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(vid,(vw-side)/2,(vh-side)/2,side,side,0,0,S,S);
  const im=g.getImageData(0,0,S,S);const r=jsQR(im.data,S,S,{inversionAttempts:'dontInvert'});if(!r||!r.data)return;ingest(r.data)}
function ingest(txt){if(!QR)QR={st:null,sid:'',n:0,parts:new Map(),busy:false,timer:null};
  const m=/^NDQ1\|([a-z0-9]+)\|(\d+)\|(\d+)\|(.*)$/s.exec(txt);if(!m)return;
  const [,sid,i,n,part]=m;if(sid!==QR.sid){QR.sid=sid;QR.n=+n;QR.parts=new Map()}
  if(!QR.parts.has(+i)){QR.parts.set(+i,part);try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}
  const got=QR.parts.size;const bar=q('#nsBar'),lab=q('#nsGot');if(bar)bar.style.width=(100*got/QR.n)+'%';
  const miss=[];for(let k=1;k<=QR.n&&miss.length<8;k++)if(!QR.parts.has(k))miss.push(k);
  if(lab)lab.textContent=got<QR.n?`Caught ${got} of ${QR.n}${miss.length&&got>QR.n*0.7?' – still waiting for '+miss.join(', ')+(miss.length===8?'…':''):''}`:'All caught – merging…';
  if(got===QR.n)finishScan()}
async function finishScan(){QR.busy=true;let data='';for(let k=1;k<=QR.n;k++)data+=QR.parts.get(k);camStop();QR=null;
  try{const u=unb64(data.slice(1));const text=data[0]==='z'?await ungz(u):new TextDecoder().decode(u);await receive(text,'QR sync')}
  catch(e){console.error(e);alert('The QR data could not be read: '+(e.message||e)+'\nPlease scan again.')}}
function camStop(){if(QR){clearInterval(QR.timer);try{QR.st&&QR.st.getTracks().forEach(t=>t.stop())}catch(e){}QR=null}const b=q('#nsQrIn');if(b){b.hidden=true;b.innerHTML=''}}

/* ---------------- 3. hand the PC copy over (from the iPhone app) ---------------- */
async function pcCopy(){say('Preparing Noting_Desk.html…');
  try{let html;try{const r=await fetch(location.href.split('#')[0],{cache:'force-cache'});html=await r.blob()}catch(e){html=null}
    if(!html||html.size<100000)html=new Blob(['<!doctype html>\n'+document.documentElement.outerHTML],{type:'text/html'});
    saveBlob(new Blob([html],{type:'text/html'}),'Noting_Desk.html');say('Copy it onto the pen drive and replace Noting_Desk.html on the office PC')}
  catch(e){alert('Could not prepare the file: '+(e.message||e))}}

/* ---------------- panel ---------------- */
const CSS=`
#nsMask{position:fixed;inset:0;background:rgba(10,16,28,.48);z-index:220;display:none;align-items:flex-end;justify-content:center;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
#nsMask.on{display:flex}
@media(min-width:760px){#nsMask{align-items:center}}
#nsPanel{background:var(--bg,#f3f1ec);color:var(--ink,#1d2433);width:100%;max-width:640px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:0 0 calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:nsUp .22s ease-out}
@media(min-width:760px){#nsPanel{border-radius:18px;max-height:88vh}}
@keyframes nsUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}
.ns-top{position:sticky;top:0;background:var(--bg,#f3f1ec);padding:10px 18px 8px;z-index:2;border-bottom:1px solid var(--line,#ddd)}
.ns-grab{width:40px;height:5px;border-radius:3px;background:var(--line,#ccc);margin:0 auto 8px}
.ns-top h3{margin:0;font-size:19px;display:flex;align-items:center;gap:8px}.ns-top h3 button{margin-left:auto}
.ns-st{font-size:12.5px;color:var(--muted,#667);margin-top:3px}
.ns-card{background:var(--panel,#fff);border:1px solid var(--line,#ddd);border-radius:14px;margin:12px 14px 0;padding:14px}
.ns-card h4{margin:0 0 4px;font-size:15.5px}.ns-card p{margin:0 0 10px;font-size:13.5px;color:var(--muted,#667);line-height:1.45}
.ns-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}.ns-c{justify-content:center}
.ns-row .btn{min-height:40px}
.ns-chk{display:flex;gap:8px;align-items:center;font-size:13.5px;font-weight:600}
.ns-card select,.ns-card input[type=text]{padding:8px 10px;border:1px solid var(--line,#ccc);border-radius:9px;background:var(--panel,#fff);color:var(--ink,#111);font:inherit}
#nsQrCv{display:block;width:min(100%,380px);height:auto;margin:10px auto 0;border-radius:12px;border:1px solid var(--line,#ddd);image-rendering:pixelated;background:#fff}
.ns-qrhead{text-align:center;font-size:13.5px;margin-top:6px}
.ns-warn{color:var(--warn,#a15c00);font-weight:600}
.ns-cam{position:relative;width:min(100%,380px);aspect-ratio:1;margin:10px auto 0;border-radius:14px;overflow:hidden;background:#000}
.ns-cam video{width:100%;height:100%;object-fit:cover}
.ns-aim{position:absolute;inset:12%;border:3px solid rgba(255,255,255,.85);border-radius:16px;box-shadow:0 0 0 999px rgba(0,0,0,.25)}
.ns-prog{height:8px;border-radius:5px;background:var(--line,#ddd);overflow:hidden;margin:12px auto 0;width:min(100%,380px)}.ns-prog i{display:block;height:100%;width:0;background:var(--ok,#1e7a4c);transition:width .2s}
.ns-dev{display:inline-flex;gap:6px;align-items:center;font-size:12.5px}
.ns-dev input{width:120px!important;padding:4px 8px!important;font-size:13px!important}
#nsPanel .hint{font-size:12.5px;color:var(--muted,#667);text-align:center;margin:8px 0 0}
`;
function ui(){if(q('#nsMask'))return;const st=document.createElement('style');st.id='ns-css';st.textContent=CSS;document.head.appendChild(st);
  const m=document.createElement('div');m.id='nsMask';m.innerHTML=`<div id="nsPanel" role="dialog" aria-modal="true" aria-labelledby="nsTitle"></div>`;document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('on'))close()})}
function draw(){const p=q('#nsPanel');if(!p||!q('#nsMask').classList.contains('on'))return;const L=last(),d=dev(),other=d.name==='PC'?'iPhone':'PC';
  p.innerHTML=`<div class="ns-top"><div class="ns-grab"></div><h3 id="nsTitle">🔄 Sync, backup &amp; restore<button class="btn" type="button" id="nsX" aria-label="Close">✕</button></h3>
    <div class="ns-st">This device: <span class="ns-dev"><input type="text" id="nsName" value="${h(d.name)}" maxlength="20" aria-label="Name of this device"></span> · last sent <b>${h(when(L.sent))}</b> · last received <b>${h(when(L.recv))}</b>${L.from?` from ${h(L.from)}`:''}</div></div>
  <div class="ns-card"><h4>💾 Backup or sync file</h4>
    <p>One file with <b>everything</b> on this device: notings, diary, e-mails, orders, circulars, member ledgers, plans, PoHW cases, your Excel sheets for 👥 Members and what was learned. Opened on the other device it is <b>added</b> to what is there – the newer edit wins and deleted items stay deleted.</p>
    <label class="ns-chk"><input type="checkbox" id="nsPdf"> Include the PDFs and attachments <small style="font-weight:400;color:var(--muted)">(bigger file)</small></label>
    <div class="ns-row"><button class="btn pri" type="button" id="nsFileOut">⬇ Sync file (.json)</button>${window.ND8&&ND8.excelDownload?'<button class="btn" type="button" id="nsXlOut" title="The same data, readable in Excel – the Switch PC backup">⬇ Excel backup (.xlsx)</button>':''}</div>
    <div class="ns-row"><button class="btn" type="button" id="nsFileIn">⬆ Restore / open a file…</button></div>
    <p class="hint" style="text-align:left">Restore reads any of them: sync files, <code>NotingDesk_backup_*.json</code> and Excel backups <code>Noting_Desk_backup_*.xlsx</code>. Only what is missing is added; nothing here is deleted.${window.ND8&&ND8.panel?' Moving between office PCs with the pen-drive folder? <a href="#" id="nsSw">Open 🔄 Switch PC</a>.':''}</p></div>
  <div class="ns-card"><h4>📱 QR quick sync</h4>
    <p>For a few new entries – today's diary, a new e-mail, a noting. No cable: one screen shows QR codes, the other scans them. PDFs are not sent this way.</p>
    <div class="ns-row"><label class="ns-chk" for="nsSince">Send</label><select id="nsSince">
      <option value="last">changes since last send${L.sent?' ('+h(when(L.sent))+')':''}</option><option value="1d">changes in the last 24 hours</option><option value="7d">changes in the last 7 days</option><option value="30d">changes in the last 30 days</option><option value="all">everything (no PDFs)</option></select></div>
    <div class="ns-row"><button class="btn pri" type="button" id="nsQrGo">📤 Show QR codes</button><button class="btn" type="button" id="nsScan">📷 Scan QR codes</button></div>
    <div id="nsQrOut" hidden></div><div id="nsQrIn" hidden></div></div>
  ${WEB?`<div class="ns-card"><h4>🖥️ Copy for the office PC</h4><p>Saves this same app as <b>Noting_Desk.html</b> (about 14 MB) – put it on the pen drive and use it on the office PC instead of the old file. It works without internet. Version <b>${h(window.ND_APP_VER||'')}</b>.</p>
    <div class="ns-row"><button class="btn" type="button" id="nsPc">💾 Save Noting_Desk.html</button></div></div>`:`<div class="ns-card"><h4>ℹ️ Version</h4><p>EPFO Desk ${h(window.ND_APP_VER||'')} with iPhone sync. Your data on this PC is kept in this browser – keep making backups as before.</p></div>`}`;
  q('#nsX').onclick=close;q('#nsFileOut').onclick=fileOut;q('#nsFileIn').onclick=pick;if(q('#nsXlOut'))q('#nsXlOut').onclick=excelOut;if(q('#nsSw'))q('#nsSw').onclick=e=>{e.preventDefault();close();try{ND8.panel()}catch(x){}};q('#nsQrGo').onclick=qrOut;q('#nsScan').onclick=()=>{qrStop();qrIn()};
  if(q('#nsPc'))q('#nsPc').onclick=pcCopy;
  q('#nsName').onchange=e=>{const d=dev();d.name=(e.target.value||'').trim().slice(0,20)||d.name;lsSet(LS.dev,d);draw()}}
function open(){ui();dyStamp();q('#nsMask').classList.add('on');draw()}
function close(){qrStop();camStop();const m=q('#nsMask');if(m)m.classList.remove('on')}

/* ---------------- the Sync button ---------------- */
function button(){const rail=q('#rail');if(!rail||q('#mSync'))return;const b=document.createElement('button');b.id='mSync';b.type='button';b.title='Sync, backup & restore – iPhone / PC, pen drive, Excel or QR codes';
  b.innerHTML='<i>🔄</i><span>Sync</span><b class="d6t">Sync, backup &amp; restore</b>';b.onclick=open;const sp=q('#rail .sp');rail.insertBefore(b,sp?sp.nextSibling:null)}
/* Noting Desk 8 side menu (#nxNav): Settings ▸ right after "Pen drive & backup" */
function nxItem(){const nav=q('#nxNav');if(!nav||q('#nxSyncI'))return;const at=q('#nxNav [data-k="@sync"]');const b=document.createElement('button');b.type='button';b.id='nxSyncI';b.className='nxi';
  b.title='Sync, backup & restore – iPhone / PC, pen drive, Excel or QR codes';b.innerHTML='<span class="ic">🔄</span><span class="lb">Sync iPhone ⇄ PC</span>';
  b.onclick=()=>{document.body.classList.remove('nx-open');open()};if(at)at.after(b);else{const sc=q('#nxNav .nxscroll');if(!sc)return;sc.appendChild(b)}}
/* Noting Desk 8 "Pen drive & backup" panel: a way across to this one */
function nxPanelLink(){const mo=new MutationObserver(()=>{const p=q('body>.nxsync');if(!p||q('#nsNx',p))return;const d=document.createElement('p');d.id='nsNx';d.className='nxhint';d.style.margin='10px 4px 0';
    d.innerHTML='📱 iPhone or another PC: <button class="nxb sm" type="button">🔄 Sync file or QR codes</button>';
    q('button',d).onclick=()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));p.remove();open()};p.appendChild(d)});
  mo.observe(document.body,{childList:true})}
/* ---------------- the app's other backup / restore places lead here too ---------------- */
function crossLinks(){
  /* Restore in Switch PC, in its banner and in Automate: any file – Excel or JSON */
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#d8Rs,#d8BR,#aRs');if(!t)return;e.preventDefault();e.stopImmediatePropagation();pick()},true);
  /* Automate ▸ Backup & restore card */
  if(typeof autoDraw==='function'&&!autoDraw.__link){const _a=autoDraw;const w=function(){const r=_a.apply(this,arguments);try{autoLink()}catch(e){}return r};w.__link=true;autoDraw=w}
  /* Switch PC panel */
  const hookD8=m=>{if(m.__ns)return;m.__ns=true;const add=()=>{const cols=q('.d8cols',m);if(!cols||q('#nsD8',m))return;const b=document.createElement('div');b.className='d8box';b.id='nsD8';b.style.marginTop='12px';
      b.innerHTML='<h4>📱 iPhone or another device</h4><button class="btn d8b" type="button">🔄 Sync file or QR codes</button><p class="hint">“Restore” here opens Excel backups <b>and</b> sync / JSON backup files.</p>';
      q('button',b).onclick=()=>{m.classList.remove('on');open()};cols.after(b)};add();new MutationObserver(add).observe(m,{childList:true})};
  const m0=q('#d8Mdl');if(m0)hookD8(m0);else{const mo=new MutationObserver(()=>{const m=q('#d8Mdl');if(m){mo.disconnect();hookD8(m)}});mo.observe(document.body,{childList:true})}}
function autoLink(){const bk=q('#aBk');const card=bk&&bk.closest('.acard');if(!card||q('#nsAuto',card))return;const p=document.createElement('p');p.id='nsAuto';p.className='hint';p.style.margin='8px 0 0';
  p.innerHTML='<b>Restore</b> also opens Excel backups (.xlsx) and sync files. For the iPhone, QR codes or an Excel copy: <button class="btn sm" type="button">🔄 Sync, backup &amp; restore</button>';q('button',p).onclick=open;card.appendChild(p)}
function boot(){button();nxItem();setTimeout(nxItem,1500);nxPanelLink();link();crossLinks();try{if(ndCurView==='auto')autoLink()}catch(e){}
  try{if(typeof ACTS!=='undefined'&&Array.isArray(ACTS)&&!ACTS.some(a=>a[1]==='Sync, backup & restore'))ACTS.push(['🔄','Sync, backup & restore','sync file or QR codes with the iPhone / another PC','sync backup restore excel iphone phone pc qr pendrive pen drive transfer',open])}catch(e){}
  /* the global search / command list also opens it */
  try{if(Array.isArray(window.NDCMDS))NDCMDS.push(['🔄','Sync, backup & restore','pen drive, Excel backup or QR codes with the iPhone / PC','sync backup restore excel iphone phone pc qr pendrive pen drive transfer',open])}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.NDSYNC={open,close,build,receive,restoreFile,pick,dev,last,_ingest:ingest};
})();
