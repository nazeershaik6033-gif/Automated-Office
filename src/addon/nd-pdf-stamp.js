/* =====================================================================
   EPFO Desk · PDF TOOLS – stamp & sign
   watermark · page numbers · header & footer · date · Bates numbers ·
   signature (draw / type / picture – remembered and synced) · flatten form
   Text in any language: Latin text is real PDF text; other scripts
   (Telugu, Hindi …) are drawn as a sharp picture of the text.
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;const H=P.H;const {q,qa,E,say,mm,base,pages,fileOut,pjDoc,plDoc,out,lib,frame,label,textWidth,render,toBlob,dmy,pad,tick,fonts}=H;
const first=c=>c.files[0];
const POS=[['tl','Top left'],['tc','Top centre'],['tr','Top right'],['bl','Bottom left'],['bc','Bottom centre'],['br','Bottom right']];
const spot=(f,pos,m,size)=>({X:pos[1]==='l'?m:pos[1]==='c'?f.W/2:f.W-m,Y:pos[0]==='t'?f.H-m-size*.8:m,align:pos[1]})/* pos = tl … br */;
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
function fmtDate(d,f){const D=pad(d.getDate()),M=pad(d.getMonth()+1),Y=d.getFullYear();
  return f==='dd/mm/yyyy'?`${D}/${M}/${Y}`:f==='dd-mm-yyyy'?`${D}-${M}-${Y}`:f==='d Month yyyy'?`${d.getDate()} ${MON[d.getMonth()]} ${Y}`:f==='yyyy-mm-dd'?`${Y}-${M}-${D}`:`${D}.${M}.${Y}`}
const isoToday=()=>{const d=new Date();return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const which=(sel,n)=>sel==='first'?[0]:sel==='last'?[n-1]:H.seq(0,n-1);

/* ---------------- watermark ---------------- */
P.add({id:'watermark',g:'stamp',ic:'💧',name:'Add watermark',desc:'Stamp text across pages – e.g. COPY, CONFIDENTIAL, DRAFT',kw:'watermark stamp confidential draft copy diagonal',accept:'pdf',
  opts:[{k:'text',t:'text',l:'Text',v:'CONFIDENTIAL'},{k:'size',t:'num',l:'Size',v:60,min:8,max:200},{k:'op',t:'range',l:'Strength',v:20,min:5,max:100,step:5,fmt:v=>v+'%'},{k:'color',t:'color',l:'Colour',v:'#c0392b'},
    {k:'ang',t:'num',l:'Angle (°)',v:45,min:-90,max:90},{k:'lay',t:'seg',l:'Layout',v:'c',o:[['c','Once, in the middle'],['t','Repeated over the page']]},{k:'bold',t:'chk',l:'Bold',v:true},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}],
  async run(c){const r=first(c);const t=String(c.o.text||'').trim();if(!t)throw new Error('Type the watermark text');const doc=await plDoc(r);await fonts(doc);const pgs=doc.getPages();const ix=pages(c.o.rg,pgs.length);
    const size=+c.o.size||60,ang=+c.o.ang||0,o={size,bold:!!c.o.bold,color:c.o.color,opacity:(+c.o.op||20)/100,angle:ang,align:'c',middle:true};const tw=textWidth(doc,t,o);
    for(const i of ix){const p=pgs[i],f=frame(p);
      if(c.o.lay==='t'){const sx=tw+size*2,sy=size*3.2;for(let y=-f.H;y<f.H*2;y+=sy)for(let x=-f.W;x<f.W*2;x+=sx){const rad=ang*Math.PI/180;const X=f.W/2+(x-f.W/2)*Math.cos(rad)-(y-f.H/2)*Math.sin(rad),Y=f.H/2+(x-f.W/2)*Math.sin(rad)+(y-f.H/2)*Math.cos(rad);
          if(X>-tw&&X<f.W+tw&&Y>-tw&&Y<f.H+tw)await label(doc,p,f,t,Object.assign({},o,{X,Y}))}}
      else await label(doc,p,f,t,Object.assign({},o,{X:f.W/2,Y:f.H/2}))}
    return{files:[fileOut(`${base(r.name)}_watermark.pdf`,await out(doc))],msg:`${ix.length} page${ix.length>1?'s':''} stamped`}}});

