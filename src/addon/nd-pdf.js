/* =====================================================================
   EPFO Desk · PDF TOOLS – core (view `pdf`)
   Every tool runs on this device; nothing is uploaded.
   - PDF.js (already in the app, loadPdfLib) reads and draws pages
   - pdf-lib 1.17.1 (MIT, embedded as #nd-pdflib) builds the new PDFs
   - the tools themselves register with NDPDF.add({...}) from nd-pdf-*.js
   Results are only downloaded / shared – never stored in the app.
   The saved signature is the one exception: it travels with backups and
   the sync file (nd-sync.js ▸ extras), as the user chose.
   ===================================================================== */
(function(){
'use strict';
if(window.NDPDF)return;
const q=(s,r)=>(r||document).querySelector(s),qa=(s,r)=>[...(r||document).querySelectorAll(s)];
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{toast(m)}catch(e){console.log(m)}};
const tick=()=>new Promise(r=>setTimeout(r,0));
const PT_MM=72/25.4,mm=n=>(+n||0)*PT_MM;
const size=b=>b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const base=n=>String(n||'document').replace(/\.[a-z0-9]{1,5}$/i,'').replace(/[\\/:*?"<>|]+/g,'_').trim()||'document';
const pad=n=>String(n).padStart(2,'0');
const dmy=(d,sep)=>{d=d||new Date();sep=sep==null?'.':sep;return pad(d.getDate())+sep+pad(d.getMonth()+1)+sep+d.getFullYear()};
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------------- engines ---------------- */
let PLP=null;
function lib(){if(window.PDFLib)return Promise.resolve(window.PDFLib);if(PLP)return PLP;
  PLP=new Promise((res,rej)=>{const el=document.getElementById('nd-pdflib');if(!el)return rej(new Error('The PDF engine is missing from this file'));
    const d=window.define;try{window.define=undefined}catch(e){}   /* the UMD build must set window.PDFLib, not register with an AMD loader */
    const s=document.createElement('script');s.src=URL.createObjectURL(new Blob([el.textContent],{type:'text/javascript'}));
    s.onload=()=>{try{window.define=d}catch(e){}window.PDFLib?res(window.PDFLib):rej(new Error('The PDF engine did not start'))};
    s.onerror=()=>{try{window.define=d}catch(e){}rej(new Error('The PDF engine did not start'))};document.head.appendChild(s)});
  PLP.catch(()=>{PLP=null});return PLP}
async function pjs(){if(typeof loadPdfLib!=='function')throw new Error('The PDF reader is missing from this file');await loadPdfLib();return window.pdfjsLib}

/* ---------------- files ---------------- */
let FID=0;
const isPdf=b=>b&&b.length>4&&b[0]===0x25&&b[1]===0x50&&b[2]===0x44&&b[3]===0x46;
function kindOf(name,type,bytes){name=name||'';type=(type||'').toLowerCase();
  if(type==='application/pdf'||/\.pdf$/i.test(name)||isPdf(bytes))return'pdf';
  if(/^image\//.test(type)||/\.(jpe?g|png|webp|gif|bmp|heic|heif|tiff?)$/i.test(name))return'img';
  if(/\.xlsx$/i.test(name)||/spreadsheetml/.test(type))return'xlsx';
  if(/\.docx$/i.test(name)||/wordprocessingml/.test(type))return'docx';
  if(/\.csv$/i.test(name)||type==='text/csv')return'csv';
  if(/\.(html?)$/i.test(name)||type==='text/html')return'html';
  if(/\.(md|markdown)$/i.test(name))return'md';
  if(/\.(txt|text|log)$/i.test(name)||/^text\//.test(type))return'txt';
  return'other'}
async function rec(file){const bytes=new Uint8Array(await file.arrayBuffer());const name=file.name||'file';
  return{id:++FID,name,size:bytes.length,type:file.type||'',kind:kindOf(name,file.type,bytes),bytes,file}}
async function pjDoc(r){if(r.pj)return r.pj;
  r.pj=(async()=>{const L=await pjs();let pw=r.pw||'';
    for(let i=0;i<5;i++){try{const d=await L.getDocument({data:r.bytes.slice(),password:pw,isEvalSupported:false}).promise;r.n=d.numPages;return d}
      catch(e){if(e&&e.name==='PasswordException'){pw=prompt((i?'That password did not work. ':'')+`“${r.name}” is password-protected. Type its password to open it:`);if(pw==null)throw new Error(`“${r.name}” needs its password`);r.pw=pw;continue}
        throw new Error(`“${r.name}” could not be read as a PDF${e&&e.message?' ('+e.message+')':''}`)}}
    throw new Error(`“${r.name}”: wrong password`)})();
  r.pj.catch(()=>{r.pj=null});return r.pj}
async function plDoc(r,opt){const L=await lib();
  try{return await L.PDFDocument.load(r.bytes,Object.assign({updateMetadata:false},opt||{}))}
  catch(e){const m=(e&&e.message)||String(e);
    if(/encrypt/i.test(m)||(e&&e.name==='EncryptedPDFError'))throw new Error(`“${r.name}” is password-protected or locked against changes. Remove the lock first (🔓 Unlock PDF), then try again.`);
    throw new Error(`“${r.name}” could not be opened: ${m}`)}}
async function newDoc(){const L=await lib();return L.PDFDocument.create()}
async function out(doc,opt){return doc.save(Object.assign({useObjectStreams:true},opt||{}))}
async function pageCount(r){if(r.n)return r.n;if(r.kind!=='pdf')return 1;const d=await pjDoc(r);return d.numPages}

/* ---------------- drawing ---------------- */
/* one drawing per canvas at a time: a newer request cancels the older one */
async function render(page,scale,canvas){const vp=page.getViewport({scale});const c=canvas||document.createElement('canvas');
  if(c.__task){try{c.__task.cancel()}catch(e){}try{await c.__task.promise}catch(e){}}
  c.width=Math.max(1,Math.round(vp.width));c.height=Math.max(1,Math.round(vp.height));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  const task=page.render({canvasContext:x,viewport:vp});c.__task=task;
  try{await task.promise}catch(e){if(e&&e.name==='RenderingCancelledException')return c;throw e}finally{if(c.__task===task)c.__task=null}return c}
const toBlob=(c,type,qual)=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('This browser could not make the picture')),type||'image/png',qual));
async function blobBytes(b){return new Uint8Array(await b.arrayBuffer())}
async function bitmap(blobOrFile){
  try{return await createImageBitmap(blobOrFile,{imageOrientation:'from-image'})}catch(e){}
  return new Promise((res,rej)=>{const u=URL.createObjectURL(blobOrFile);const i=new Image();i.onload=()=>{res(i);setTimeout(()=>URL.revokeObjectURL(u),1000)};i.onerror=()=>rej(new Error((blobOrFile.name||'Picture')+' could not be read as a picture'));i.src=u})}
/* any picture → {bytes, png:boolean, w, h}, EXIF rotation applied, long side ≤ max */
async function imgFor(r,o){o=o||{};const bm=await bitmap(r.file||new Blob([r.bytes],{type:r.type||''}));let w=bm.width,h=bm.height;const mx=o.max||0;
  if(mx&&Math.max(w,h)>mx){const k=mx/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k)}
  const keepPng=/png|gif|webp/i.test(r.type||r.name)&&!o.jpeg;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  if(!keepPng){x.fillStyle='#fff';x.fillRect(0,0,w,h)}x.drawImage(bm,0,0,w,h);try{bm.close&&bm.close()}catch(e){}
  const b=await toBlob(c,keepPng?'image/png':'image/jpeg',o.quality||.9);return{bytes:await blobBytes(b),png:keepPng,w,h}}

/* page frame: draw in "as you see it" coordinates even on rotated / cropped pages */
function frame(page){const b=page.getCropBox();const rot=((((page.getRotation()||{}).angle)||0)%360+360)%360;const w=b.width,h=b.height;
  const W=rot%180?h:w,H=rot%180?w:h;
  const pt=(X,Y)=>{let x,y;if(rot===90){x=w-Y;y=X}else if(rot===180){x=w-X;y=h-Y}else if(rot===270){x=Y;y=h-X}else{x=X;y=Y}return{x:b.x+x,y:b.y+y}};
  return{W,H,rot,pt,box:b}}
/* rgb from #rrggbb */
function rgb(hex){const L=window.PDFLib;const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');const n=m?parseInt(m[1],16):0;return L.rgb((n>>16&255)/255,(n>>8&255)/255,(n&255)/255)}
/* fonts per document (standard fonts: no file size); text the font cannot show is drawn as a picture */
async function fonts(doc){if(doc.__ndF)return doc.__ndF;const L=await lib();doc.__ndF={reg:await doc.embedFont(L.StandardFonts.Helvetica),bold:await doc.embedFont(L.StandardFonts.HelveticaBold),
  times:await doc.embedFont(L.StandardFonts.TimesRoman),timesB:await doc.embedFont(L.StandardFonts.TimesRomanBold),mono:await doc.embedFont(L.StandardFonts.Courier)};return doc.__ndF}
function encodable(font,t){try{font.encodeText(String(t));font.widthOfTextAtSize(String(t),10);return true}catch(e){return false}}
const TXIMG=new Map();
async function textImage(doc,text,o){const key=[text,o.size,o.bold,o.color,o.fam].join('|');doc.__ndT=doc.__ndT||new Map();if(doc.__ndT.has(key))return doc.__ndT.get(key);
  const k=4,px=o.size*k,fam=o.fam||'"Nirmala UI","Noto Sans","Segoe UI",system-ui,sans-serif';const c=document.createElement('canvas');const x=c.getContext('2d');
  x.font=`${o.bold?'700 ':''}${px}px ${fam}`;const m=x.measureText(text);const tw=Math.ceil(m.width)+2;const asc=Math.ceil(m.actualBoundingBoxAscent||px*.8),dsc=Math.ceil(m.actualBoundingBoxDescent||px*.25);
  c.width=Math.max(1,tw);c.height=Math.max(1,asc+dsc+2);x.font=`${o.bold?'700 ':''}${px}px ${fam}`;x.fillStyle=o.color||'#000';x.textBaseline='alphabetic';x.fillText(text,1,asc+1);
  const img=await doc.embedPng(await blobBytes(await toBlob(c,'image/png')));const v={img,w:c.width/k,h:c.height/k,asc:(asc+1)/k};doc.__ndT.set(key,v);return v}
/* one line of text at a spot as you see the page. align: l|c|r ; X,Y = baseline anchor in pt from bottom-left as seen */
async function label(doc,page,f,text,o){text=String(text);if(!text)return;const F=await fonts(doc);const font=o.font||(o.bold?F.bold:F.reg);const size=o.size||10;const ang=o.angle||0;const L=window.PDFLib;
  const col=o.color||'#000000';const rad=ang*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
  if(encodable(font,text)){const tw=font.widthOfTextAtSize(text,size);const dx=o.align==='c'?-tw/2:o.align==='r'?-tw:0;const dy=o.middle?-size*.35:0;
    const X=o.X+dx*cs-dy*sn,Y=o.Y+dx*sn+dy*cs;const p=f.pt(X,Y);page.drawText(text,{x:p.x,y:p.y,size,font,color:rgb(col),opacity:o.opacity==null?1:o.opacity,rotate:L.degrees(ang+f.rot)});return tw}
  const t=await textImage(doc,text,{size,bold:o.bold,color:col});const dx=o.align==='c'?-t.w/2:o.align==='r'?-t.w:0;const dy=(o.middle?-t.h/2:-(t.h-t.asc));
  const X=o.X+dx*cs-dy*sn,Y=o.Y+dx*sn+dy*cs;const p=f.pt(X,Y);page.drawImage(t.img,{x:p.x,y:p.y,width:t.w,height:t.h,opacity:o.opacity==null?1:o.opacity,rotate:L.degrees(ang+f.rot)});return t.w}
function textWidth(doc,text,o){const F=doc.__ndF;const font=o.font||(o.bold?F.bold:F.reg);return encodable(font,text)?font.widthOfTextAtSize(text,o.size||10):String(text).length*(o.size||10)*.55}
/* place an embedded page (pdf-lib PDFEmbeddedPage) into a box on a new page, keeping its visible rotation */
function place(page,emb,rot,box,o){o=o||{};const L=window.PDFLib;rot=((rot||0)%360+360)%360;const w0=emb.width,h0=emb.height;const W=rot%180?h0:w0,H=rot%180?w0:h0;
  const s=o.stretch?null:Math.min(box.w/W,box.h/H);const sx=s||box.w/W,sy=s||box.h/H;const dw=W*sx,dh=H*sy;
  const ox=box.x+(o.align==='tl'?0:(box.w-dw)/2),oy=box.y+(o.align==='tl'?box.h-dh:(box.h-dh)/2);
  const xs=rot%180?sy:sx,ys=rot%180?sx:sy;
  let x=ox,y=oy;if(rot===90){y=oy+dh}else if(rot===180){x=ox+dw;y=oy+dh}else if(rot===270){x=ox+dw}
  page.drawPage(emb,{x,y,xScale:xs,yScale:ys,rotate:L.degrees(-rot)});return{x:ox,y:oy,w:dw,h:dh}}

/* ---------------- page lists: "1-3, 5, 8-last", odd, even ---------------- */
function ranges(str,n){const out=[];const parts=String(str==null?'':str).toLowerCase().split(/[,;]+/).map(s=>s.trim()).filter(Boolean);
  for(let p of parts){if(p==='all'||p==='*'){out.push(seq(1,n));continue}if(p==='odd'){out.push(seq(1,n).filter(x=>x%2));continue}if(p==='even'){out.push(seq(1,n).filter(x=>!(x%2)));continue}
    p=p.replace(/\b(last|end|z)\b/g,String(n)).replace(/\s+/g,'');const m=/^(\d+)(?:-|–|to|\.\.)(\d*)$/.exec(p);
    if(m){let a=+m[1],b=m[2]===''?n:+m[2];if(!a||a>n)throw new Error(`Page ${a} does not exist – this PDF has ${n} page${n>1?'s':''}`);b=Math.min(b,n);out.push(a<=b?seq(a,b):seq(b,a).reverse())}
    else if(/^\d+$/.test(p)){const a=+p;if(!a||a>n)throw new Error(`Page ${a} does not exist – this PDF has ${n} page${n>1?'s':''}`);out.push([a])}
    else throw new Error(`“${p}” is not a page or range – write e.g. 1-3, 5, 8-last`)}
  return out.map(g=>g.map(x=>x-1))}
const seq=(a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(i);return r};
function pages(str,n,dflt){const s=String(str==null?'':str).trim();if(!s)return dflt==='none'?[]:seq(0,n-1);const seen=new Set(),r=[];ranges(s,n).flat().forEach(i=>{if(!seen.has(i)){seen.add(i);r.push(i)}});return r}

/* ---------------- copying pages (shared resources copied once per source) ---------------- */
async function build(items,opt){/* items: [{r, i, rot}] → new document */const L=await lib();const doc=await newDoc();const bySrc=new Map();
  for(const it of items){if(!bySrc.has(it.r.id))bySrc.set(it.r.id,{r:it.r,idx:new Set()});bySrc.get(it.r.id).idx.add(it.i)}
  const copied=new Map();
  for(const {r,idx} of bySrc.values()){const src=await plDoc(r);const ix=[...idx];const pg=await doc.copyPages(src,ix);const m=new Map();ix.forEach((i,k)=>m.set(i,[pg[k]]));copied.set(r.id,{src,m})}
  const used=new Set();
  for(const it of items){const c=copied.get(it.r.id);let pg=c.m.get(it.i)[0];
    if(used.has(pg)){pg=(await doc.copyPages(c.src,[it.i]))[0]}used.add(pg);
    if(it.rot){const a=(((pg.getRotation()||{}).angle)||0)+it.rot;pg.setRotation(L.degrees(((a%360)+360)%360))}
    doc.addPage(pg);if(opt&&opt.progress&&used.size%20===0){opt.progress(used.size/items.length);await tick()}}
  return doc}

/* ---------------- results ---------------- */
function fileOut(name,data,type){return{name,data,type:type||(/\.pdf$/i.test(name)?'application/pdf':/\.png$/i.test(name)?'image/png':/\.jpe?g$/i.test(name)?'image/jpeg':/\.webp$/i.test(name)?'image/webp':/\.txt$/i.test(name)?'text/plain':/\.html?$/i.test(name)?'text/html':/\.zip$/i.test(name)?'application/zip':'application/octet-stream')}}
const blobOf=f=>f.data instanceof Blob?f.data:new Blob([f.data],{type:f.type});
async function zip(files,name){const L=[];const seen=new Map();for(const f of files){let n=f.name.replace(/[\\/:*?"<>|]+/g,'_');const k=n.toLowerCase();if(seen.has(k)){const c=seen.get(k)+1;seen.set(k,c);n=n.replace(/(\.[^.]+)?$/,` (${c})$1`)}else seen.set(k,1);
    L.push({name:n,data:f.data instanceof Blob?new Uint8Array(await f.data.arrayBuffer()):f.data})}
  if(typeof zipBlob!=='function')throw new Error('ZIP maker missing');return fileOut(name,zipBlob(L,'application/zip'),'application/zip')}
function save(f){const b=blobOf(f);if(typeof saveBlob==='function')saveBlob(b,f.name);else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click()}}

/* print a ready HTML page through the browser's own "Save as PDF" (keeps every language and selectable text) */
function printHTML(html,title){return new Promise((res,rej)=>{const fr=document.createElement('iframe');fr.setAttribute('sandbox','allow-same-origin allow-modals');
  fr.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';document.body.appendChild(fr);
  fr.onload=()=>{try{const w=fr.contentWindow;w.document.title=title||'document';setTimeout(()=>{try{w.focus();w.print();res(true)}catch(e){rej(e)}setTimeout(()=>fr.remove(),60000)},250)}catch(e){fr.remove();rej(e)}};
  fr.srcdoc=html})}

/* =====================================================================
   UI
   ===================================================================== */
const GROUPS=[['org','Organise pages'],['conv','Convert'],['stamp','Stamp & sign'],['info','Inspect'],['sec','Shrink, secure & edit']];
const T=[];const S={t:null,files:[],P:null,o:{},carry:null,res:null,busy:false};
function add(t){if(!T.find(x=>x.id===t.id))T.push(t);if(q('#vPdf .pd-home'))home();addAct(t)}
const tool=id=>T.find(t=>t.id===id);
const ACCEPT={pdf:'.pdf,application/pdf',img:'image/*,.heic,.heif',xlsx:'.xlsx,.csv',csv:'.csv',docx:'.docx',txt:'.txt,.text,.log,text/plain',md:'.md,.markdown,.txt',html:'.html,.htm'};
const KNAME={pdf:'PDF',img:'picture',xlsx:'Excel',csv:'CSV',docx:'Word',txt:'text',md:'Markdown',html:'HTML'};
const okKinds=t=>String(t.accept||'pdf').split(',').map(s=>s.trim()).concat(/xlsx/.test(t.accept||'')?['csv']:[]).concat(/(^|,)md/.test(t.accept||'')?['txt']:[]);

function home(){const V=q('#vPdf');if(!V)return;S.t=null;const fq=(q('#pdQ',V)||{}).value||'';
  const carry=S.carry&&S.carry.length?`<div class="pd-box" style="margin:0 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>📎 <b>${E(S.carry.map(f=>f.name).join(', '))}</b> – pick a tool for ${S.carry.length>1?'them':'it'}</span><button class="pdb sm" type="button" data-nocarry>✕ Clear</button></div>`:'';
  V.innerHTML=`<div class="pd-wrap pd-home"><div class="pd-top"><input class="pd-q" id="pdQ" type="search" placeholder="🔍 Find a PDF tool – merge, split, rotate, sign, page numbers…" value="${E(fq)}" autocomplete="off"></div>
    <p class="pd-note">Every tool runs on this ${window.NDPWA&&NDPWA.IOS?'iPhone':'computer'} – your files are never uploaded. Drop a PDF anywhere here to start.</p>${carry}<div id="pdCards"></div></div>`;
  const draw=()=>{const s=q('#pdQ',V).value.trim().toLowerCase();const ws=s.split(/\s+/).filter(Boolean);
    q('#pdCards',V).innerHTML=GROUPS.map(([g,gl])=>{const L=T.filter(t=>t.g===g&&(!ws.length||ws.every(w=>(t.name+' '+t.desc+' '+(t.kw||'')).toLowerCase().includes(w))));if(!L.length)return'';
      return`<div class="pd-g">${E(gl)}</div><div class="pd-cards">${L.map(t=>`<button type="button" class="pd-card${t.soon?' soon':''}" data-t="${t.id}" title="${E(t.desc)}"><span class="ic">${t.ic}</span><span><b>${E(t.name)}${t.soon?'<span class="pd-tag">next</span>':''}</b><small>${E(t.desc)}</small></span></button>`).join('')}</div>`}).join('')||'<p class="pd-note">No tool matches – try other words.</p>';
    qa('[data-t]',V).forEach(b=>b.onclick=()=>{const t=tool(b.dataset.t);if(t.soon){say(t.name+' comes in the next update');return}open(t.id,S.carry);S.carry=null})};
  q('#pdQ',V).oninput=draw;const nc=q('[data-nocarry]',V);if(nc)nc.onclick=()=>{S.carry=null;home()};draw()}

function open(id,files){const t=tool(id);if(!t)return;try{if(typeof ndCurView==='undefined'||ndCurView!=='pdf')ndView('pdf')}catch(e){}
  S.t=t;S.files=[];S.P=null;S.res=null;S.o=Object.assign({},defaults(t),LS.get('nd_pdf_o_'+t.id,{}));
  const V=q('#vPdf');const wide=t.wide||t.side===false;
  V.innerHTML=`<div class="pd-wrap"><div class="pd-head"><button class="pdb sm" type="button" id="pdBack">← All PDF tools</button><h2><span>${t.ic}</span>${E(t.name)}</h2></div><p class="pd-desc">${E(t.long||t.desc)}</p>
    <div class="pd-lay${wide?' wide':''}"><div class="pd-box" id="pdMain">${t.noFiles?'':`<div class="pd-drop" id="pdDrop" tabindex="0" role="button"><i>${t.dropIc||'📄'}</i><b>${E(t.dropText||('Choose '+(t.multi?'files':'a file')))}</b><span>or drop ${t.multi?'them':'it'} here${(t.accept||'pdf')!=='pdf'?' · '+E(okKinds(t).filter((k,i,a)=>a.indexOf(k)===i).map(k=>KNAME[k]||k).join(', ')):''}</span></div><div class="pd-files" id="pdFiles"></div>`}
      <div id="pdPanel"></div><div id="pdOut"></div></div>
    ${wide?'':`<div class="pd-box pd-side" id="pdSide"><div class="pd-opts" id="pdOpts"></div>${t.run?`<button class="pdb pri full" type="button" id="pdRun">${E(t.runLabel||t.name)}</button>`:''}<div class="pd-stat" id="pdStat"></div><div class="pd-res" id="pdRes"></div></div>`}</div></div>`;
  q('#pdBack').onclick=()=>home();
  if(!t.noFiles){const d=q('#pdDrop');d.onclick=()=>pick();d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}}}
  if(q('#pdRun'))q('#pdRun').onclick=run;
  opts();if(t.init)try{t.init(ctx())}catch(e){console.error(e)}
  if(files&&files.length)addFiles(files);else if(t.noFiles)changed();
  try{V.scrollTop=0;(q('#mainCol')||document.scrollingElement).scrollTop=0}catch(e){}}

function pick(){const t=S.t;const i=document.createElement('input');i.type='file';i.multiple=!!t.multi;i.accept=okKinds(t).map(k=>ACCEPT[k]||'').filter(Boolean).join(',');
  i.onchange=()=>{if(i.files.length)addFiles([...i.files])};i.click()}
async function addFiles(list){const t=S.t;if(!t)return;let files=[...list];
  if(okKinds(t).includes('img')&&window.NDHEIC)try{const c=await NDHEIC.convertList(files);if(c&&Array.isArray(c.out))files=c.out}catch(e){console.warn(e)}
  const ok=okKinds(t);let skipped=[];
  for(const f of files){const r=await rec(f);if(!ok.includes(r.kind)){skipped.push(f.name);continue}if(!t.multi)S.files=[];S.files.push(r);if(!t.multi)break}
  if(skipped.length)say(`Skipped ${skipped.join(', ')} – this tool takes ${ok.map(k=>KNAME[k]||k).filter((k,i,a)=>a.indexOf(k)===i).join(' / ')} files`);
  if(t.max&&S.files.length>t.max)S.files=S.files.slice(-t.max);
  S.P=null;S.res=null;changed()}
function fileList(){const box=q('#pdFiles');if(!box)return;const t=S.t;
  box.innerHTML=S.files.map((r,k)=>`<div class="pd-file" data-k="${k}"${t.multi?' draggable="true"':''}><span>${r.kind==='pdf'?'📄':r.kind==='img'?'🖼':'📃'}</span><span class="nm" title="${E(r.name)}">${E((t.fileLabel?t.fileLabel(k)+' · ':'')+r.name)}</span><small>${size(r.size)}${r.n?' · '+r.n+' p':''}</small>
    ${t.perFileRange&&r.kind==='pdf'?`<input type="text" placeholder="all pages" title="Pages to use, e.g. 1-3, 5" data-rg="${k}" value="${E(r.rg||'')}">`:''}
    ${t.multi?`<button class="pdb xs" type="button" data-up="${k}" title="Move up"${k?'':' disabled'}>▲</button><button class="pdb xs" type="button" data-dn="${k}" title="Move down"${k<S.files.length-1?'':' disabled'}>▼</button>`:''}<button class="pdb xs" type="button" data-rm="${k}" title="Remove">✕</button></div>`).join('');
  qa('[data-rm]',box).forEach(b=>b.onclick=()=>{S.files.splice(+b.dataset.rm,1);S.P=null;changed()});
  qa('[data-up]',box).forEach(b=>b.onclick=()=>{const k=+b.dataset.up;[S.files[k-1],S.files[k]]=[S.files[k],S.files[k-1]];S.P=null;changed()});
  qa('[data-dn]',box).forEach(b=>b.onclick=()=>{const k=+b.dataset.dn;[S.files[k+1],S.files[k]]=[S.files[k],S.files[k+1]];S.P=null;changed()});
  qa('[data-rg]',box).forEach(i=>i.oninput=()=>{S.files[+i.dataset.rg].rg=i.value});
  let dragK=null;qa('.pd-file[draggable]',box).forEach(el=>{el.ondragstart=e=>{dragK=+el.dataset.k;el.classList.add('drag');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','f')}catch(x){}};el.ondragend=()=>el.classList.remove('drag');
    el.ondragover=e=>{if(dragK!=null){e.preventDefault()}};el.ondrop=e=>{if(dragK==null)return;e.preventDefault();e.stopPropagation();const to=+el.dataset.k;const [m]=S.files.splice(dragK,1);S.files.splice(to,0,m);dragK=null;S.P=null;changed()}});
  /* page counts, filled in as they are known */
  S.files.forEach(r=>{if(r.kind==='pdf'&&!r.n)pjDoc(r).then(()=>{if(S.files.includes(r))fileList()}).catch(e=>stat(e.message,true))})}
async function changed(){fileList();const t=S.t;const pn=q('#pdPanel');if(q('#pdRes'))q('#pdRes').innerHTML='';if(q('#pdOut'))q('#pdOut').innerHTML='';stat('');
  if(q('#pdDrop'))q('#pdDrop').style.display=(!t.multi&&S.files.length)?'none':'';
  if(t.grid&&pn){pn.innerHTML='';if(S.files.some(r=>r.kind==='pdf'))await grid(t.grid)}
  if(t.panel&&pn)await repaint()
  if(t.auto&&S.files.length)run()}
let PGEN=0;
async function repaint(){const t=S.t,pn=q('#pdPanel');if(!t||!t.panel||!pn)return;const g=++PGEN;try{await t.panel(Object.assign(ctx(),{live:()=>g===PGEN&&S.t===t}),pn)}catch(e){if(g===PGEN){console.warn(e);stat(e.message||String(e),true)}}}
function stat(m,err){const s=q('#pdStat')||q('#pdOutStat');if(s){s.textContent=m||'';s.classList.toggle('err',!!err)}else if(m&&err)say(m)}

/* ---------------- options ---------------- */
function defaults(t){const o={};(t.opts||[]).forEach(x=>{if(x.k)o[x.k]=typeof x.v==='function'?x.v():x.v});return o}
function opts(){const box=q('#pdOpts');if(!box)return;const t=S.t;const L=(t.opts||[]);
  box.innerHTML=L.map((x,k)=>{if(x.show&&!x.show(S.o))return'';const v=S.o[x.k];const id='pdO_'+k;let inp='';
    if(x.t==='sel')inp=`<select id="${id}" data-k="${x.k}">${x.o.map(([a,b])=>`<option value="${E(a)}"${String(a)===String(v)?' selected':''}>${E(b)}</option>`).join('')}</select>`;
    else if(x.t==='seg')inp=`<div class="seg" data-seg="${x.k}">${x.o.map(([a,b])=>`<button type="button" class="pdb sm${String(a)===String(v)?' on':''}" data-v="${E(a)}">${E(b)}</button>`).join('')}</div>`;
    else if(x.t==='chk')return`<div class="pd-opt"><label class="ck"><input type="checkbox" id="${id}" data-k="${x.k}"${v?' checked':''}> ${E(x.l)}</label>${x.hint?`<div class="hint">${E(x.hint)}</div>`:''}</div>`;
    else if(x.t==='area')inp=`<textarea id="${id}" data-k="${x.k}" placeholder="${E(x.ph||'')}">${E(v||'')}</textarea>`;
    else if(x.t==='color')inp=`<input type="color" id="${id}" data-k="${x.k}" value="${E(v||'#000000')}">`;
    else if(x.t==='range')inp=`<input type="range" id="${id}" data-k="${x.k}" min="${x.min}" max="${x.max}" step="${x.step||1}" value="${E(v)}"><div class="hint" data-rv="${x.k}">${E(x.fmt?x.fmt(v):v)}</div>`;
    else inp=`<input type="${x.t==='num'?'number':x.t==='date'?'date':'text'}" id="${id}" data-k="${x.k}" value="${E(v==null?'':v)}"${x.min!=null?` min="${x.min}"`:''}${x.max!=null?` max="${x.max}"`:''}${x.step?` step="${x.step}"`:''} placeholder="${E(x.ph||'')}">`;
    return`<div class="pd-opt"><label for="${id}">${E(x.l)}</label>${inp}${x.hint?`<div class="hint">${E(x.hint)}</div>`:''}</div>`}).join('');
  const set=(k,v)=>{S.o[k]=v;LS.set('nd_pdf_o_'+t.id,S.o);const x=L.find(y=>y.k===k);if(L.some(y=>y.show))opts();if(x&&x.live)x.live(ctx())};
  qa('[data-k]',box).forEach(el=>{const k=el.dataset.k;const x=L.find(y=>y.k===k);
    const get=()=>el.type==='checkbox'?el.checked:(x.t==='num'||x.t==='range')?(el.value===''?'':+el.value):el.value;
    if(el.type==='range')el.oninput=()=>{const rv=q(`[data-rv="${k}"]`,box);if(rv)rv.textContent=x.fmt?x.fmt(+el.value):el.value;S.o[k]=+el.value;if(x.live)x.live(ctx())};
    el.onchange=()=>set(k,get());if(el.tagName==='TEXTAREA'||el.type==='text')el.oninput=()=>{S.o[k]=get();LS.set('nd_pdf_o_'+t.id,S.o);if(x.live)x.live(ctx())}});
  qa('[data-seg]',box).forEach(sg=>qa('button',sg).forEach(b=>b.onclick=()=>set(sg.dataset.seg,b.dataset.v)))}

/* ---------------- run & results ---------------- */
function ctx(){return{t:S.t,files:S.files,o:S.o,P:S.P,stat,panel:q('#pdPanel'),out:q('#pdOut'),rerender:()=>changed(),opts}}
async function run(){const t=S.t;if(!t||S.busy)return;const min=t.min==null?(t.noFiles?0:1):t.min;
  if(S.files.length<min){stat(min>1?`Add at least ${min} files first`:'Add a file first',true);return}
  S.busy=true;const btn=q('#pdRun');if(btn)btn.disabled=true;stat('Working… (everything stays on this device)');if(q('#pdRes'))q('#pdRes').innerHTML='';
  const t0=Date.now();
  try{const r=await t.run(ctx());S.res=r;show(r,Date.now()-t0)}catch(e){console.warn(e);stat((e&&e.message)||String(e),true)}
  finally{S.busy=false;if(btn)btn.disabled=false}}
function show(r,ms){if(!r){stat('');return}const box=q('#pdRes');stat(r.msg||'');
  if(r.html!=null){const o=q('#pdOut');if(o){o.innerHTML=`<div class="pd-rep">${r.html}</div>`;if(r.wire)try{r.wire(o)}catch(e){console.error(e)}}}
  const fs=r.files||[];if(!fs.length||!box)return;const tot=fs.reduce((a,f)=>a+(f.data.size||f.data.length||0),0);
  box.innerHTML=`<div class="ok"><b>✅ Ready${ms>1500?' in '+(ms/1000).toFixed(1)+' s':''}${fs.length>1?` · ${fs.length} files · ${size(tot)}`:''}</b>${r.note?`<div style="margin:-2px 0 8px;color:var(--muted);font-size:12.5px">${E(r.note)}</div>`:''}
    <div class="dl">${fs.length>1?'<button class="pdb pri sm" type="button" data-zip>⬇ Download all (.zip)</button>':''}${fs.slice(0,60).map((f,k)=>`<button class="pdb ${fs.length>1?'':'pri '}sm" type="button" data-dl="${k}" title="${E(f.name)}">⬇ ${E(fs.length>1?f.name:'Download '+f.name)} · ${size(f.data.size||f.data.length||0)}</button>`).join('')}${fs.length>60?`<span class="pd-note">…and ${fs.length-60} more in the ZIP</span>`:''}</div>
    <div class="dl" style="margin-top:6px">${fs.length===1&&/pdf|image/.test(fs[0].type)?'<button class="pdb sm" type="button" data-view>👁 Open</button>':''}${fs.some(f=>/pdf|image/.test(f.type))?'<button class="pdb sm" type="button" data-next>➜ Use in another tool</button>':''}</div></div>`;
  qa('[data-dl]',box).forEach(b=>b.onclick=()=>save(fs[+b.dataset.dl]));
  const z=q('[data-zip]',box);if(z)z.onclick=async()=>{z.disabled=true;try{save(await zip(fs,(r.zipName||base(S.files[0]&&S.files[0].name||S.t.id)+'_'+S.t.id)+'.zip'))}catch(e){stat(e.message,true)}z.disabled=false};
  const v=q('[data-view]',box);if(v)v.onclick=()=>{const u=URL.createObjectURL(blobOf(fs[0]));window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),120000)};
  const n=q('[data-next]',box);if(n)n.onclick=()=>{S.carry=fs.filter(f=>/pdf|image/.test(f.type)).map(f=>new File([blobOf(f)],f.name,{type:f.type}));home();say('Pick the next tool')}}

