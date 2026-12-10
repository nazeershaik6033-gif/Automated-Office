/* =====================================================================
   EPFO Desk · PDF TOOLS – convert, read and view
   pictures → PDF · PDF → JPG / PNG / WebP · screenshot · images inside ·
   PDF → text / HTML · word count · text / Markdown / HTML / Excel → PDF ·
   attachments · viewer with search · presentation mode
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;const H=P.H;const {q,qa,E,say,mm,base,pages,fileOut,pjDoc,plDoc,newDoc,out,lib,render,toBlob,blobBytes,tick,size}=H;
const first=c=>c.files[0];
const PAPER={A4:[595.28,841.89],Letter:[612,792],Legal:[612,1008],A3:[841.89,1190.55],A5:[419.53,595.28]};

/* ---------------- pictures → PDF ---------------- */
P.add({id:'img2pdf',g:'conv',ic:'🖼',name:'Pictures to PDF',desc:'Combine photos and scans (JPG, PNG, iPhone HEIC) into one PDF',kw:'jpg jpeg png heic photo scan image images convert camera',accept:'img',multi:true,dropIc:'🖼',dropText:'Choose photos or scans',
  long:'Put photos and scans into one PDF – one picture per page. iPhone HEIC photos are converted on the spot. Use ▲ ▼ to set the order.',
  opts:[{k:'size',t:'seg',l:'Page size',v:'A4',o:[['A4','A4'],['Letter','Letter'],['fit','Same as picture']]},{k:'or',t:'sel',l:'Direction',v:'auto',o:[['auto','Follow each picture'],['port','Portrait'],['land','Landscape']],show:o=>o.size!=='fit'},
    {k:'m',t:'seg',l:'Margin',v:'5',o:[['0','None'],['5','Small'],['12','Normal']],show:o=>o.size!=='fit'},{k:'small',t:'chk',l:'Make it smaller (for e-mail / upload)',v:true,hint:'Pictures are kept up to about 200 dpi on A4.'},{k:'name',t:'text',l:'File name',v:'',ph:'pictures'}],
  async run(c){const doc=await newDoc();let k=0;for(const r of c.files){c.stat(`Adding picture ${++k} of ${c.files.length}…`);await tick();
      const im=await H.imgFor(r,c.o.small?{max:2000,quality:.82,jpeg:!/png/i.test(r.type)}:{max:5000,quality:.92});const img=im.png?await doc.embedPng(im.bytes):await doc.embedJpg(im.bytes);
      if(c.o.size==='fit'){const s=Math.min(1,1400/Math.max(im.w,im.h))*.75;const p=doc.addPage([im.w*s,im.h*s]);p.drawImage(img,{x:0,y:0,width:im.w*s,height:im.h*s});continue}
      const [pw,ph]=PAPER[c.o.size]||PAPER.A4;const land=c.o.or==='land'||(c.o.or==='auto'&&im.w>im.h);const W=land?ph:pw,Hh=land?pw:ph;const m=mm(+c.o.m||0);const p=doc.addPage([W,Hh]);
      const s=Math.min((W-2*m)/im.w,(Hh-2*m)/im.h);p.drawImage(img,{x:(W-im.w*s)/2,y:(Hh-im.h*s)/2,width:im.w*s,height:im.h*s})}
    const nm=(c.o.name||'').trim()||(c.files.length===1?base(c.files[0].name):'pictures');return{files:[fileOut(nm.replace(/\.pdf$/i,'')+'.pdf',await out(doc))],msg:`${c.files.length} page${c.files.length>1?'s':''}`}}});

/* ---------------- PDF → pictures ---------------- */
const FMT={jpg:['image/jpeg','jpg'],png:['image/png','png'],webp:['image/webp','webp']};
async function toImages(c,fmt){const r=first(c);const d=await pjDoc(r);const ix=pages(c.o.rg,d.numPages);const dpi=+c.o.dpi||150;const [mime,ext]=FMT[fmt]||FMT.jpg;const L=[];
  for(const i of ix){c.stat(`Page ${i+1} of ${d.numPages}…`);const pg=await d.getPage(i+1);const cv=await render(pg,dpi/72);const b=await toBlob(cv,mime,fmt==='png'?undefined:(+c.o.q||85)/100);
    if(b.type!==mime)throw new Error(`This browser cannot make ${ext.toUpperCase()} pictures – choose PNG or JPG`);cv.width=cv.height=1;
    L.push(fileOut(`${base(r.name)}_p${i+1}.${ext}`,b,mime));await tick()}
  return{files:L,msg:`${L.length} picture${L.length>1?'s':''} at ${dpi} dpi`,zipName:base(r.name)+'_'+ext}}
const imgOpts=fmt=>[...(fmt?[]:[{k:'fmt',t:'seg',l:'Picture type',v:'jpg',o:[['jpg','JPG'],['png','PNG'],['webp','WebP']]}]),
  {k:'dpi',t:'sel',l:'Sharpness',v:'150',o:[['72','72 dpi – screen'],['100','100 dpi'],['150','150 dpi – normal'],['200','200 dpi'],['300','300 dpi – print']]},
  {k:'q',t:'range',l:'Quality',v:85,min:40,max:100,step:5,fmt:v=>v+'%',show:o=>(fmt||o.fmt)!=='png'},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}];
