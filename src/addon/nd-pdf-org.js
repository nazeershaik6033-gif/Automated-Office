/* =====================================================================
   EPFO Desk · PDF TOOLS – organise pages
   merge · split · extract · delete · remove by range · reorder · rotate ·
   duplicate · reverse · page organiser · odd/even · front & back scans ·
   N-up · booklet · crop · resize · margins
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;const H=P.H;const {E,mm,base,pages,ranges,build,fileOut,plDoc,pjDoc,newDoc,out,lib,place,render,tick,kept}=H;
const PAPER={A4:[595.28,841.89],Letter:[612,792],Legal:[612,1008],A3:[841.89,1190.55],A5:[419.53,595.28]};
const PAPERS=Object.keys(PAPER).map(k=>[k,k]);
const first=c=>c.files.find(r=>r.kind==='pdf');
const one=async(c,suffix,items)=>{const r=first(c);const d=await build(items,{progress:x=>c.stat(`Building… ${Math.round(x*100)}%`)});return{files:[fileOut(`${base(r.name)}_${suffix}.pdf`,await out(d))],msg:`${d.getPageCount()} page${d.getPageCount()>1?'s':''}`}};
const allItems=async r=>{const d=await pjDoc(r);return H.seq(0,d.numPages-1).map(i=>({r,i}))};
const gridItems=()=>kept().map(p=>({r:p.r,i:p.i,rot:p.rot}));
const needPages=items=>{if(!items.length)throw new Error('No pages left – keep at least one page');return items};

/* ---------------- merge ---------------- */
P.add({id:'merge',g:'org',ic:'🔗',name:'Merge PDF',desc:'Combine PDFs and pictures into one PDF, in any order',kw:'combine join append add together',accept:'pdf,img',multi:true,min:1,perFileRange:true,
  long:'Combine several PDFs (and photos or scans) into one PDF. Drag the files or use ▲ ▼ to set the order; type page numbers next to a PDF to use only some of its pages.',
  dropText:'Choose PDFs or pictures',
  opts:[{k:'img',t:'sel',l:'Pictures become',v:'a4',o:[['a4','A4 pages (picture fitted)'],['fit','Pages the size of the picture']]},{k:'name',t:'text',l:'File name',v:'',ph:'merged'}],
  async run(c){if(c.files.length<2&&c.files[0].kind==='pdf')throw new Error('Add a second file to merge with');const L=await lib();const doc=await newDoc();let n=0;
    for(const r of c.files){c.stat(`Adding ${r.name}…`);await tick();
      if(r.kind==='pdf'){const src=await plDoc(r);const ix=pages(r.rg,src.getPageCount());const pg=await doc.copyPages(src,ix);pg.forEach(p=>doc.addPage(p));n+=pg.length}
      else{const im=await H.imgFor(r,{max:3000});const img=im.png?await doc.embedPng(im.bytes):await doc.embedJpg(im.bytes);
        if(c.o.img==='fit'){const k=Math.min(1,1200/Math.max(im.w,im.h))*0.75;const w=im.w*k,h=im.h*k;const p=doc.addPage([w,h]);p.drawImage(img,{x:0,y:0,width:w,height:h})}
        else{const land=im.w>im.h;const [W,Hh]=land?[841.89,595.28]:[595.28,841.89];const p=doc.addPage([W,Hh]);const m=mm(8),s=Math.min((W-2*m)/im.w,(Hh-2*m)/im.h);p.drawImage(img,{x:(W-im.w*s)/2,y:(Hh-im.h*s)/2,width:im.w*s,height:im.h*s})}n++}}
    const nm=(c.o.name||'').trim()||(base(c.files[0].name)+'_merged');return{files:[fileOut(nm.replace(/\.pdf$/i,'')+'.pdf',await out(doc))],msg:`${n} pages from ${c.files.length} files`}}});