/* ---------------- page grid (organise, rotate, delete, extract …) ---------------- */
/* mode.click: sel | rot | del | dup ; mode.bar: list of toolbar buttons */
async function grid(mode){const pn=q('#pdPanel');const recs=S.files.filter(r=>r.kind==='pdf');if(!recs.length)return;
  if(!S.P){S.P=[];let key=0;for(const r of recs){let d;try{d=await pjDoc(r)}catch(e){stat(e.message,true);continue}for(let i=0;i<d.numPages;i++)S.P.push({r,i,rot:0,del:false,sel:false,key:++key})}}
  const multi=recs.length>1;const bars={all:['Select all',()=>S.P.forEach(p=>p.sel=true)],none:['Select none',()=>S.P.forEach(p=>p.sel=false)],
    odd:['Odd pages',()=>S.P.forEach((p,k)=>{if(mode.click==='del')p.del=!(k%2);else p.sel=!(k%2)})],even:['Even pages',()=>S.P.forEach((p,k)=>{if(mode.click==='del')p.del=!!(k%2);else p.sel=!!(k%2)})],
    rotl:['⟲ Rotate all left',()=>S.P.forEach(p=>p.rot=(p.rot+270)%360)],rotr:['⟳ Rotate all right',()=>S.P.forEach(p=>p.rot=(p.rot+90)%360)],
    rotsel:['⟳ Rotate selected',()=>S.P.forEach(p=>{if(p.sel)p.rot=(p.rot+90)%360})],delsel:['✕ Delete selected',()=>S.P.forEach(p=>{if(p.sel){p.del=true;p.sel=false}})],
    rev:['⇅ Reverse order',()=>S.P.reverse()],blank:['▢ Find blank pages',null],reset:['↺ Reset',()=>{S.P.forEach(p=>{p.rot=0;p.del=false;p.sel=false});S.P.sort((a,b)=>a.key-b.key);const seen=new Set();S.P=S.P.filter(p=>{const k=p.r.id+':'+p.i;if(seen.has(k))return false;seen.add(k);return true})}]};
  pn.innerHTML=`<div class="pd-tools">${(mode.bar||[]).map(b=>`<button class="pdb sm" type="button" data-bar="${b}">${E(bars[b][0])}</button>`).join('')}<span class="sp"></span><small class="pd-note" id="pdGC" style="margin:0"></small></div>
    <p class="pd-note" style="margin:0 0 8px">${E(mode.hint||'')}</p><div class="pd-grid" id="pdGrid"></div>`;
  qa('[data-bar]',pn).forEach(b=>b.onclick=async()=>{const k=b.dataset.bar;if(k==='blank'){b.disabled=true;await findBlank();b.disabled=false}else bars[k][1]();draw()});
  const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);thumb(e.target)}}),{root:null,rootMargin:'300px'}):null;
  function draw(){const g=q('#pdGrid');if(!g)return;
    g.innerHTML=S.P.map((p,k)=>`<div class="pd-pg${p.sel?' sel':''}${p.del?' del':''}" data-k="${k}" draggable="true"><span class="tick">✓</span>${multi?`<span class="src">${String.fromCharCode(65+recs.indexOf(p.r))}</span>`:''}
      <div class="th" data-th="${p.r.id}:${p.i}" data-rot="${p.rot}" title="Page ${p.i+1}${multi?' of '+E(p.r.name):''}"></div>
      <div class="no"><b>${k+1}</b>${(k!==p.i||multi)?`<span>(p.${p.i+1}${multi?' '+String.fromCharCode(65+recs.indexOf(p.r)):''})</span>`:''}${p.rot?`<span>⟳${p.rot}°</span>`:''}</div>
      <div class="ac">${(mode.acts||['l','r','rotl','rotr','dup','del']).map(a=>({l:`<button type="button" data-a="l" title="Move earlier"${k?'':' disabled'}>◀</button>`,r:`<button type="button" data-a="r" title="Move later"${k<S.P.length-1?'':' disabled'}>▶</button>`,
        rotl:'<button type="button" data-a="rotl" title="Rotate left">⟲</button>',rotr:'<button type="button" data-a="rotr" title="Rotate right">⟳</button>',dup:'<button type="button" data-a="dup" title="Duplicate">⧉</button>',
        del:`<button type="button" data-a="del" title="${p.del?'Keep':'Delete'}">${p.del?'↺':'✕'}</button>`})[a]||'').join('')}</div></div>`).join('');
    qa('.pd-pg',g).forEach(el=>{const k=+el.dataset.k;const p=S.P[k];const th=q('.th',el);
      if(io)io.observe(th);else thumb(th);
      th.onclick=()=>{if(mode.click==='rot')p.rot=(p.rot+90)%360;else if(mode.click==='del')p.del=!p.del;else if(mode.click==='dup')S.P.splice(k+1,0,Object.assign({},p,{key:Math.random(),sel:false}));else p.sel=!p.sel;draw()};
      qa('[data-a]',el).forEach(b=>b.onclick=e=>{e.stopPropagation();const a=b.dataset.a;
        if(a==='l'&&k){[S.P[k-1],S.P[k]]=[S.P[k],S.P[k-1]]}else if(a==='r'&&k<S.P.length-1){[S.P[k+1],S.P[k]]=[S.P[k],S.P[k+1]]}
        else if(a==='rotl')p.rot=(p.rot+270)%360;else if(a==='rotr')p.rot=(p.rot+90)%360;else if(a==='dup')S.P.splice(k+1,0,Object.assign({},p,{key:Math.random(),sel:false}));else if(a==='del')p.del=!p.del;draw()});
      el.ondragstart=e=>{S.dragK=k;el.classList.add('drag');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','p')}catch(x){}};
      el.ondragend=()=>{el.classList.remove('drag');qa('.pd-pg.over',g).forEach(x=>x.classList.remove('over'))};
      el.ondragover=e=>{if(S.dragK==null)return;e.preventDefault();el.classList.add('over')};el.ondragleave=()=>el.classList.remove('over');
      el.ondrop=e=>{if(S.dragK==null)return;e.preventDefault();e.stopPropagation();const [m]=S.P.splice(S.dragK,1);S.P.splice(k,0,m);S.dragK=null;draw()}});
    const kept=S.P.filter(p=>!p.del).length,sel=S.P.filter(p=>p.sel).length;const gc=q('#pdGC');if(gc)gc.textContent=`${S.P.length} page${S.P.length>1?'s':''}${kept<S.P.length?` · ${S.P.length-kept} to delete`:''}${sel?` · ${sel} selected`:''}`;
    if(mode.change)mode.change()}
  async function findBlank(){stat('Looking for blank pages…');let n=0;for(const p of S.P){const d=await pjDoc(p.r);const pg=await d.getPage(p.i+1);const vp=pg.getViewport({scale:1});const c=await render(pg,90/vp.width);
      const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0;for(let i=0;i<px.length;i+=4){if(px[i]<225||px[i+1]<225||px[i+2]<225)ink++}
      const blank=ink/(px.length/4)<0.004;if(blank){n++;if(mode.click==='del')p.del=true;else p.sel=true}await tick()}
    stat(n?`${n} blank page${n>1?'s':''} found and marked`:'No blank pages found')}
  S.gridDraw=draw;draw()}