P.add({id:'pdf2img',g:'conv',ic:'🖼',name:'PDF to pictures',desc:'Turn pages into JPG, PNG or WebP at any sharpness',kw:'jpg png webp image picture export convert render',accept:'pdf',opts:imgOpts(null),run:c=>toImages(c,c.o.fmt||'jpg')});
P.add({id:'pdf2jpg',g:'conv',ic:'🟧',name:'PDF to JPG',desc:'Pages as JPEG pictures',kw:'jpeg image',accept:'pdf',opts:imgOpts('jpg'),run:c=>toImages(c,'jpg')});
P.add({id:'pdf2png',g:'conv',ic:'🟦',name:'PDF to PNG',desc:'Pages as lossless PNG pictures',kw:'image lossless',accept:'pdf',opts:imgOpts('png'),run:c=>toImages(c,'png')});
P.add({id:'pdf2webp',g:'conv',ic:'🟩',name:'PDF to WebP',desc:'Pages as small WebP pictures (where the browser can)',kw:'image webp',accept:'pdf',opts:imgOpts('webp'),run:c=>toImages(c,'webp')});

/* ---------------- screenshot of a region ---------------- */
const SH={sel:null,pg:1};
P.add({id:'shot',g:'conv',ic:'📸',name:'PDF screenshot',desc:'Capture part of a page as a crisp PNG',kw:'snip clip capture region crop picture',accept:'pdf',
  long:'Drag a box over the part of the page you want. It is saved as a sharp PNG picture.',
  opts:[{k:'dpi',t:'sel',l:'Sharpness',v:'200',o:[['100','100 dpi'],['150','150 dpi'],['200','200 dpi'],['300','300 dpi'],['400','400 dpi']]}],runLabel:'Save picture',
  async panel(c,el){const r=first(c);if(!r){el.innerHTML='';return}const d=await pjDoc(r);if(c.live&&!c.live())return;SH.pg=Math.min(SH.pg,d.numPages)||1;SH.sel=null;
    el.innerHTML=`<div class="pd-tools"><button class="pdb sm" type="button" data-pv>◀</button><span>Page <input type="number" min="1" max="${d.numPages}" value="${SH.pg}" style="width:60px" data-pn> of ${d.numPages}</span><button class="pdb sm" type="button" data-nx>▶</button><span class="sp"></span><button class="pdb sm" type="button" data-all>Whole page</button></div><div class="pd-stage" id="pdStage"><canvas></canvas><div class="pd-selr" hidden></div></div><p class="pd-note">Drag over the page to choose the area.</p>`;
    const stg=q('#pdStage',el),cv=q('canvas',stg),box=q('.pd-selr',stg);
    const draw=async()=>{SH.sel=null;box.hidden=true;const pg=await d.getPage(SH.pg);const vp=pg.getViewport({scale:1});const w=Math.min(el.clientWidth||800,900);await render(pg,w/vp.width*(window.devicePixelRatio||1),cv);cv.style.width=w+'px'};
    q('[data-pv]',el).onclick=()=>{if(SH.pg>1){SH.pg--;q('[data-pn]',el).value=SH.pg;draw()}};q('[data-nx]',el).onclick=()=>{if(SH.pg<d.numPages){SH.pg++;q('[data-pn]',el).value=SH.pg;draw()}};
    q('[data-pn]',el).onchange=e=>{SH.pg=Math.max(1,Math.min(d.numPages,+e.target.value||1));draw()};q('[data-all]',el).onclick=()=>{SH.sel=null;box.hidden=true};
    let st=null;const pos=e=>{const b=cv.getBoundingClientRect();return[Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))]};
    stg.onpointerdown=e=>{st=pos(e);stg.setPointerCapture(e.pointerId)};
    stg.onpointermove=e=>{if(!st)return;const p=pos(e);const s={x:Math.min(st[0],p[0]),y:Math.min(st[1],p[1]),w:Math.abs(p[0]-st[0]),h:Math.abs(p[1]-st[1])};SH.sel=s;
      box.hidden=false;Object.assign(box.style,{left:s.x*100+'%',top:s.y*100+'%',width:s.w*100+'%',height:s.h*100+'%'})};
    stg.onpointerup=()=>{st=null;if(SH.sel&&(SH.sel.w<.01||SH.sel.h<.01)){SH.sel=null;box.hidden=true}};await draw()},
  async run(c){const r=first(c);const d=await pjDoc(r);const pg=await d.getPage(SH.pg);const cv=await render(pg,(+c.o.dpi||200)/72);const s=SH.sel||{x:0,y:0,w:1,h:1};
    const o=document.createElement('canvas');o.width=Math.max(1,Math.round(s.w*cv.width));o.height=Math.max(1,Math.round(s.h*cv.height));o.getContext('2d').drawImage(cv,s.x*cv.width,s.y*cv.height,o.width,o.height,0,0,o.width,o.height);
    return{files:[fileOut(`${base(r.name)}_p${SH.pg}_snip.png`,await toBlob(o,'image/png'),'image/png')],msg:`${o.width} × ${o.height} pixels`}}});

/* ---------------- pictures inside a PDF ---------------- */
function objCanvas(o){const c=document.createElement('canvas');c.width=o.width;c.height=o.height;const x=c.getContext('2d');if(o.bitmap){x.drawImage(o.bitmap,0,0);return c}
  const id=x.createImageData(o.width,o.height),d=id.data,s=o.data,n=o.width*o.height;if(!s)return null;
  if(o.kind===3)d.set(s.subarray(0,n*4));else if(o.kind===2){for(let i=0,j=0;i<n;i++,j+=3){d[i*4]=s[j];d[i*4+1]=s[j+1];d[i*4+2]=s[j+2];d[i*4+3]=255}}
  else if(o.kind===1){const rb=(o.width+7)>>3;for(let y=0;y<o.height;y++)for(let xx=0;xx<o.width;xx++){const v=(s[y*rb+(xx>>3)]>>(7-(xx&7)))&1?255:0;const i=(y*o.width+xx)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}}else return null;
  x.putImageData(id,0,0);return c}
