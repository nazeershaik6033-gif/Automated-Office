/* =====================================================================
   EPFO Desk · PDF TOOLS – shortcuts from the rest of the app
   - a 📑 button next to "Open PDF / Open file" on circulars, office orders,
     e-mail timelines and member ledgers: it loads the file the same way
     the app does (memory or pen-drive folder) and hands it to PDF tools
   - after any PDF opens in a new tab: a short "Use in PDF tools" chip
   - the 📷 reader gets a "📑 PDF tools" button for the files dropped in it
   - PDF tools ▸ "no text" (scans) offers the 📷 reader for OCR
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;const {q,qa,E,say}=P.H;
const isPdfBlob=async b=>{try{if(/pdf/i.test(b.type||''))return true;const h=new Uint8Array(await b.slice(0,5).arrayBuffer());return h[0]===0x25&&h[1]===0x50&&h[2]===0x44&&h[3]===0x46}catch(e){return false}};
const nameOf=b=>(b&&b.name)||'document.pdf';

/* remember the last few file blobs turned into links, so a PDF the app opens can be picked up */
const SEEN=new Map();const _cou=URL.createObjectURL.bind(URL);
URL.createObjectURL=function(o){const u=_cou(o);try{if(o instanceof Blob&&o.size>4&&!/^image\/|^text\/|javascript|json/i.test(o.type||'')){SEEN.set(u,o);while(SEEN.size>8)SEEN.delete(SEEN.keys().next().value)}}catch(e){}return u};
let GRAB=0;const _open=window.open;
window.open=function(u){const b=typeof u==='string'?SEEN.get(u):null;
  if(b&&Date.now()<GRAB){GRAB=0;isPdfBlob(b).then(ok=>{if(ok)P.openWith([new File([b],nameOf(b),{type:'application/pdf'})]);else{say('That file is not a PDF');_open.call(window,u,'_blank')}});return null}
  const w=_open.apply(window,arguments);if(b)isPdfBlob(b).then(ok=>{if(ok)chip(b)});return w};

function chip(b){let c=q('#pdChip');if(c)c.remove();c=document.createElement('div');c.id='pdChip';
  c.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:1250;background:var(--panel,#fff);color:var(--ink,#222);border:1px solid var(--line,#ddd);border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.18);display:flex;gap:8px;align-items:center;font-size:13px';
  c.innerHTML=`<span>📄 ${E(nameOf(b))}</span><button type="button" style="border:0;background:var(--accent,#1f4e79);color:#fff;border-radius:8px;padding:6px 10px;font:inherit;font-weight:600;cursor:pointer">📑 Use in PDF tools</button><button type="button" aria-label="Close" style="border:0;background:none;font-size:16px;cursor:pointer;color:inherit">✕</button>`;
  const [go,x]=qa('button',c);go.onclick=()=>{c.remove();P.openWith([new File([b],nameOf(b),{type:'application/pdf'})])};x.onclick=()=>c.remove();document.body.appendChild(c);setTimeout(()=>c.remove(),9000)}

/* 📑 buttons next to the app's own "open file" buttons */
const SEL='#cvOpen,#ovOpen,[data-tf],[data-a="pdf"]';
function buttons(){qa(SEL).forEach(o=>{if(o.__pd||o.closest('#vPdf')||!/open/i.test(o.textContent||''))return;o.__pd=1;const b=document.createElement('button');b.type='button';b.className=o.className.replace(/\bpri\b/,'').trim()||'btn sm';b.classList.add('nd-pdft');
    b.title='Open this file in PDF tools (merge, split, sign, stamp …)';b.textContent='📑 PDF tools';b.onclick=e=>{e.preventDefault();e.stopPropagation();GRAB=Date.now()+8000;o.click()};o.after(b)})}
let tm=0;new MutationObserver(()=>{if(tm)return;tm=requestAnimationFrame(()=>{tm=0;buttons()})}).observe(document.documentElement,{childList:true,subtree:true});

/* the 📷 reader: remember what was put into it */
let RDF=[];
document.addEventListener('change',e=>{const i=e.target;if(i&&i.type==='file'&&i.files&&i.files.length&&(i.closest('#nxRd')||document.querySelector('#nxRd')&&!i.isConnected))RDF=RDF.concat([...i.files])},true);
document.addEventListener('drop',e=>{if(e.target&&e.target.closest&&e.target.closest('#nxRd')&&e.dataTransfer&&e.dataTransfer.files.length)RDF=RDF.concat([...e.dataTransfer.files])},true);
function readerBtn(){const m=q('#nxRd');if(!m){RDF=[];return}if(q('#nxRdPdf',m))return;const go=q('#nxRdGo',m);if(!go)return;const b=document.createElement('button');b.type='button';b.className='nxb';b.id='nxRdPdf';b.textContent='📑 PDF tools';
  b.title='Use these photos / PDFs in PDF tools – merge into one PDF, rotate, sign …';b.onclick=()=>{const fs=RDF.slice();try{m.close()}catch(e){m.remove()}if(fs.length)P.openWith(fs,fs.every(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png)$/i.test(f.name))?'img2pdf':null);else{try{ndView('pdf');P.home()}catch(e){}}};go.before(b)}
new MutationObserver(()=>readerBtn()).observe(document.body,{childList:true});

/* scans have no text: offer the reader (OCR) from PDF tools */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ocr]');if(!b)return;const f=P.files()[0];if(f&&window.NDX&&NDX.readerOpen)NDX.readerOpen({files:[f.file||new File([f.bytes],f.name,{type:'application/pdf'})]})});
})();