/* ---------------- page numbers ---------------- */
const NUMF=[['{n}','1'],['Page {n}','Page 1'],['Page {n} of {N}','Page 1 of 9'],['{n} / {N}','1 / 9'],['- {n} -','- 1 -'],['P. {n}','P. 1']];
P.add({id:'pagenum',g:'stamp',ic:'#️⃣',name:'Add page numbers',desc:'Number pages in your choice of style and place',kw:'page numbers numbering paginate folio',accept:'pdf',
  opts:[{k:'fmt',t:'sel',l:'Style',v:'Page {n} of {N}',o:NUMF},{k:'pos',t:'sel',l:'Place',v:'bc',o:POS},{k:'start',t:'num',l:'First number',v:1,min:0},{k:'rg',t:'text',l:'Pages to number',v:'',ph:'all pages – e.g. 2-last to skip the cover'},
    {k:'size',t:'num',l:'Size',v:10,min:6,max:40},{k:'m',t:'num',l:'Distance from edge (mm)',v:10,min:2,max:50},{k:'color',t:'color',l:'Colour',v:'#000000'},{k:'face',t:'chk',l:'Odd / even pages mirrored (for double-sided printing)',v:false,hint:'Left / right places swap on even pages.'}],
  async run(c){const r=first(c);const doc=await plDoc(r);await fonts(doc);const pgs=doc.getPages();const ix=pages(c.o.rg,pgs.length);const st=+c.o.start||0,N=st+ix.length-1;const size=+c.o.size||10;
    for(let k=0;k<ix.length;k++){const p=pgs[ix[k]],f=frame(p);let pos=c.o.pos;if(c.o.face&&(ix[k]%2)&&pos[1]!=='c')pos=pos[0]+(pos[1]==='l'?'r':'l');const s=spot(f,pos,mm(c.o.m),size);
      await label(doc,p,f,String(c.o.fmt).replace('{n}',st+k).replace('{N}',N),{X:s.X,Y:s.Y,align:s.align,size,color:c.o.color})}
    return{files:[fileOut(`${base(r.name)}_numbered.pdf`,await out(doc))],msg:`${ix.length} page${ix.length>1?'s':''} numbered`}}});