/* ---------------- split ---------------- */
P.add({id:'split',g:'org',ic:'✂️',name:'Split PDF',desc:'Split by ranges, every page or every N pages',kw:'separate divide break cut',accept:'pdf',
  opts:[{k:'mode',t:'seg',l:'Split',v:'ranges',o:[['ranges','By ranges'],['each','Every page'],['n','Every N pages'],['half','In two']]},
    {k:'rg',t:'text',l:'Ranges – one PDF for each',v:'',ph:'e.g. 1-3, 4-10, 11-last',show:o=>o.mode==='ranges',hint:'Each range becomes its own PDF.'},
    {k:'n',t:'num',l:'Pages in each PDF',v:2,min:1,show:o=>o.mode==='n'}],
  async run(c){const r=first(c);const d=await pjDoc(r);const N=d.numPages;let groups;
    if(c.o.mode==='each')groups=H.seq(0,N-1).map(i=>[i]);
    else if(c.o.mode==='n'){const k=Math.max(1,+c.o.n||1);groups=[];for(let i=0;i<N;i+=k)groups.push(H.seq(i,Math.min(N,i+k)-1))}
    else if(c.o.mode==='half'){const h=Math.ceil(N/2);groups=[H.seq(0,h-1),H.seq(h,N-1)].filter(g=>g.length)}
    else{if(!String(c.o.rg||'').trim())throw new Error('Type the ranges, e.g. 1-3, 4-10');groups=ranges(c.o.rg,N)}
    const src=await plDoc(r);const L=[];let k=0;
    for(const g of groups){c.stat(`Making part ${++k} of ${groups.length}…`);await tick();const doc=await newDoc();(await doc.copyPages(src,g)).forEach(p=>doc.addPage(p));
      const lab=g.length===1?'p'+(g[0]+1):'p'+(g[0]+1)+'-'+(g[g.length-1]+1);L.push(fileOut(`${base(r.name)}_${lab}.pdf`,await out(doc)))}
    return{files:L,msg:`${L.length} PDF${L.length>1?'s':''} made`,zipName:base(r.name)+'_split'}}});

/* ---------------- page grid tools ---------------- */
P.add({id:'organize',g:'org',ic:'🗂',name:'Page organiser',desc:'See every page: reorder, rotate, delete, duplicate – one or more PDFs',kw:'organizer arrange sort pages grid thumbnails combine',accept:'pdf',multi:true,
  long:'See every page at once. Drag pages (or ◀ ▶) to reorder, ⟲ ⟳ to rotate, ⧉ to duplicate, ✕ to delete. Add more PDFs to combine and arrange them together.',
  grid:{click:'sel',bar:['all','none','rotsel','delsel','rev','blank','reset'],hint:'Click pages to select them; drag to move.'},runLabel:'Save the new PDF',
  run:c=>one(c,'organised',needPages(gridItems()))});
P.add({id:'reorder',g:'org',ic:'↕️',name:'Reorder pages',desc:'Drag pages into a new order',kw:'move rearrange sort order',accept:'pdf',
  grid:{click:'sel',acts:['l','r'],bar:['rev','reset'],hint:'Drag a page to its new place, or use ◀ ▶.'},runLabel:'Save in this order',run:c=>one(c,'reordered',gridItems())});
P.add({id:'rotate',g:'org',ic:'🔄',name:'Rotate pages',desc:'Turn single pages or all of them',kw:'turn landscape portrait sideways upside',accept:'pdf',
  grid:{click:'rot',acts:['rotl','rotr'],bar:['rotl','rotr','reset'],hint:'Click a page to turn it right; ⟲ turns it left.'},runLabel:'Save rotated PDF',run:c=>one(c,'rotated',gridItems())});
P.add({id:'delete',g:'org',ic:'🗑',name:'Delete pages',desc:'Remove unwanted pages – blank pages found for you',kw:'remove drop blank empty',accept:'pdf',
  grid:{click:'del',acts:['del'],bar:['blank','odd','even','reset'],hint:'Click the pages to delete. “Find blank pages” marks empty scans.'},runLabel:'Delete marked pages',
  run:c=>one(c,'pages_deleted',needPages(gridItems()))});
P.add({id:'delrange',g:'org',ic:'🧹',name:'Remove pages by range',desc:'Drop page ranges like 2-4, 9',kw:'delete remove range',accept:'pdf',
  opts:[{k:'rg',t:'text',l:'Pages to remove',v:'',ph:'e.g. 2-4, 9, last'}],
  async run(c){const r=first(c);const d=await pjDoc(r);if(!String(c.o.rg||'').trim())throw new Error('Type the pages to remove');const gone=new Set(pages(c.o.rg,d.numPages));
    return one(c,'removed',needPages(H.seq(0,d.numPages-1).filter(i=>!gone.has(i)).map(i=>({r,i}))))}});