const THC=new Map();
async function thumb(el){const [rid,i]=el.dataset.th.split(':');const r=S.files.find(x=>String(x.id)===rid);if(!r)return;const key=rid+':'+i;
  try{let url=THC.get(key);if(!url){const d=await pjDoc(r);const pg=await d.getPage(+i+1);const vp=pg.getViewport({scale:1});const c=await render(pg,Math.min(2,260/Math.max(vp.width,vp.height)));url=c.toDataURL('image/jpeg',.8);THC.set(key,url);if(THC.size>600)THC.delete(THC.keys().next().value)}
    const rot=+el.dataset.rot||0;
    el.innerHTML=`<img src="${url}" alt="Page ${+i+1}" style="transform:rotate(${rot}deg)${rot%180?';max-height:110px;max-width:110px':''}">`}catch(e){el.textContent='⚠'}}
function kept(){return(S.P||[]).filter(p=>!p.del)}

/* ---------------- signature (remembered; travels in backups and sync files) ---------------- */
const SIGK='nd_pdf_sig';
function sigGet(){const v=LS.get(SIGK,null);return v&&v.img?v:null}
function sigSet(img){LS.set(SIGK,{img:img||null,t:Date.now()});try{(window.ND8&&ND8.state)&&(ND8.state.lastChange=Date.now())}catch(e){}}
function sigPack(since){const v=LS.get(SIGK,null);if(!v)return null;if(since&&(v.t||0)<=since)return null;return v}
function sigMerge(x){if(!x||typeof x!=='object'||!('img' in x))return 0;if(x.img!=null&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x.img))return 0;
  const cur=LS.get(SIGK,null);if(cur&&(cur.t||0)>=(x.t||0))return 0;LS.set(SIGK,{img:x.img||null,t:x.t||Date.now()});return 1}