/* ---------------- header & footer ---------------- */
P.add({id:'headfoot',g:'stamp',ic:'📰',name:'Header & footer',desc:'Add file name, dates, page numbers or any text at the top and bottom',kw:'header footer running head title office letterhead',accept:'pdf',
  long:'Type what goes in each corner. You can use {page}, {pages}, {file}, {date} and {time} – they are filled in for each page.',
  opts:[{k:'hl',t:'text',l:'Header – left',v:''},{k:'hc',t:'text',l:'Header – centre',v:''},{k:'hr',t:'text',l:'Header – right',v:'{date}'},
    {k:'fl',t:'text',l:'Footer – left',v:'{file}'},{k:'fc',t:'text',l:'Footer – centre',v:''},{k:'fr',t:'text',l:'Footer – right',v:'Page {page} of {pages}'},
    {k:'size',t:'num',l:'Size',v:9,min:6,max:24},{k:'m',t:'num',l:'Distance from edge (mm)',v:8,min:2,max:40},{k:'color',t:'color',l:'Colour',v:'#333333'},{k:'line',t:'chk',l:'Thin line under the header / over the footer',v:false},{k:'rg',t:'text',l:'Pages',v:'',ph:'all pages'}],
  async run(c){const r=first(c);const doc=await plDoc(r);await fonts(doc);const L=await lib();const pgs=doc.getPages();const ix=pages(c.o.rg,pgs.length);const size=+c.o.size||9,m=mm(c.o.m);const now=new Date();
    const fill=(t,k)=>String(t||'').replace(/\{page\}/g,k+1).replace(/\{pages\}/g,pgs.length).replace(/\{file\}/g,base(r.name)).replace(/\{date\}/g,dmy(now)).replace(/\{time\}/g,pad(now.getHours())+':'+pad(now.getMinutes()));
    if(!['hl','hc','hr','fl','fc','fr'].some(k=>String(c.o[k]||'').trim()))throw new Error('Type something for the header or footer');
    for(const i of ix){const p=pgs[i],f=frame(p);for(const k of ['hl','hc','hr','fl','fc','fr']){const t=fill(c.o[k],i);if(!t.trim())continue;const s=spot(f,(k[0]==='h'?'t':'b')+k[1],m,size);await label(doc,p,f,t,{X:s.X,Y:s.Y,align:s.align,size,color:c.o.color})}
      if(c.o.line){const ln=(Y)=>{const a=f.pt(m,Y),b=f.pt(f.W-m,Y);p.drawLine({start:{x:a.x,y:a.y},end:{x:b.x,y:b.y},thickness:.5,color:H.rgb(c.o.color)})};
        if(['hl','hc','hr'].some(k=>String(c.o[k]||'').trim()))ln(f.H-m-size*1.2);if(['fl','fc','fr'].some(k=>String(c.o[k]||'').trim()))ln(m+size*1.3)}}
    return{files:[fileOut(`${base(r.name)}_header_footer.pdf`,await out(doc))],msg:`${ix.length} page${ix.length>1?'s':''} done`}}});

/* ---------------- date stamp ---------------- */
P.add({id:'adddate',g:'stamp',ic:'📅',name:'Add date',desc:'Stamp today’s (or any) date on the pages',kw:'date stamp today received dated',accept:'pdf',
  opts:[{k:'date',t:'date',l:'Date',v:isoToday},{k:'fmt',t:'sel',l:'Style',v:'dd.mm.yyyy',o:[['dd.mm.yyyy','10.12.2026'],['dd/mm/yyyy','10/12/2026'],['dd-mm-yyyy','10-12-2026'],['d Month yyyy','10 December 2026'],['yyyy-mm-dd','2026-12-10']]},
    {k:'pre',t:'text',l:'Words before the date',v:'Date: '},{k:'pos',t:'sel',l:'Place',v:'tr',o:POS},{k:'which',t:'seg',l:'Pages',v:'first',o:[['first','First'],['all','All'],['last','Last']]},
    {k:'size',t:'num',l:'Size',v:11,min:6,max:40},{k:'m',t:'num',l:'Distance from edge (mm)',v:12,min:2,max:60},{k:'color',t:'color',l:'Colour',v:'#000000'},{k:'bold',t:'chk',l:'Bold',v:false}],
  async run(c){const r=first(c);const doc=await plDoc(r);await fonts(doc);const pgs=doc.getPages();const d=c.o.date?new Date(c.o.date+'T00:00:00'):new Date();if(isNaN(d))throw new Error('Choose a date');
    const t=(c.o.pre||'')+fmtDate(d,c.o.fmt);const ix=which(c.o.which,pgs.length);const size=+c.o.size||11;
    for(const i of ix){const p=pgs[i],f=frame(p);const s=spot(f,c.o.pos,mm(c.o.m),size);await label(doc,p,f,t,{X:s.X,Y:s.Y,align:s.align,size,color:c.o.color,bold:!!c.o.bold})}
    return{files:[fileOut(`${base(r.name)}_dated.pdf`,await out(doc))],msg:t}}});