P.add({id:'extract',g:'org',ic:'📤',name:'Extract pages',desc:'Pick pages and save them as a new PDF',kw:'take copy select save pages',accept:'pdf',
  grid:{click:'sel',acts:[],bar:['all','none','odd','even'],hint:'Click the pages you want, or type them on the right.'},
  opts:[{k:'rg',t:'text',l:'Or type the pages',v:'',ph:'e.g. 1, 3-5'},{k:'sep',t:'chk',l:'Each page as its own PDF',v:false}],runLabel:'Extract',
  async run(c){const r=first(c);let items;if(String(c.o.rg||'').trim()){const d=await pjDoc(r);items=pages(c.o.rg,d.numPages).map(i=>({r,i}))}else items=(c.P||[]).filter(p=>p.sel).map(p=>({r:p.r,i:p.i,rot:p.rot}));
    if(!items.length)throw new Error('Select the pages to extract first');
    if(!c.o.sep)return one(c,'extract',items);const L=[];for(const it of items){const doc=await build([it]);L.push(fileOut(`${base(r.name)}_p${it.i+1}.pdf`,await out(doc)))}return{files:L,msg:`${L.length} pages`}}});
P.add({id:'duplicate',g:'org',ic:'⧉',name:'Duplicate pages',desc:'Copy pages within a document',kw:'copy repeat twice',accept:'pdf',
  grid:{click:'dup',acts:['l','r','dup','del'],bar:['reset'],hint:'Click a page to add a copy right after it.'},
  opts:[{k:'times',t:'num',l:'Then repeat the whole document',v:1,min:1,max:50,hint:'1 = once (no repeat), 2 = twice, …'}],runLabel:'Save with copies',
  async run(c){const it=gridItems();const k=Math.max(1,Math.min(50,+c.o.times||1));let all=[];for(let i=0;i<k;i++)all=all.concat(it);return one(c,'duplicated',needPages(all))}});
P.add({id:'reverse',g:'org',ic:'🔃',name:'Reverse pages',desc:'Flip the page order – last page first',kw:'backwards invert order',accept:'pdf',runLabel:'Reverse',
  async run(c){const r=first(c);return one(c,'reversed',(await allItems(r)).reverse())}});
P.add({id:'oddeven',g:'org',ic:'🔢',name:'Odd or even pages',desc:'Split out odd or even pages, e.g. for duplex scans',kw:'odd even alternate',accept:'pdf',
  opts:[{k:'w',t:'seg',l:'Take',v:'odd',o:[['odd','Odd pages'],['even','Even pages'],['both','Both, as two PDFs']]}],
  async run(c){const r=first(c);const it=await allItems(r);const odd=it.filter(x=>!(x.i%2)),even=it.filter(x=>x.i%2);
    if(c.o.w==='both'){const L=[];if(odd.length)L.push(fileOut(base(r.name)+'_odd.pdf',await out(await build(odd))));if(even.length)L.push(fileOut(base(r.name)+'_even.pdf',await out(await build(even))));return{files:L}}
    return one(c,c.o.w,needPages(c.o.w==='even'?even:odd))}});
P.add({id:'interleave',g:'org',ic:'🔀',name:'Merge front & back scans',desc:'Interleave two PDFs: front 1, back 1, front 2…',kw:'duplex double sided scanner collate alternate',accept:'pdf',multi:true,min:2,max:2,
  fileLabel:k=>k?'Back sides':'Front sides',long:'Scanned the front sides and then the back sides? Add the front-sides PDF first, then the back-sides PDF. The pages are put back in reading order.',
  opts:[{k:'rev',t:'chk',l:'Back sides were scanned last page first',v:true,hint:'Usual when the stack is turned over and fed again.'}],
  async run(c){const [a,b]=c.files;const A=await allItems(a),B=await allItems(b);if(c.o.rev)B.reverse();const L=[];for(let i=0;i<Math.max(A.length,B.length);i++){if(A[i])L.push(A[i]);if(B[i])L.push(B[i])}
    if(A.length!==B.length)c.stat(`Note: ${A.length} front and ${B.length} back pages – the extra pages are at the end`);return one(c,'collated',L)}});