const getObj=(pg,id)=>new Promise(res=>{const st=String(id).startsWith('g_')?pg.commonObjs:pg.objs;let done=false;const ok=v=>{if(!done){done=true;res(v)}};
  try{st.get(id,ok)}catch(e){try{ok(st.get(id))}catch(x){ok(null)}}setTimeout(()=>ok(null),8000)});
P.add({id:'images',g:'conv',ic:'🧩',name:'Extract pictures',desc:'Save the pictures embedded inside a PDF',kw:'images photos extract embedded save logos',accept:'pdf',
  opts:[{k:'fmt',t:'seg',l:'Save as',v:'png',o:[['png','PNG'],['jpg','JPG']]},{k:'min',t:'num',l:'Skip pictures smaller than (pixels)',v:40,min:0},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}],runLabel:'Extract pictures',
  async run(c){const r=first(c);const d=await pjDoc(r);const PJ=window.pdfjsLib;const O=PJ.OPS;const ix=pages(c.o.rg,d.numPages);const L=[];const seen=new Set();const mn=+c.o.min||0;
    for(const i of ix){c.stat(`Looking at page ${i+1}…`);const pg=await d.getPage(i+1);const ops=await pg.getOperatorList();let k=0;
      for(let j=0;j<ops.fnArray.length;j++){const fn=ops.fnArray[j];let o=null,key=null;
        if(fn===O.paintImageXObject||fn===O.paintImageXObjectRepeat){key=ops.argsArray[j][0];if(seen.has(key))continue;seen.add(key);o=await getObj(pg,key)}
        else if(fn===O.paintInlineImageXObject){o=ops.argsArray[j][0]}else continue;
        if(!o||o.width<mn||o.height<mn)continue;const cv=objCanvas(o);if(!cv)continue;k++;
        const jpg=c.o.fmt==='jpg';if(jpg){const t=document.createElement('canvas');t.width=cv.width;t.height=cv.height;const x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.width,t.height);x.drawImage(cv,0,0);
          L.push(fileOut(`${base(r.name)}_p${i+1}_${k}.jpg`,await toBlob(t,'image/jpeg',.92),'image/jpeg'))}else L.push(fileOut(`${base(r.name)}_p${i+1}_${k}.png`,await toBlob(cv,'image/png'),'image/png'))}
      pg.cleanup();await tick()}
    if(!L.length)throw new Error('No pictures found in '+(ix.length<d.numPages?'these pages':'this PDF')+' (scanned pages count as one picture each only if they were made that way).');
    return{files:L,msg:`${L.length} picture${L.length>1?'s':''} found`,zipName:base(r.name)+'_pictures'}}});

/* ---------------- text ---------------- */
async function lines(pg){const tc=await pg.getTextContent();const rows=[];
  for(const it of tc.items){if(!('str' in it))continue;const y=it.transform[5],x=it.transform[4],h=Math.abs(it.transform[3])||it.height||10;let row=rows.find(r=>Math.abs(r.y-y)<Math.max(2,Math.min(h,r.h)*.5));
    if(!row){row={y,h,it:[]};rows.push(row)}row.it.push({x,s:it.str,w:it.width||0,h,f:it.fontName});if(it.hasEOL)row.eol=true}
  rows.sort((a,b)=>b.y-a.y);return rows.map(r=>{r.it.sort((a,b)=>a.x-b.x);let s='',end=null;for(const t of r.it){if(end!=null&&t.x-end>t.h*.2&&!/\s$/.test(s)&&!/^\s/.test(t.s))s+=' ';s+=t.s;end=t.x+t.w}
    return{y:r.y,h:r.h,x:r.it.length?r.it[0].x:0,text:s.replace(/\s+/g,' ').trim()}}).filter(l=>l.text)}
async function allText(c,r){const d=await pjDoc(r);const ix=pages(c.o&&c.o.rg,d.numPages);const out=[];for(const i of ix){const pg=await d.getPage(i+1);out.push({i,lines:await lines(pg)});pg.cleanup();if(i%10===9){c.stat&&c.stat(`Reading page ${i+1}…`);await tick()}}return{d,pages:out}}
const copyBtn=text=>({html:'',wire:o=>{const b=q('[data-copy]',o);if(b)b.onclick=()=>{try{navigator.clipboard.writeText(text).then(()=>say('Copied'))}catch(e){}}}});
P.add({id:'pdf2text',g:'conv',ic:'📝',name:'PDF to text',desc:'Take out the text of every page',kw:'txt text copy extract words',accept:'pdf',
  opts:[{k:'marks',t:'chk',l:'Mark where each page starts',v:true},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}],runLabel:'Get the text',
  async run(c){const r=first(c);const {pages:pg}=await allText(c,r);const txt=pg.map(p=>(c.o.marks?`--- Page ${p.i+1} ---\n`:'')+p.lines.map(l=>l.text).join('\n')).join('\n\n');
    const empty=!txt.replace(/--- Page \d+ ---/g,'').trim();const w=copyBtn(txt);
    return{files:empty?[]:[fileOut(base(r.name)+'.txt',new Blob([txt],{type:'text/plain;charset=utf-8'}),'text/plain')],msg:empty?'':`${txt.length.toLocaleString('en-IN')} characters`,
      html:empty?'<p><b>No text found.</b> This looks like a scanned PDF. <button class="pdb sm" type="button" data-ocr>📷 Read it with OCR</button></p>':`<div class="pd-tools"><b>Text</b><span class="sp"></span><button class="pdb sm" type="button" data-copy>⧉ Copy all</button></div><div class="pd-pre">${E(txt.slice(0,60000))}${txt.length>60000?'\n…':''}</div>`,wire:w.wire}}});