/* ---------------- Bates numbering ---------------- */
P.add({id:'bates',g:'stamp',ic:'🏷',name:'Bates numbering',desc:'Running numbers like EPFO-000001 across one or more PDFs',kw:'bates legal numbering exhibit sequence serial',accept:'pdf',multi:true,
  long:'Every page gets the next number. With several PDFs the numbers carry on from one file to the next, in the order shown.',
  opts:[{k:'pre',t:'text',l:'Before the number',v:'EPFO-'},{k:'start',t:'num',l:'Start at',v:1,min:0},{k:'dig',t:'num',l:'Digits',v:6,min:1,max:12},{k:'suf',t:'text',l:'After the number',v:''},
    {k:'pos',t:'sel',l:'Place',v:'br',o:POS},{k:'size',t:'num',l:'Size',v:9,min:6,max:30},{k:'m',t:'num',l:'Distance from edge (mm)',v:8,min:2,max:40},{k:'color',t:'color',l:'Colour',v:'#000000'}],
  async run(c){let n=+c.o.start||0;const L=[];const dg=Math.max(1,+c.o.dig||6),size=+c.o.size||9;let firstN=null;
    for(const r of c.files){const doc=await plDoc(r);await fonts(doc);const a=n;for(const p of doc.getPages()){const f=frame(p);const s=spot(f,c.o.pos,mm(c.o.m),size);const t=`${c.o.pre||''}${String(n).padStart(dg,'0')}${c.o.suf||''}`;if(firstN==null)firstN=t;
        await label(doc,p,f,t,{X:s.X,Y:s.Y,align:s.align,size,color:c.o.color});n++}
      L.push(fileOut(`${base(r.name)}_${String(a).padStart(dg,'0')}-${String(n-1).padStart(dg,'0')}.pdf`,await out(doc)))}
    return{files:L,msg:`${firstN} … ${(c.o.pre||'')+String(n-1).padStart(dg,'0')+(c.o.suf||'')}`,zipName:'bates'}}});