/* ---------------- N-up and booklet ---------------- */
async function srcPages(r){const src=await plDoc(r);return{src,pg:src.getPages()}}
/* blank pages have no content stream and cannot be embedded: they stay blank */
async function embedAll(doc,pg){const L=[];for(const p of pg){let has=false;try{has=!!p.node.Contents()}catch(e){}L.push(has?await doc.embedPage(p):null)}return L}
const LAYOUT={2:[2,1,'land'],4:[2,2,'port'],6:[3,2,'land'],9:[3,3,'port'],16:[4,4,'port']};
P.add({id:'nup',g:'org',ic:'🔲',name:'Pages per sheet (N-up)',desc:'Put 2, 4, 6, 9 or 16 pages on each sheet to save paper',kw:'n-up 2-up 4-up print save paper handout',accept:'pdf',
  opts:[{k:'n',t:'seg',l:'Pages per sheet',v:'2',o:[['2','2'],['4','4'],['6','6'],['9','9'],['16','16']]},{k:'paper',t:'sel',l:'Sheet',v:'A4',o:PAPERS},
    {k:'or',t:'sel',l:'Sheet direction',v:'auto',o:[['auto','Best fit'],['port','Portrait'],['land','Landscape']]},{k:'m',t:'num',l:'Margin (mm)',v:8,min:0,max:40},{k:'gap',t:'num',l:'Gap between pages (mm)',v:4,min:0,max:30},
    {k:'border',t:'chk',l:'Thin border round each page',v:true}],
  async run(c){const r=first(c);const L=await lib();const {src,pg}=await srcPages(r);const doc=await newDoc();const n=+c.o.n||2;let [cols,rows,dir]=LAYOUT[n]||[2,1,'land'];
    if(c.o.or!=='auto'&&c.o.or!==dir){[cols,rows]=[rows,cols];dir=c.o.or}let [W,Hh]=PAPER[c.o.paper]||PAPER.A4;if(dir==='land')[W,Hh]=[Hh,W];
    const m=mm(c.o.m),g=mm(c.o.gap);const cw=(W-2*m-(cols-1)*g)/cols,ch=(Hh-2*m-(rows-1)*g)/rows;const emb=await embedAll(doc,pg);let sheet=null;
    for(let i=0;i<pg.length;i++){const k=i%n;if(!k)sheet=doc.addPage([W,Hh]);const cx=k%cols,cy=Math.floor(k/cols);const box={x:m+cx*(cw+g),y:Hh-m-(cy+1)*ch-cy*g,w:cw,h:ch};
      if(!emb[i]){if(c.o.border)sheet.drawRectangle({x:box.x,y:box.y,width:box.w,height:box.h,borderColor:L.rgb(.8,.8,.8),borderWidth:.5});continue}const b=place(sheet,emb[i],(pg[i].getRotation()||{}).angle||0,box);if(c.o.border)sheet.drawRectangle({x:b.x,y:b.y,width:b.w,height:b.h,borderColor:L.rgb(.6,.6,.6),borderWidth:.5});if(i%20===19)await tick()}
    return{files:[fileOut(`${base(r.name)}_${n}-up.pdf`,await out(doc))],msg:`${doc.getPageCount()} sheets`,note:'Links and form fields are not kept on the new sheets.'}}});