P.add({id:'pdf2html',g:'conv',ic:'🌐',name:'PDF to HTML',desc:'Turn the text into a simple web page',kw:'html web page convert',accept:'pdf',runLabel:'Make HTML',
  async run(c){const r=first(c);const {pages:pg}=await allText(c,r);const all=pg.flatMap(p=>p.lines.map(l=>l.h));const body=all.length?all.slice().sort((a,b)=>a-b)[Math.floor(all.length/2)]:10;
    let h='';for(const p of pg){h+=`<section class="page" id="page-${p.i+1}">\n`;let para=[];const flush=()=>{if(para.length){h+=`<p>${E(para.join(' '))}</p>\n`;para=[]}};let prevY=null;
      for(const l of p.lines){const big=l.h>body*1.35;if(big){flush();h+=`<h${l.h>body*1.8?2:3}>${E(l.text)}</h${l.h>body*1.8?2:3}>\n`}else{if(prevY!=null&&prevY-l.y>l.h*1.9)flush();para.push(l.text)}prevY=l.y}
      flush();h+='</section>\n'}
    const doc=`<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(base(r.name))}</title>\n<style>body{font:16px/1.6 system-ui,Segoe UI,sans-serif;max-width:820px;margin:2em auto;padding:0 1em;color:#222}section.page{border-bottom:1px dashed #ccc;padding-bottom:1em;margin-bottom:1em}h2,h3{line-height:1.25}</style></head><body>\n${h}</body></html>\n`;
    return{files:[fileOut(base(r.name)+'.html',new Blob([doc],{type:'text/html;charset=utf-8'}),'text/html')],msg:`${pg.length} page${pg.length>1?'s':''}`}}});
P.add({id:'words',g:'conv',ic:'🔤',name:'PDF word counter',desc:'Words, characters, reading time and per-page counts',kw:'count words characters length reading time',accept:'pdf',auto:true,runLabel:'Count again',
  async run(c){const r=first(c);const {pages:pg}=await allText(c,r);const per=pg.map(p=>{const t=p.lines.map(l=>l.text).join(' ');return{i:p.i,w:(t.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)||[]).length,ch:t.length,ns:t.replace(/\s/g,'').length}});
    const W=per.reduce((a,x)=>a+x.w,0),C=per.reduce((a,x)=>a+x.ch,0),N=per.reduce((a,x)=>a+x.ns,0);const mx=Math.max(1,...per.map(x=>x.w));const mins=Math.max(1,Math.round(W/200));
    return{html:`<div class="kv"><span>Words</span><b>${W.toLocaleString('en-IN')}</b><span>Characters</span><b>${C.toLocaleString('en-IN')} (${N.toLocaleString('en-IN')} without spaces)</b><span>Pages</span><b>${per.length}</b><span>Reading time</span><b>about ${mins} minute${mins>1?'s':''}</b><span>Speaking time</span><b>about ${Math.max(1,Math.round(W/130))} minute${Math.max(1,Math.round(W/130))>1?'s':''}</b></div>
      ${W?'':'<p><b>No text found</b> – a scanned PDF needs 📷 Read photos & PDFs (OCR) first.</p>'}<h4>Per page</h4><table><tr><th>Page</th><th>Words</th><th style="width:50%"></th><th>Characters</th></tr>${per.map(x=>`<tr><td>${x.i+1}</td><td>${x.w}</td><td><div class="bar" style="width:${x.w/mx*100}%"></div></td><td>${x.ch}</td></tr>`).join('')}</table>`}}});

/* ---------------- text / Markdown / HTML → PDF ---------------- */
function wrap(font,text,size,maxW){const out=[];for(const para of String(text).replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){if(!para.trim()){out.push('');continue}let line='';
    for(const w of para.split(/(\s+)/)){const t=line+w;if(font.widthOfTextAtSize(t.trimEnd(),size)<=maxW){line=t;continue}
      if(line.trim())out.push(line.trimEnd());let rest=w.trimStart();while(font.widthOfTextAtSize(rest,size)>maxW){let k=rest.length;while(k>1&&font.widthOfTextAtSize(rest.slice(0,k),size)>maxW)k--;out.push(rest.slice(0,k));rest=rest.slice(k)}line=rest}
    out.push(line.trimEnd())}return out}
const textOf=async c=>{const r=c.files[0];if(r)return new TextDecoder().decode(r.bytes);return c.o.text||''};
const htmlPage=(title,body,css)=>`<!doctype html><html><head><meta charset="utf-8"><title>${E(title)}</title><style>@page{size:A4;margin:18mm}body{font:12pt/1.5 "Segoe UI","Nirmala UI","Noto Sans",system-ui,sans-serif;color:#000}
  h1,h2,h3{line-height:1.25;margin:.9em 0 .4em}table{border-collapse:collapse;margin:.6em 0}td,th{border:1px solid #888;padding:4px 7px}pre,code{font-family:Consolas,monospace;background:#f3f3f3}pre{padding:8px;white-space:pre-wrap}
  blockquote{border-left:3px solid #999;margin:0;padding-left:10px;color:#333}img{max-width:100%}thead{display:table-header-group}tr{page-break-inside:avoid}${css||''}</style></head><body>${body}</body></html>`;