/* ---------------- signature ---------------- */
const SG={src:'saved',img:null,pg:1,x:.62,y:.78,w:.26,hint:false};
function trim(cv,padPx){const x=cv.getContext('2d'),{width:W,height:Hh}=cv;const d=x.getImageData(0,0,W,Hh).data;let x0=W,y0=Hh,x1=-1,y1=-1;
  for(let y=0;y<Hh;y++)for(let xx=0;xx<W;xx++)if(d[(y*W+xx)*4+3]>8){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;const p=padPx||6;x0=Math.max(0,x0-p);y0=Math.max(0,y0-p);x1=Math.min(W-1,x1+p);y1=Math.min(Hh-1,y1+p);const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(cv,x0,y0,o.width,o.height,0,0,o.width,o.height);
  if(o.width>900){const k=900/o.width;const s=document.createElement('canvas');s.width=900;s.height=Math.round(o.height*k);s.getContext('2d').drawImage(o,0,0,s.width,s.height);return s}return o}
const FONTS=[['"Segoe Script","Brush Script MT","Lucida Handwriting",cursive','Flowing'],['"Lucida Handwriting","Segoe Print","Comic Sans MS",cursive','Hand'],['"Times New Roman",Georgia,serif','Plain (italic)']];
function typed(name,fam,color){const c=document.createElement('canvas');c.width=1400;c.height=260;const x=c.getContext('2d');x.fillStyle=color;x.font=`${/serif$/.test(fam)&&!/cursive/.test(fam)?'italic ':''}110px ${fam}`;x.textBaseline='middle';x.fillText(name,20,130);return trim(c,8)}
async function fromPicture(file,clear){const bm=await H.bitmap(file);const k=Math.min(1,1200/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.drawImage(bm,0,0,c.width,c.height);
  if(clear){const id=x.getImageData(0,0,c.width,c.height),d=id.data;for(let i=0;i<d.length;i+=4){const l=(d[i]+d[i+1]+d[i+2])/3;if(l>205)d[i+3]=0;else if(l>150)d[i+3]=Math.round(d[i+3]*(205-l)/55)}x.putImageData(id,0,0)}
  return trim(c,4)||c}
P.add({id:'sign',g:'stamp',ic:'✍️',name:'Sign PDF',desc:'Draw, type or use a picture of your signature and place it',kw:'signature sign initials autograph e-sign',accept:'pdf',
  long:'Make your signature once – it is remembered on this device and travels with your backups and the iPhone sync file. Then drag it to the right place on the page.',
  opts:[{k:'which',t:'seg',l:'Sign',v:'this',o:[['this','This page'],['last','Last page'],['all','Every page']]},{k:'date',t:'chk',l:'Date under the signature',v:false},{k:'cap',t:'text',l:'Words under the signature (optional)',v:'',ph:'e.g. Section Supervisor'}],runLabel:'Sign and save',
  async panel(c,el){const r=first(c);const saved=P.sigGet();if(!SG.img&&saved)SG.img=saved.img;if(SG.src==='saved'&&!saved)SG.src='draw';
    el.innerHTML=`<div class="pd-tools">${[['saved','⭐ Saved'],['draw','✏️ Draw'],['type','⌨️ Type'],['pic','🖼 Picture']].map(([k,l])=>`<button type="button" class="pdb sm${SG.src===k?' on':''}" data-src="${k}"${k==='saved'&&!saved?' disabled':''}>${l}</button>`).join('')}</div>
      <div id="sgMake"></div>${r?`<h4 style="margin:14px 0 6px;font-size:13.5px">Place it – drag the signature; the slider sets its size</h4><div class="pd-tools"><button class="pdb sm" type="button" data-pv>◀</button><span data-pn></span><button class="pdb sm" type="button" data-nx>▶</button><span class="sp"></span><label class="pd-note" style="margin:0">Size <input type="range" min="8" max="70" value="${Math.round(SG.w*100)}" data-sz></label></div>
      <div class="pd-stage" id="sgStage"><canvas></canvas><div class="pd-sig" id="sgSig" hidden><img alt="signature"></div></div>`:'<p class="pd-note">Now choose the PDF to sign (above).</p>'}`;
    qa('[data-src]',el).forEach(b=>b.onclick=()=>{SG.src=b.dataset.src;if(SG.src==='saved'&&saved)SG.img=saved.img;H.repaint()});
    const mk=q('#sgMake',el);const use=(url,remember)=>{SG.img=url;if(remember){P.sigSet(url);say('Signature saved – it will also go to your other devices with the next backup / sync')}place()};
    if(SG.src==='saved'&&saved)mk.innerHTML=`<div class="pd-sigprev"><img src="${saved.img}" alt="saved signature"></div><button class="pdb sm" type="button" data-forget>🗑 Forget saved signature</button>`;
    else if(SG.src==='draw'){mk.innerHTML=`<canvas class="pd-pad" id="sgPad"></canvas><div class="pd-tools"><button class="pdb sm" type="button" data-clr>Clear</button><span>Ink</span>${['#0b2a8a','#000000'].map(k=>`<button type="button" class="pdb sm" data-ink="${k}" style="color:${k}">●</button>`).join('')}<span class="sp"></span><label class="ck pd-note" style="margin:0"><input type="checkbox" data-rem checked> Remember</label><button class="pdb pri sm" type="button" data-use>Use this</button></div>`;
      const pc=q('#sgPad',mk);const dpr=window.devicePixelRatio||1;pc.width=pc.clientWidth*dpr;pc.height=pc.clientHeight*dpr;const x=pc.getContext('2d');x.scale(dpr,dpr);x.lineCap='round';x.lineJoin='round';x.lineWidth=2.6;x.strokeStyle='#0b2a8a';let last=null,any=false;
      const at=e=>{const b=pc.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};pc.onpointerdown=e=>{last=at(e);pc.setPointerCapture(e.pointerId);any=true;x.beginPath();x.arc(last[0],last[1],1.2,0,7);x.fillStyle=x.strokeStyle;x.fill()};
      pc.onpointermove=e=>{if(!last)return;const p=at(e);x.beginPath();x.moveTo(last[0],last[1]);const mx=(last[0]+p[0])/2,my=(last[1]+p[1])/2;x.quadraticCurveTo(last[0],last[1],mx,my);x.lineTo(p[0],p[1]);x.stroke();last=p};pc.onpointerup=pc.onpointercancel=()=>{last=null};
      q('[data-clr]',mk).onclick=()=>{x.clearRect(0,0,pc.width,pc.height);any=false};qa('[data-ink]',mk).forEach(b=>b.onclick=()=>{x.strokeStyle=b.dataset.ink});
      q('[data-use]',mk).onclick=()=>{const t=any&&trim(pc,8);if(!t){say('Draw your signature first');return}use(t.toDataURL('image/png'),q('[data-rem]',mk).checked)}}
    else if(SG.src==='type'){mk.innerHTML=`<div class="pd-opt"><input type="text" data-nm placeholder="Your name" value="${E(LSname())}" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)"></div>
        <div class="pd-tools">${FONTS.map((f,k)=>`<button type="button" class="pdb sm" data-f="${k}" style="font-family:${E(f[0])};font-size:16px">${E(f[1])}</button>`).join('')}<span class="sp"></span><label class="ck pd-note" style="margin:0"><input type="checkbox" data-rem checked> Remember</label></div><div class="pd-sigprev" data-prev></div>`;
      let fk=0;const prev=()=>{const n=q('[data-nm]',mk).value.trim();const pv=q('[data-prev]',mk);if(!n){pv.innerHTML='<span class="pd-note">Type your name</span>';return null}const t=typed(n,FONTS[fk][0],'#0b2a8a');pv.innerHTML=t?`<img src="${t.toDataURL()}" alt="">`:'';return t};
      q('[data-nm]',mk).oninput=()=>{try{localStorage.setItem('nd_pdf_signame',q('[data-nm]',mk).value)}catch(e){}prev()};qa('[data-f]',mk).forEach(b=>b.onclick=()=>{fk=+b.dataset.f;const t=prev();if(t)use(t.toDataURL('image/png'),q('[data-rem]',mk).checked)});prev()}
    else if(SG.src==='pic'){mk.innerHTML=`<div class="pd-tools"><button class="pdb sm" type="button" data-pick>🖼 Choose a photo or scan of your signature</button><label class="ck pd-note" style="margin:0"><input type="checkbox" data-clear checked> Remove the white paper</label><label class="ck pd-note" style="margin:0"><input type="checkbox" data-rem checked> Remember</label></div><div class="pd-sigprev" data-prev><span class="pd-note">Sign on white paper and take a photo.</span></div>`;
      q('[data-pick]',mk).onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='image/*,.heic,.heif';i.onchange=async()=>{let f=i.files[0];if(!f)return;try{if(window.NDHEIC){const cv=await NDHEIC.convertList([f]);if(cv&&cv.out&&cv.out[0])f=cv.out[0]}
          const t=await fromPicture(f,q('[data-clear]',mk).checked);const u=t.toDataURL('image/png');q('[data-prev]',mk).innerHTML=`<img src="${u}" alt="">`;use(u,q('[data-rem]',mk).checked)}catch(e){say(e.message||String(e))}};i.click()}}
    const fg=q('[data-forget]',mk);if(fg)fg.onclick=()=>{if(!confirm('Forget the saved signature on this device? (Other devices forget it after the next sync.)'))return;P.sigSet(null);SG.img=null;SG.src='draw';H.repaint()};
    if(!r)return;const d=await pjDoc(r);if(c.live&&!c.live())return;SG.pg=Math.min(Math.max(1,SG.pg),d.numPages);if(!SG.hint){SG.pg=d.numPages;SG.hint=true}
    const stg=q('#sgStage',el),cv=q('canvas',stg),sig=q('#sgSig',el);
    const draw=async()=>{q('[data-pn]',el).textContent=`Page ${SG.pg} of ${d.numPages}`;const pg=await d.getPage(SG.pg);const vp=pg.getViewport({scale:1});const w=Math.min(el.clientWidth||700,760);await render(pg,w/vp.width*(window.devicePixelRatio||1),cv);cv.style.width=w+'px';place()};
    function place(){if(!sig)return;if(!SG.img){sig.hidden=true;return}sig.hidden=false;q('img',sig).src=SG.img;Object.assign(sig.style,{left:SG.x*100+'%',top:SG.y*100+'%',width:SG.w*100+'%'})}
    this._place=place;
    q('[data-pv]',el).onclick=()=>{if(SG.pg>1){SG.pg--;draw()}};q('[data-nx]',el).onclick=()=>{if(SG.pg<d.numPages){SG.pg++;draw()}};q('[data-sz]',el).oninput=e=>{SG.w=+e.target.value/100;place()};
    let st=null;sig.onpointerdown=e=>{const b=stg.getBoundingClientRect();st={dx:e.clientX-b.left-SG.x*b.width,dy:e.clientY-b.top-SG.y*b.height};sig.setPointerCapture(e.pointerId)};
    sig.onpointermove=e=>{if(!st)return;const b=stg.getBoundingClientRect();SG.x=Math.max(0,Math.min(1-SG.w,(e.clientX-b.left-st.dx)/b.width));SG.y=Math.max(0,Math.min(.98,(e.clientY-b.top-st.dy)/b.height));place()};sig.onpointerup=()=>{st=null};
    stg.onclick=e=>{if(e.target!==cv||!SG.img)return;const b=stg.getBoundingClientRect();const im=q('img',sig);const hr=im.naturalWidth?im.naturalHeight/im.naturalWidth:.35;SG.x=Math.max(0,Math.min(1-SG.w,(e.clientX-b.left)/b.width-SG.w/2));SG.y=Math.max(0,(e.clientY-b.top)/b.height-SG.w*hr*(b.width/b.height)/2);place()};
    await draw()},
  async run(c){const r=first(c);if(!SG.img)throw new Error('Make your signature first (Draw, Type or Picture)');const doc=await plDoc(r);await fonts(doc);const img=await doc.embedPng(Uint8Array.from(atob(SG.img.split(',')[1]),ch=>ch.charCodeAt(0)));
    const pgs=doc.getPages();const ix=c.o.which==='all'?H.seq(0,pgs.length-1):c.o.which==='last'?[pgs.length-1]:[SG.pg-1];const L=await lib();
    for(const i of ix){const p=pgs[i],f=frame(p);const w=SG.w*f.W,h=w*img.height/img.width;const X=SG.x*f.W,Y=f.H-SG.y*f.H-h;const a=f.pt(X,Y);p.drawImage(img,{x:a.x,y:a.y,width:w,height:h,rotate:L.degrees(f.rot)});
      let y=Y-12;if(c.o.date){await label(doc,p,f,'Date: '+dmy(),{X:X+w/2,Y:y,align:'c',size:10});y-=13}if(String(c.o.cap||'').trim())await label(doc,p,f,c.o.cap.trim(),{X:X+w/2,Y:y,align:'c',size:10})}
    return{files:[fileOut(`${base(r.name)}_signed.pdf`,await out(doc))],msg:`Signed on ${ix.length===1?'page '+(ix[0]+1):ix.length+' pages'}`}}});
const LSname=()=>{try{return localStorage.getItem('nd_pdf_signame')||''}catch(e){return''}};

/* ---------------- flatten form ---------------- */
P.add({id:'flatten',g:'stamp',ic:'🧱',name:'Flatten PDF form',desc:'Turn filled-in form fields into fixed page content',kw:'flatten form fields fillable lock fixed',accept:'pdf',runLabel:'Flatten',
  async run(c){const r=first(c);const doc=await plDoc(r);let form;try{form=doc.getForm()}catch(e){throw new Error('The form in this PDF could not be read')}const n=form.getFields().length;
    if(!n)throw new Error('This PDF has no form fields – nothing to flatten');try{form.flatten({updateFieldAppearances:true})}catch(e){form.flatten({updateFieldAppearances:false})}
    return{files:[fileOut(`${base(r.name)}_flat.pdf`,await out(doc))],msg:`${n} field${n>1?'s':''} fixed into the page`}}});
P.stamp={fmtDate};
})();