P.add({id:'booklet',g:'org',ic:'📖',name:'Booklet maker',desc:'Arrange pages for printing and folding into a booklet',kw:'booklet fold saddle stitch imposition print',accept:'pdf',
  long:'Puts two pages on each side of a landscape sheet in booklet order. Print double-sided, flipping on the short edge, then fold the stack in the middle.',
  opts:[{k:'paper',t:'sel',l:'Sheet',v:'A4',o:[['A4','A4 (A5 booklet)'],['A3','A3 (A4 booklet)'],['Letter','Letter']]},{k:'m',t:'num',l:'Margin (mm)',v:5,min:0,max:30}],
  async run(c){const r=first(c);const {pg}=await srcPages(r);const doc=await newDoc();const emb=await embedAll(doc,pg);const n=Math.ceil(pg.length/4)*4;
    let [W,Hh]=PAPER[c.o.paper]||PAPER.A4;[W,Hh]=[Math.max(W,Hh),Math.min(W,Hh)];const m=mm(c.o.m),half=W/2;
    const put=(sheet,i,side)=>{if(i>=pg.length||!emb[i])return;place(sheet,emb[i],(pg[i].getRotation()||{}).angle||0,{x:side?half+m:m,y:m,w:half-2*m,h:Hh-2*m})};
    for(let s=0;s<n/4;s++){const f=doc.addPage([W,Hh]);put(f,n-1-2*s,0);put(f,2*s,1);const b=doc.addPage([W,Hh]);put(b,2*s+1,0);put(b,n-2-2*s,1)}
    return{files:[fileOut(`${base(r.name)}_booklet.pdf`,await out(doc))],msg:`${n/4} sheet${n>4?'s':''}, printed on both sides`,note:'Print double-sided and flip on the short edge.'}}});

/* ---------------- crop, resize, margins ---------------- */
/* margins as seen (top, right, bottom, left) → page box; positive cuts, negative adds */
function applyBox(page,t,r,b,l,both){const L=window.PDFLib;const rot=((((page.getRotation()||{}).angle)||0)%360+360)%360;let RL,RR,RT,RB;
  if(rot===90){RL=t;RT=r;RR=b;RB=l}else if(rot===180){RL=r;RR=l;RT=b;RB=t}else if(rot===270){RR=t;RB=r;RL=b;RT=l}else{RL=l;RR=r;RT=t;RB=b}
  const cb=page.getCropBox();const x=cb.x+RL,y=cb.y+RB,w=cb.width-RL-RR,h=cb.height-RB-RT;if(w<20||h<20)throw new Error('That would leave almost nothing of the page – use smaller numbers');
  page.setCropBox(x,y,w,h);if(both){page.setMediaBox(x,y,w,h);page.setTrimBox(x,y,w,h);page.setBleedBox(x,y,w,h);page.setArtBox(x,y,w,h)}}
async function contentBox(r,i){const d=await pjDoc(r);const pg=await d.getPage(i+1);const vp=pg.getViewport({scale:1});const s=Math.min(2,700/Math.max(vp.width,vp.height));const c=await render(pg,s);
  const W=c.width,Hh=c.height,px=c.getContext('2d').getImageData(0,0,W,Hh).data;let x0=W,y0=Hh,x1=-1,y1=-1;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;if(px[k]<238||px[k+1]<238||px[k+2]<238){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<0)return null;return{t:y0/s,l:x0/s,r:(W-1-x1)/s,b:(Hh-1-y1)/s,W:vp.width,H:vp.height}}