async function viaPrint(c,title,html){await H.printHTML(html,title);return{msg:'In the print window choose “Save as PDF” (on iPhone: Share ▸ Save to Files).'}}
P.add({id:'text2pdf',g:'conv',ic:'🅣',name:'Text to PDF',desc:'Turn plain text into a clean, paged PDF',kw:'txt text notepad convert type',accept:'txt',noFiles:false,min:0,dropText:'Choose a .txt file (or type below)',
  opts:[{k:'text',t:'area',l:'Text (if no file chosen)',v:'',ph:'Type or paste text here…'},{k:'font',t:'sel',l:'Font',v:'reg',o:[['reg','Helvetica'],['times','Times'],['mono','Courier (typewriter)']]},{k:'size',t:'num',l:'Size',v:11,min:6,max:30},
    {k:'paper',t:'sel',l:'Paper',v:'A4',o:Object.keys(PAPER).map(k=>[k,k])},{k:'m',t:'num',l:'Margin (mm)',v:20,min:5,max:50},{k:'title',t:'text',l:'Heading (optional)',v:''},{k:'pn',t:'chk',l:'Page numbers',v:true}],runLabel:'Make PDF',
  async run(c){const text=await textOf(c);if(!text.trim())throw new Error('Choose a text file or type some text');const doc=await newDoc();const F=await H.fonts(doc);const font=F[c.o.font]||F.reg;
    if(!H.encodable(font,text.replace(/\s/g,' '))||(c.o.title&&!H.encodable(font,c.o.title))){const body=(c.o.title?`<h2>${E(c.o.title)}</h2>`:'')+`<div style="white-space:pre-wrap;font-size:${+c.o.size||11}pt">${E(text)}</div>`;return viaPrint(c,c.o.title||'text',htmlPage(c.o.title||'text',body))}
    const [W,Hh]=PAPER[c.o.paper]||PAPER.A4;const m=mm(c.o.m),sz=+c.o.size||11,lh=sz*1.35;let pg=null,y=0;const np=()=>{pg=doc.addPage([W,Hh]);y=Hh-m-sz};np();
    if(c.o.title){for(const l of wrap(F.bold,c.o.title,sz*1.4,W-2*m)){pg.drawText(l,{x:m,y,size:sz*1.4,font:F.bold});y-=sz*1.9}y-=sz*.4}
    for(const l of wrap(font,text,sz,W-2*m)){if(y<m){np()}if(l)pg.drawText(l,{x:m,y,size:sz,font});y-=lh}
    if(c.o.pn){const n=doc.getPageCount();doc.getPages().forEach((p,i)=>{const t=`${i+1} / ${n}`;p.drawText(t,{x:W/2-F.reg.widthOfTextAtSize(t,9)/2,y:m/2,size:9,font:F.reg})})}
    return{files:[fileOut((c.files[0]?base(c.files[0].name):'text')+'.pdf',await out(doc))],msg:`${doc.getPageCount()} page${doc.getPageCount()>1?'s':''}`}}});