/* ---------------- placement in the app ---------------- */
function view(){if(q('#vPdf'))return;const vs=q('#views');if(!vs)return;const sec=document.createElement('section');sec.className='view';sec.id='vPdf';vs.appendChild(sec);
  try{NDV.pdf=['vPdf','mPdf','PDF tools','Merge, split, organise, convert, stamp, sign and inspect PDFs – on this device, nothing is uploaded']}catch(e){}
  /* drop a PDF anywhere on the PDF tools screen */
  sec.addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();const d=q('#pdDrop');if(d)d.classList.add('on')}});
  sec.addEventListener('dragleave',e=>{if(e.target===sec){const d=q('#pdDrop');if(d)d.classList.remove('on')}});
  sec.addEventListener('drop',e=>{if(!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();const d=q('#pdDrop');if(d)d.classList.remove('on');const fs=[...e.dataTransfer.files];
    if(S.t&&!S.t.noFiles)addFiles(fs);else{S.carry=fs;home();say('Now pick a tool')}});
  home()}
function railBtn(){const rail=q('#rail');if(!rail||q('#mPdf'))return;const b=document.createElement('button');b.id='mPdf';b.type='button';b.dataset.v='pdf';b.title='PDF tools – merge, split, convert, stamp, sign';
  b.innerHTML='<i>📑</i><span>PDF</span><b class="d6t">PDF tools</b>';b.onclick=()=>ndView('pdf');const at=q('#mTools');if(at&&at.parentNode)at.parentNode.insertBefore(b,at);else rail.appendChild(b)}