P.add({id:'crop',g:'org',ic:'✂',name:'Crop PDF',desc:'Trim page margins – white space found for you',kw:'trim cut margins whitespace border',accept:'pdf',
  opts:[{k:'mode',t:'seg',l:'Crop',v:'auto',o:[['auto','Find white space'],['man','By measurement']]},
    {k:'pad',t:'num',l:'Keep this much white space (mm)',v:5,min:0,max:50,show:o=>o.mode==='auto'},{k:'same',t:'chk',l:'Same crop on every page',v:true,show:o=>o.mode==='auto',hint:'Keeps all pages one size; uses the largest content area.'},
    {k:'t',t:'num',l:'Top (mm)',v:10,min:0,show:o=>o.mode==='man'},{k:'r',t:'num',l:'Right (mm)',v:10,min:0,show:o=>o.mode==='man'},{k:'b',t:'num',l:'Bottom (mm)',v:10,min:0,show:o=>o.mode==='man'},{k:'l',t:'num',l:'Left (mm)',v:10,min:0,show:o=>o.mode==='man'},
    {k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'},{k:'hard',t:'chk',l:'Cut the paper size too',v:true,hint:'Off = only hidden from view; the cut part can be brought back.'}],
  async run(c){const r=first(c);const doc=await plDoc(r);const pgs=doc.getPages();const ix=pages(c.o.rg,pgs.length);
    if(c.o.mode==='man'){ix.forEach(i=>applyBox(pgs[i],mm(c.o.t),mm(c.o.r),mm(c.o.b),mm(c.o.l),c.o.hard))}
    else{const pd=mm(c.o.pad);const bx=[];for(const i of ix){c.stat(`Looking at page ${i+1}…`);bx.push(await contentBox(r,i));await tick()}
      if(c.o.same){const ok=bx.filter(Boolean);if(!ok.length)throw new Error('These pages look empty');const m={t:Math.min(...ok.map(x=>x.t)),r:Math.min(...ok.map(x=>x.r)),b:Math.min(...ok.map(x=>x.b)),l:Math.min(...ok.map(x=>x.l))};
        ix.forEach(i=>applyBox(pgs[i],Math.max(0,m.t-pd),Math.max(0,m.r-pd),Math.max(0,m.b-pd),Math.max(0,m.l-pd),c.o.hard))}
      else ix.forEach((i,k)=>{const x=bx[k];if(x)applyBox(pgs[i],Math.max(0,x.t-pd),Math.max(0,x.r-pd),Math.max(0,x.b-pd),Math.max(0,x.l-pd),c.o.hard)})}
    return{files:[fileOut(`${base(r.name)}_cropped.pdf`,await out(doc))],msg:`${ix.length} page${ix.length>1?'s':''} cropped`}}});
P.add({id:'resize',g:'org',ic:'📐',name:'Resize pages',desc:'Scale pages to A4, Letter, A3, A5 or Legal',kw:'scale paper size a4 letter fit',accept:'pdf',
  opts:[{k:'paper',t:'sel',l:'New size',v:'A4',o:PAPERS},{k:'or',t:'sel',l:'Direction',v:'auto',o:[['auto','Same as each page'],['port','Portrait'],['land','Landscape']]},{k:'m',t:'num',l:'Margin (mm)',v:0,min:0,max:40}],
  async run(c){const r=first(c);const {pg}=await srcPages(r);const doc=await newDoc();const emb=await embedAll(doc,pg);const [pw,ph]=PAPER[c.o.paper]||PAPER.A4;const m=mm(c.o.m);
    pg.forEach((p,i)=>{const rot=((p.getRotation()||{}).angle)||0;const vw=rot%180?p.getHeight():p.getWidth(),vh=rot%180?p.getWidth():p.getHeight();
      const land=c.o.or==='land'||(c.o.or==='auto'&&vw>vh);const W=land?Math.max(pw,ph):Math.min(pw,ph),Hh=land?Math.min(pw,ph):Math.max(pw,ph);const np=doc.addPage([W,Hh]);if(emb[i])place(np,emb[i],rot,{x:m,y:m,w:W-2*m,h:Hh-2*m})});
    return{files:[fileOut(`${base(r.name)}_${c.o.paper}.pdf`,await out(doc))],msg:`${pg.length} pages made ${c.o.paper}`,note:'Links and form fields are not kept on resized pages.'}}});
P.add({id:'margins',g:'org',ic:'⬜',name:'Add margins',desc:'Add white space around pages for binding or notes',kw:'margin border space binding gutter',accept:'pdf',
  opts:[{k:'t',t:'num',l:'Top (mm)',v:10,min:0,max:100},{k:'r',t:'num',l:'Right (mm)',v:10,min:0,max:100},{k:'b',t:'num',l:'Bottom (mm)',v:10,min:0,max:100},{k:'l',t:'num',l:'Left (mm)',v:20,min:0,max:100,hint:'A wider left margin leaves room to punch and file.'},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}],
  async run(c){const r=first(c);const doc=await plDoc(r);const pgs=doc.getPages();const ix=pages(c.o.rg,pgs.length);ix.forEach(i=>applyBox(pgs[i],-mm(c.o.t),-mm(c.o.r),-mm(c.o.b),-mm(c.o.l),true));
    return{files:[fileOut(`${base(r.name)}_margins.pdf`,await out(doc))],msg:`Margins added to ${ix.length} page${ix.length>1?'s':''}`}}});
P.org={applyBox,contentBox,PAPER};
})();