/* small, safe Markdown → HTML (headings, lists, tables, code, quotes, bold / italic / links) */
function md(src){const esc=E;const inl=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/__([^_]+)__/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<i>$1</i>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g,'$1<i>$2</i>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>');const L=String(src).replace(/\r\n?/g,'\n').split('\n');let h='',i=0;
  while(i<L.length){let l=L[i];if(/^```/.test(l)){let b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;h+=`<pre><code>${esc(b.join('\n'))}</code></pre>`;continue}
    let m;if((m=/^(#{1,6})\s+(.*)$/.exec(l))){h+=`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`;i++;continue}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){h+='<hr>';i++;continue}
    if(/^\s*>/.test(l)){let b=[];while(i<L.length&&/^\s*>/.test(L[i]))b.push(L[i++].replace(/^\s*>\s?/,''));h+=`<blockquote>${md(b.join('\n'))}</blockquote>`;continue}
    if(/^\s*\|.*\|\s*$/.test(l)&&i+1<L.length&&/^\s*\|?\s*:?-{2,}/.test(L[i+1])){const row=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());const hd=row(l);i+=2;let rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(row(L[i++]));
      h+=`<table><thead><tr>${hd.map(x=>`<th>${inl(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${inl(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;continue}
    if(/^\s*([-*+]|\d+[.)])\s+/.test(l)){const ol=/^\s*\d/.test(l);let it=[];while(i<L.length&&/^\s*([-*+]|\d+[.)])\s+/.test(L[i]))it.push(L[i++].replace(/^\s*([-*+]|\d+[.)])\s+/,''));h+=`<${ol?'ol':'ul'}>${it.map(x=>`<li>${inl(x)}</li>`).join('')}</${ol?'ol':'ul'}>`;continue}
    if(!l.trim()){i++;continue}let p=[];while(i<L.length&&L[i].trim()&&!/^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+[.)])\s)/.test(L[i]))p.push(L[i++]);h+=`<p>${inl(p.join(' '))}</p>`}
  return h}
P.add({id:'md2pdf',g:'conv',ic:'Ⓜ️',name:'Markdown to PDF',desc:'Print Markdown as a styled PDF (any language)',kw:'markdown md convert',accept:'md',min:0,dropText:'Choose a .md file (or type below)',
  opts:[{k:'text',t:'area',l:'Markdown (if no file chosen)',v:'',ph:'# Heading\n\nSome **bold** text…'}],runLabel:'Make PDF',
  async run(c){const t=await textOf(c);if(!t.trim())throw new Error('Choose a Markdown file or type some text');const nm=c.files[0]?base(c.files[0].name):'document';return viaPrint(c,nm,htmlPage(nm,md(t)))}});
function cleanHTML(src){const d=new DOMParser().parseFromString(String(src),'text/html');d.querySelectorAll('script,iframe,object,embed,frame,frameset,link[rel=import],meta[http-equiv],base,form').forEach(n=>n.remove());
  d.querySelectorAll('*').forEach(n=>{[...n.attributes].forEach(a=>{const v=a.value||'';if(/^on/i.test(a.name)||(/^(href|src|xlink:href|action|formaction|srcdoc)$/i.test(a.name)&&/^\s*(javascript|vbscript|data:text\/html)/i.test(v))||a.name==='srcdoc')n.removeAttribute(a.name)})});
  return'<!doctype html>'+d.documentElement.outerHTML}
P.add({id:'html2pdf',g:'conv',ic:'🌍',name:'HTML to PDF',desc:'Print a web page file (.html) as a PDF – scripts removed',kw:'html web page convert print',accept:'html',min:0,dropText:'Choose an .html file (or paste below)',
  opts:[{k:'text',t:'area',l:'HTML (if no file chosen)',v:'',ph:'<h1>Title</h1><p>Text…</p>'}],runLabel:'Make PDF',
  async run(c){const t=await textOf(c);if(!t.trim())throw new Error('Choose an HTML file or paste some HTML');return viaPrint(c,c.files[0]?base(c.files[0].name):'page',cleanHTML(t))}});

/* ---------------- Excel / CSV → PDF ---------------- */
function csv(text){const rows=[];let row=[],f='',qd=false;text=String(text).replace(/^﻿/,'');const sep=(text.split('\n')[0].match(/;/g)||[]).length>(text.split('\n')[0].match(/,/g)||[]).length?';':(/\t/.test(text.split('\n')[0])?'\t':',');
  for(let i=0;i<text.length;i++){const ch=text[i];if(qd){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++}else qd=false}else f+=ch}else if(ch==='"')qd=true;else if(ch===sep){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=ch}
  if(f!==''||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>String(x).trim()))}
function script(id,test){return new Promise((res,rej)=>{if(test())return res();if(typeof blobURL!=='function')return rej(new Error('PDF table maker missing'));const s=document.createElement('script');s.src=blobURL(id,'text/javascript');
  s.onload=()=>test()?res():rej(new Error('PDF table maker did not start'));s.onerror=()=>rej(new Error('PDF table maker did not start'));document.head.appendChild(s)})}
async function jsPDF(){await script('drJspdf',()=>!!(window.jspdf&&window.jspdf.jsPDF));await script('drAutotable',()=>!!(window.jspdf.jsPDF.API&&window.jspdf.jsPDF.API.autoTable));return window.jspdf.jsPDF}
const cell=v=>v==null?'':typeof v==='object'&&v.d?v.d.split('-').reverse().join('-'):String(v);
P.add({id:'xlsx2pdf',g:'conv',ic:'📊',name:'Excel to PDF',desc:'Turn Excel sheets (.xlsx) and CSV files into PDF tables',kw:'excel xlsx csv spreadsheet sheet table convert',accept:'xlsx',dropIc:'📊',dropText:'Choose an Excel or CSV file',
  opts:[{k:'sheets',t:'seg',l:'Sheets',v:'all',o:[['all','All sheets'],['first','First sheet']]},{k:'or',t:'seg',l:'Direction',v:'auto',o:[['auto','Best fit'],['port','Portrait'],['land','Landscape']]},
    {k:'paper',t:'sel',l:'Paper',v:'a4',o:[['a4','A4'],['legal','Legal'],['a3','A3']]},{k:'fs',t:'num',l:'Text size',v:8,min:5,max:14},{k:'hdr',t:'chk',l:'First row is the heading (repeats on every page)',v:true},{k:'title',t:'chk',l:'Sheet name as title',v:true}],runLabel:'Make PDF',
  async run(c){const r=first(c);let sheets;if(r.kind==='csv'||/\.csv$/i.test(r.name))sheets=[{name:base(r.name),rows:csv(new TextDecoder().decode(r.bytes))}];
    else{if(typeof xlsxRead!=='function')throw new Error('Excel reader missing');const raw=await xlsxRead(r.file||new File([r.bytes],r.name));sheets=(Array.isArray(raw)?raw:Object.values(raw)).map(s=>({name:s.name||'',rows:(s.rows||s||[]).map(row=>Array.from(row||[],cell))}))}
    sheets=sheets.filter(s=>s.rows&&s.rows.length);if(c.o.sheets==='first')sheets=sheets.slice(0,1);if(!sheets.length)throw new Error('The file has no rows');
    const all=sheets.flatMap(s=>s.rows.flat()).join(' ');if(/[^\x00-ɏ‐-€]/.test(all)){/* other scripts: the browser prints them correctly */
      const body=sheets.map(s=>{const w=Math.max(...s.rows.map(x=>x.length));const rr=s.rows.map(x=>Array.from({length:w},(_,k)=>x[k]==null?'':x[k]));const hd=c.o.hdr?rr.shift():null;
        return`${c.o.title?`<h3>${E(s.name)}</h3>`:''}<table style="font-size:${+c.o.fs||8}pt">${hd?`<thead><tr>${hd.map(x=>`<th>${E(x)}</th>`).join('')}</tr></thead>`:''}<tbody>${rr.map(x=>`<tr>${x.map(y=>`<td>${E(y)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}).join('<div style="page-break-after:always"></div>');
      return viaPrint(c,base(r.name),htmlPage(base(r.name),body,`@page{size:${c.o.or==='port'?'A4 portrait':'A4 landscape'};margin:10mm}`))}
    const J=await jsPDF();const wide=Math.max(...sheets.map(s=>Math.max(...s.rows.map(x=>x.length))));const land=c.o.or==='land'||(c.o.or==='auto'&&wide>6);
    const doc=new J({orientation:land?'landscape':'portrait',unit:'pt',format:c.o.paper||'a4'});let firstPage=true;
    for(const s of sheets){const w=Math.max(...s.rows.map(x=>x.length));const rr=s.rows.map(x=>Array.from({length:w},(_,k)=>x[k]==null?'':String(x[k])));const head=c.o.hdr?[rr.shift()]:undefined;
      if(!firstPage)doc.addPage();firstPage=false;let y=30;if(c.o.title&&s.name){doc.setFontSize(12);doc.text(s.name,30,y+6);y+=18}
      doc.autoTable({head,body:rr,startY:y,margin:{left:24,right:24,top:24,bottom:24},styles:{fontSize:+c.o.fs||8,cellPadding:3,overflow:'linebreak'},headStyles:{fillColor:[31,78,121]},theme:'grid',showHead:'everyPage'})}
    const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.text(`${i} / ${n}`,doc.internal.pageSize.getWidth()/2,doc.internal.pageSize.getHeight()-10,{align:'center'})}
    return{files:[fileOut(base(r.name)+'.pdf',doc.output('blob'),'application/pdf')],msg:`${sheets.length} sheet${sheets.length>1?'s':''} · ${n} page${n>1?'s':''}`}}});