function nxItem(){const nav=q('#nxNav');if(!nav||q('#nxNav [data-k="pdf"]'))return;const at=q('#nxNav [data-k="@reader"]')||q('#nxNav [data-k="tools"]');if(!at)return;
  const b=document.createElement('button');b.type='button';b.className='nxi';b.dataset.k='pdf';b.title='PDF tools – merge, split, convert, stamp, sign, inspect';
  b.innerHTML='<span class="ic">📑</span><span class="lb">PDF tools</span><span class="bd" data-bd="pdf" hidden></span>';
  b.onclick=()=>{document.body.classList.remove('nx-open');ndView('pdf');if(S.t)home()};at.after(b);b.classList.toggle('on',typeof ndCurView!=='undefined'&&ndCurView==='pdf')}
function addAct(t){try{if(typeof ACTS==='undefined'||!Array.isArray(ACTS)||t.soon)return;const nm='PDF: '+t.name;if(ACTS.some(a=>a[1]===nm))return;
  ACTS.push(['📑',nm,t.desc,'pdf '+t.name+' '+(t.kw||''),()=>open(t.id)])}catch(e){}}
function boot(){view();railBtn();nxItem();setTimeout(nxItem,1500);
  try{if(typeof ACTS!=='undefined'&&Array.isArray(ACTS)&&!ACTS.some(a=>a[1]==='PDF tools'))ACTS.push(['📑','PDF tools','merge, split, rotate, convert, stamp, sign, inspect – offline','pdf tools merge split compress convert sign',()=>{ndView('pdf');home()}])}catch(e){}
  T.forEach(addAct)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

window.NDPDF={add,open,home,tool,tools:()=>T.slice(),files:()=>S.files,state:S,
  /* helpers for the tool files */
  H:{q,qa,E,say,tick,mm,PT_MM,size,base,pad,dmy,LS,lib,pjs,rec,pjDoc,plDoc,newDoc,out,pageCount,render,toBlob,blobBytes,bitmap,imgFor,frame,rgb,fonts,encodable,label,textWidth,place,
     ranges,pages,seq,build,fileOut,zip,save,printHTML,kept,grid:()=>S.gridDraw&&S.gridDraw(),stat,run,repaint},
  sigGet,sigSet,sigPack,sigMerge,
  /* open files in PDF tools from elsewhere in the app */
  openWith(files,id){const fs=(files||[]).map(f=>f instanceof File?f:new File([f.data||f.blob||f],f.name||'document.pdf',{type:f.type||'application/pdf'}));try{ndView('pdf')}catch(e){}
    if(id&&tool(id))open(id,fs);else{S.carry=fs;home()}}};
})();