/* ---------------- files attached inside a PDF ---------------- */
P.add({id:'attach',g:'conv',ic:'📎',name:'Attachments in a PDF',desc:'List and save files embedded inside a PDF',kw:'attachments embedded files portfolio',accept:'pdf',auto:true,runLabel:'Look again',
  async run(c){const r=first(c);const d=await pjDoc(r);const a=await d.getAttachments();const L=a?Object.values(a):[];
    if(!L.length)return{html:'<p>This PDF has <b>no attached files</b>.</p>'};
    return{files:L.map(x=>fileOut(x.filename||'attachment',new Blob([x.content]))),msg:`${L.length} attached file${L.length>1?'s':''}`,
      html:`<table><tr><th>File</th><th>Size</th><th>Note</th></tr>${L.map(x=>`<tr><td>${E(x.filename)}</td><td>${size(x.content.length)}</td><td>${E(x.description||'')}</td></tr>`).join('')}</table>`}}});

/* ---------------- viewer with search ---------------- */
const VW={z:0,hits:[],cur:-1};
let MWX=null;const mw=t=>{if(!MWX){MWX=document.createElement('canvas').getContext('2d');MWX.font='100px Helvetica, Arial, sans-serif'}return MWX.measureText(t).width};
P.add({id:'viewer',g:'conv',ic:'👁',name:'PDF viewer',desc:'Read a PDF with zoom and search',kw:'view open read search find zoom',accept:'pdf',wide:true,
  async panel(c,el){const r=first(c);if(!r){el.innerHTML='';return}const d=await pjDoc(r);if(c.live&&!c.live())return;VW.z=0;VW.hits=[];VW.cur=-1;
    el.innerHTML=`<div class="pd-tools"><button class="pdb sm" type="button" data-zo>−</button><span data-zl style="min-width:52px;text-align:center">Fit</span><button class="pdb sm" type="button" data-zi>+</button><button class="pdb sm" type="button" data-zf>Fit width</button>
      <span class="sp"></span><input type="search" placeholder="Find in this PDF…" data-fq style="padding:6px 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);min-width:200px"><button class="pdb sm" type="button" data-fp>▲</button><button class="pdb sm" type="button" data-fn>▼</button><small data-fc class="pd-note" style="margin:0"></small></div>
      <div class="pd-view" id="pdView">${Array.from({length:d.numPages},(_,i)=>`<div class="pv" data-p="${i+1}"><canvas></canvas></div>`).join('')}</div><div class="pd-hits" id="pdHits"></div>`;
    const V=q('#pdView',el);const sizes=[];for(let i=1;i<=d.numPages;i++){const pg=await d.getPage(i);sizes.push(pg.getViewport({scale:1}))}
    const scale=()=>VW.z||Math.min(2.5,(V.clientWidth-40)/Math.max(...sizes.map(v=>v.width)));
    const lay=()=>{const s=scale();q('[data-zl]',el).textContent=VW.z?Math.round(s*100)+'%':'Fit';qa('.pv',V).forEach((pv,k)=>{pv.style.width=sizes[k].width*s+'px';pv.style.height=sizes[k].height*s+'px';pv.dataset.r=''});io.disconnect();qa('.pv',V).forEach(pv=>io.observe(pv))};
    const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;const pv=e.target;const s=scale();if(pv.dataset.r===String(s))return;pv.dataset.r=String(s);
      const pg=await d.getPage(+pv.dataset.p);const cv=q('canvas',pv);await render(pg,s*(window.devicePixelRatio||1),cv);cv.style.width='100%';cv.style.height='100%';marks(+pv.dataset.p)}),{root:V,rootMargin:'400px'});
    const marks=p=>{const pv=q(`.pv[data-p="${p}"]`,V);if(!pv)return;qa('.hl',pv).forEach(x=>x.remove());const s=scale();VW.hits.forEach((h,k)=>{if(h.p!==p)return;const vp=sizes[p-1].clone({scale:s});const [x1,y1,x2,y2]=vp.convertToViewportRectangle(h.rect);
        const dv=document.createElement('div');dv.className='hl'+(k===VW.cur?' cur':'');Object.assign(dv.style,{left:Math.min(x1,x2)+'px',top:Math.min(y1,y2)+'px',width:Math.abs(x2-x1)+'px',height:Math.abs(y2-y1)+'px'});pv.appendChild(dv)})};
    const go=k=>{if(!VW.hits.length)return;VW.cur=(k+VW.hits.length)%VW.hits.length;const h=VW.hits[VW.cur];[...new Set(VW.hits.map(x=>x.p))].forEach(marks);const pv=q(`.pv[data-p="${h.p}"]`,V);
      const vp=sizes[h.p-1].clone({scale:scale()});const [,y1]=vp.convertToViewportRectangle(h.rect);V.scrollTop=pv.offsetTop+y1-V.clientHeight/3;q('[data-fc]',el).textContent=`${VW.cur+1} of ${VW.hits.length}`};
    const find=async()=>{const w=q('[data-fq]',el).value.trim().toLowerCase();VW.hits=[];VW.cur=-1;const hl=q('#pdHits',el);hl.innerHTML='';if(!w){qa('.hl',V).forEach(x=>x.remove());q('[data-fc]',el).textContent='';return}
      for(let p=1;p<=d.numPages;p++){const pg=await d.getPage(p);const tc=await pg.getTextContent();for(const it of tc.items){if(!it.str)continue;const s=it.str.toLowerCase();let at=s.indexOf(w);
          while(at>=0){const t=it.transform,full=mw(it.str)||1,k=it.width/full;const x=t[4]+mw(it.str.slice(0,at))*k,hgt=Math.abs(t[3])||it.height||10;VW.hits.push({p,rect:[x,t[5]-hgt*.25,x+mw(it.str.slice(at,at+w.length))*k,t[5]+hgt*.95],snip:it.str});at=s.indexOf(w,at+w.length)}}}
      q('[data-fc]',el).textContent=VW.hits.length?`${VW.hits.length} found`:'Not found';hl.innerHTML=VW.hits.slice(0,200).map((h,k)=>`<div data-h="${k}">Page ${h.p}: ${E(h.snip)}</div>`).join('');
      qa('[data-h]',hl).forEach(x=>x.onclick=()=>go(+x.dataset.h));[...new Set(VW.hits.map(x=>x.p))].forEach(marks);if(VW.hits.length)go(0)};
    q('[data-zi]',el).onclick=()=>{VW.z=Math.min(4,scale()*1.25);lay()};q('[data-zo]',el).onclick=()=>{VW.z=Math.max(.25,scale()/1.25);lay()};q('[data-zf]',el).onclick=()=>{VW.z=0;lay()};
    q('[data-fq]',el).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();VW.hits.length&&q('[data-fq]',el).dataset.last===q('[data-fq]',el).value?go(VW.cur+1):(q('[data-fq]',el).dataset.last=q('[data-fq]',el).value,find())}};
    q('[data-fn]',el).onclick=()=>VW.hits.length?go(VW.cur+1):find();q('[data-fp]',el).onclick=()=>go(VW.cur-1);lay()}});

/* ---------------- presentation mode ---------------- */
async function present(r,startAt){const d=await pjDoc(r);let p=Math.max(1,Math.min(d.numPages,startAt||1));const m=document.createElement('div');m.id='pdShow';m.tabIndex=0;
  m.innerHTML=`<canvas></canvas><div class="bar"><button type="button" data-a="p" title="Previous">◀</button><span data-n></span><button type="button" data-a="n" title="Next">▶</button><button type="button" data-a="x" title="Close (Esc)">✕</button></div>`;document.body.appendChild(m);
  const cv=q('canvas',m);let busy=null;const draw=async()=>{const pg=await d.getPage(p);const vp=pg.getViewport({scale:1});const s=Math.min(innerWidth/vp.width,innerHeight/vp.height);const dpr=window.devicePixelRatio||1;
    const t=busy=Symbol();const tmp=await render(pg,s*dpr);if(t!==busy)return;cv.width=tmp.width;cv.height=tmp.height;cv.getContext('2d').drawImage(tmp,0,0);cv.style.width=vp.width*s+'px';cv.style.height=vp.height*s+'px';q('[data-n]',m).textContent=`${p} / ${d.numPages}`};
  const nav=k=>{const n=Math.max(1,Math.min(d.numPages,p+k));if(n!==p){p=n;draw()}};
  const close=()=>{document.removeEventListener('keydown',key,true);window.removeEventListener('resize',draw);try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}m.remove()};
  const key=e=>{if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();nav(1)}else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(e.key)){e.preventDefault();nav(-1)}
    else if(e.key==='Home'){p=1;draw()}else if(e.key==='End'){p=d.numPages;draw()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
  document.addEventListener('keydown',key,true);window.addEventListener('resize',draw);
  qa('[data-a]',m).forEach(b=>b.onclick=e=>{e.stopPropagation();b.dataset.a==='x'?close():nav(b.dataset.a==='n'?1:-1)});
  cv.onclick=e=>nav(e.clientX<innerWidth/3?-1:1);let tx=null;m.ontouchstart=e=>{tx=e.touches[0].clientX};m.ontouchend=e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>50)nav(dx<0?1:-1);tx=null};
  try{if(m.requestFullscreen)await m.requestFullscreen()}catch(e){}m.focus();await draw();return{close,go:n=>{p=n;draw()},page:()=>p}}
P.add({id:'present',g:'conv',ic:'📽',name:'Presentation mode',desc:'Show a PDF full-screen as slides, with keyboard and swipe',kw:'slides slideshow fullscreen projector meeting',accept:'pdf',
  opts:[{k:'from',t:'num',l:'Start at page',v:1,min:1}],runLabel:'▶ Start presentation',
  async run(c){const r=first(c);window.__pdShow=await present(r,+c.o.from||1);return{msg:'← → or swipe to move · Esc to close'}}});
P.conv={lines,allText,md,cleanHTML,csv,present};
})();
