/* =====================================================================
   EPFO Desk · PDF TOOLS – inspect
   details (title, author …) edit / remove · page counter · page sizes ·
   version & security · fonts · structure · colour spaces · size analyser
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;const H=P.H;const {q,qa,E,base,fileOut,pjDoc,plDoc,out,lib,size,tick}=H;
const first=c=>c.files[0];
const yes=(b,t,f)=>b?`<span class="ok">${t||'Yes'}</span>`:`<span>${f||'No'}</span>`;
const kv=L=>`<div class="kv">${L.filter(Boolean).map(([k,v])=>`<span>${E(k)}</span><span>${v}</span>`).join('')}</div>`;
const nm=n=>{if(n==null)return'';try{if(n.decodeText)return n.decodeText();if(n.asString)return n.asString().replace(/^\//,'')}catch(e){}return String(n).replace(/^\//,'')};
const PAPERS=[['A0',841,1189],['A1',594,841],['A2',420,594],['A3',297,420],['A4',210,297],['A5',148,210],['A6',105,148],['B4',250,353],['B5',176,250],['Letter',215.9,279.4],['Legal',215.9,355.6],['Tabloid',279.4,431.8],['Foolscap',203.2,330.2]];
function paper(wmm,hmm){const a=Math.min(wmm,hmm),b=Math.max(wmm,hmm);const p=PAPERS.find(([,x,y])=>Math.abs(a-x)<=2.5&&Math.abs(b-y)<=2.5);return p?p[0]:'Custom'}
const r1=n=>Math.round(n*10)/10;

/* ---------------- details (metadata) ---------------- */
const FIELDS=[['title','Title'],['author','Author'],['subject','Subject'],['keywords','Keywords'],['creator','Made with (creator)'],['producer','PDF made by (producer)']];
P.add({id:'meta',g:'info',ic:'🏷',name:'PDF details (metadata)',desc:'See and change title, author, subject and keywords',kw:'metadata properties title author subject keywords info edit',accept:'pdf',runLabel:'Save with these details',
  async panel(c,el){const r=first(c);if(!r){el.innerHTML='';return}const doc=await plDoc(r);if(c.live&&!c.live())return;const v={title:doc.getTitle(),author:doc.getAuthor(),subject:doc.getSubject(),keywords:doc.getKeywords(),creator:doc.getCreator(),producer:doc.getProducer()};
    const dt=d=>d?d.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'–';
    el.innerHTML=`<div class="pd-opts" style="margin-top:12px">${FIELDS.map(([k,l])=>`<div class="pd-opt"><label>${E(l)}</label><input type="text" data-m="${k}" value="${E(v[k]||'')}"></div>`).join('')}</div>
      <div class="pd-rep">${kv([['Created',E(dt(doc.getCreationDate()))],['Last changed',E(dt(doc.getModificationDate()))],['Pages',doc.getPageCount()]])}</div>`},
  async run(c){const r=first(c);const doc=await plDoc(r);const v={};qa('[data-m]').forEach(i=>v[i.dataset.m]=i.value.trim());
    doc.setTitle(v.title||'');doc.setAuthor(v.author||'');doc.setSubject(v.subject||'');doc.setKeywords((v.keywords||'').split(/[,;]+/).map(s=>s.trim()).filter(Boolean));doc.setCreator(v.creator||'');doc.setProducer(v.producer||'');doc.setModificationDate(new Date());
    return{files:[fileOut(`${base(r.name)}.pdf`,await out(doc))],msg:'Details updated'}}});
P.add({id:'stripmeta',g:'info',ic:'🧽',name:'Remove PDF details',desc:'Strip author, software, dates and hidden XMP metadata',kw:'remove metadata privacy clean strip author anonymous',accept:'pdf',runLabel:'Remove details',
  async run(c){const r=first(c);const L=await lib();const doc=await plDoc(r);const gone=[];
    const info=doc.getInfoDict();for(const k of info.keys()){gone.push(nm(k));info.delete(k)}
    const N=L.PDFName.of;if(doc.catalog.get(N('Metadata'))){doc.catalog.delete(N('Metadata'));gone.push('XMP metadata')}
    let pm=0;doc.getPages().forEach(p=>{['Metadata','PieceInfo'].forEach(k=>{if(p.node.get(N(k))){p.node.delete(N(k));pm++}})});if(pm)gone.push(`${pm} page-level metadata item${pm>1?'s':''}`);
    if(doc.catalog.get(N('PieceInfo'))){doc.catalog.delete(N('PieceInfo'));gone.push('PieceInfo')}
    return{files:[fileOut(`${base(r.name)}_clean.pdf`,await out(doc))],msg:gone.length?'Removed: '+gone.join(', '):'There were no details to remove'}}});

/* ---------------- pages ---------------- */
async function pageList(r){const d=await pjDoc(r);const L=[];for(let i=1;i<=d.numPages;i++){const pg=await d.getPage(i);const vp=pg.getViewport({scale:1});const [x0,y0,x1,y1]=pg.view;
    L.push({i,w:vp.width,h:vp.height,rot:pg.rotate,mw:Math.abs(x1-x0),mh:Math.abs(y1-y0)});if(i%50===0)await tick()}return{d,L}}
P.add({id:'pagecount',g:'info',ic:'🔢',name:'PDF page counter',desc:'How many pages – with paper sizes and direction, for one or many PDFs',kw:'count pages number how many total',accept:'pdf',multi:true,auto:true,runLabel:'Count again',
  async run(c){let tot=0;const rows=[];for(const r of c.files){const {L}=await pageList(r);tot+=L.length;const g={};L.forEach(p=>{const k=paper(p.w/H.PT_MM,p.h/H.PT_MM)+' '+(p.w>p.h?'landscape':'portrait');g[k]=(g[k]||0)+1});
      rows.push(`<tr><td>${E(r.name)}</td><td><b>${L.length}</b></td><td>${Object.entries(g).map(([k,n])=>`${n} × ${E(k)}`).join('<br>')}</td></tr>`)}
    return{html:`<p style="font-size:15px;margin:4px 0 10px"><b>${tot}</b> page${tot>1?'s':''}${c.files.length>1?` in ${c.files.length} PDFs`:''}</p><table><tr><th>File</th><th>Pages</th><th>Sizes</th></tr>${rows.join('')}</table>`}}});
P.add({id:'pagesize',g:'info',ic:'📏',name:'Page size & direction',desc:'Exact size, paper name, rotation and page boxes of every page',kw:'dimensions size paper a4 letter orientation rotation boxes',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const {L}=await pageList(r);let boxes={};try{const doc=await plDoc(r);doc.getPages().forEach((p,k)=>{const f=b=>`${r1(b.width/H.PT_MM)} × ${r1(b.height/H.PT_MM)}`;const m=p.getMediaBox(),cb=p.getCropBox(),tb=p.getTrimBox(),bb=p.getBleedBox();
      const x=[];if(f(cb)!==f(m))x.push('Crop '+f(cb));if(f(tb)!==f(cb))x.push('Trim '+f(tb));if(f(bb)!==f(cb))x.push('Bleed '+f(bb));boxes[k+1]=x.join(' · ')})}catch(e){}
    return{html:`<table><tr><th>Page</th><th>Size (mm)</th><th>Inches</th><th>Points</th><th>Paper</th><th>Direction</th><th>Turned</th><th>Other boxes</th></tr>${L.map(p=>{const wm=p.w/H.PT_MM,hm=p.h/H.PT_MM;
      return`<tr><td>${p.i}</td><td>${r1(wm)} × ${r1(hm)}</td><td>${(p.w/72).toFixed(2)} × ${(p.h/72).toFixed(2)}</td><td>${r1(p.w)} × ${r1(p.h)}</td><td>${paper(wm,hm)}</td><td>${p.w>p.h?'Landscape':p.w<p.h?'Portrait':'Square'}</td><td>${p.rot?p.rot+'°':'–'}</td><td>${E(boxes[p.i]||'')}</td></tr>`}).join('')}</table>`}}});

/* ---------------- version & security ---------------- */
async function facts(r){const d=await pjDoc(r);let md={};try{md=await d.getMetadata()}catch(e){}const info=md.info||{};const xmp=md.metadata?md.metadata.getAll():{};
  const head=new TextDecoder('latin1').decode(r.bytes.slice(0,1024));const hv=(/%PDF-(\d\.\d)/.exec(head)||[])[1]||'?';let mark=null;try{mark=await d.getMarkInfo()}catch(e){}
  let js=null;try{js=await d.getJSActions()}catch(e){}let perms=null;try{perms=await d.getPermissions()}catch(e){}let att=null;try{att=await d.getAttachments()}catch(e){}let out=null;try{out=await d.getOutline()}catch(e){}
  let oc=null;try{oc=await d.getOptionalContentConfig();oc=oc?[...oc]:null}catch(e){oc=null}
  const xs=JSON.stringify(xmp);const pdfa=(/pdfaid:part["']?\s*:\s*["']?(\d)/.exec(xs)||[])[1];const pdfaC=(/pdfaid:conformance["']?\s*:\s*["']?(\w)/.exec(xs)||[])[1];
  return{d,info,xmp,hv,ver:info.PDFFormatVersion||hv,enc:info.EncryptFilterName||(r.pw?'Standard':null),lin:!!info.IsLinearized,form:!!info.IsAcroFormPresent,xfa:!!info.IsXFAPresent,sig:!!info.IsSignaturesPresent,
    tagged:!!(mark&&mark.Marked),js:js&&Object.keys(js).length?Object.keys(js).length:0,perms,att:att?Object.keys(att).length:0,outline:out?out.length:0,layers:oc?oc.length:0,pdfa:pdfa?`PDF/A-${pdfa}${(pdfaC||'').toLowerCase()}`:null}}
const PERM={4:'Print',8:'Change the document',16:'Copy text and pictures',32:'Add comments / fill forms',256:'Fill form fields',512:'Copy for accessibility',1024:'Assemble pages',2048:'Print in high quality'};
P.add({id:'version',g:'info',ic:'🧾',name:'PDF version & security',desc:'PDF version, password / lock, tagging, PDF/A and fast web view',kw:'version encryption password locked tagged accessible pdf/a linearized web check',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const f=await facts(r);const allowed=f.perms?Object.entries(PERM).filter(([b])=>f.perms.includes(+b)).map(([,t])=>t):null;
    return{html:kv([['PDF version',`<b>${E(f.ver)}</b>${f.hv!==f.ver?` (file header says ${E(f.hv)})`:''}`],['Password / lock',f.enc?`<span class="no">Locked (${E(f.enc)})</span>${r.pw?' – needs a password to open':' – opens without a password, but some actions are restricted'}`:yes(false,'','Not locked')],
      allowed?['Allowed actions',allowed.length?E(allowed.join(', ')):'<span class="no">Nothing beyond viewing</span>']:null,['Tagged (accessible)',yes(f.tagged)],['PDF/A (archival)',f.pdfa?`<span class="ok">${E(f.pdfa)}</span>`:'No'],['Fast web view',yes(f.lin)],
      ['Fillable form',f.form?(f.xfa?'<span class="no">Yes – XFA form (fills only in Adobe Reader)</span>':'<span class="ok">Yes</span>'):'No'],['Digital signatures',yes(f.sig)],['JavaScript inside',f.js?`<span class="no">Yes (${f.js})</span>`:'No'],
      ['Made with',E([f.info.Creator,f.info.Producer].filter(Boolean).join(' · ')||'–')],['Pages',f.d.numPages]])}}});

/* ---------------- fonts, images and structure (pdf-lib object walk) ---------------- */
async function walk(r){const L=await lib();const doc=await plDoc(r);const N=L.PDFName.of;const look=o=>o instanceof L.PDFRef?doc.context.lookup(o):o;const dict=o=>{o=look(o);return o instanceof L.PDFDict?o:(o&&o.dict instanceof L.PDFDict?o.dict:null)};
  const fonts=new Map(),imgs=new Map(),annots={},cs=new Map();const seenX=new Set();
  const csName=v=>{v=look(v);if(!v)return'–';if(v instanceof L.PDFName)return nm(v);if(v instanceof L.PDFArray){const a=v.asArray().map(look);const t=nm(a[0]);if(t==='ICCBased'){const s=look(a[1]);const n=s&&s.dict?look(s.dict.get(N('N'))):null;return`ICC (${n&&n.asNumber?({1:'Gray',3:'RGB',4:'CMYK'}[n.asNumber()]||n.asNumber()):'?'})`}
      if(t==='Indexed')return'Indexed '+csName(a[1]);if(t==='Separation')return'Spot colour '+nm(a[1]);if(t==='DeviceN')return'DeviceN';return t}return'?'};
  const res=(rd,pn,depth)=>{rd=dict(rd);if(!rd||depth>3)return;
    const F=dict(rd.get(N('Font')));if(F)for(const [k,v] of F.entries()){const key=v instanceof L.PDFRef?v.toString():nm(k)+pn;const fd=dict(v);if(!fd)continue;let x=fonts.get(key);
      if(!x){const sub=nm(fd.get(N('Subtype')));let desc=dict(fd.get(N('FontDescriptor')));if(sub==='Type0'){const df=look(fd.get(N('DescendantFonts')));const d0=df&&df.asArray?dict(df.asArray()[0]):null;if(d0)desc=dict(d0.get(N('FontDescriptor')))}
        const emb=sub==='Type3'?true:!!(desc&&(desc.get(N('FontFile'))||desc.get(N('FontFile2'))||desc.get(N('FontFile3'))));const bf=nm(fd.get(N('BaseFont')))||nm(k);const enc=look(fd.get(N('Encoding')));
        x={name:bf.replace(/^[A-Z]{6}\+/,''),subset:/^[A-Z]{6}\+/.test(bf),type:sub,emb,enc:enc instanceof L.PDFName?nm(enc):enc?'Custom':'Built-in',pages:new Set()};fonts.set(key,x)}x.pages.add(pn)}
    const X=dict(rd.get(N('XObject')));if(X)for(const [k,v] of X.entries()){const o=look(v);const sd=o&&o.dict;if(!sd)continue;const st=nm(sd.get(N('Subtype')));const key=v instanceof L.PDFRef?v.toString():nm(k)+pn;
      if(st==='Image'){let x=imgs.get(key);if(!x){const flt=look(sd.get(N('Filter')));const fl=flt instanceof L.PDFArray?flt.asArray().map(nm).join('+'):nm(flt)||'none';const num=n=>{n=look(sd.get(N(n)));return n&&n.asNumber?n.asNumber():0};
          x={w:num('Width'),h:num('Height'),bpc:num('BitsPerComponent'),cs:sd.get(N('ImageMask'))?'Mask':csName(sd.get(N('ColorSpace'))),flt:fl,bytes:o.contents?o.contents.length:(o.getContentsSize?o.getContentsSize():0),pages:new Set()};imgs.set(key,x)}x.pages.add(pn)}
      else if(st==='Form'&&!seenX.has(key)){seenX.add(key);res(sd.get(N('Resources')),pn,depth+1)}}
    const C=dict(rd.get(N('ColorSpace')));if(C)for(const [,v] of C.entries()){const t=csName(v);cs.set(t,(cs.get(t)||0)+1)}};
  doc.getPages().forEach((p,k)=>{res(p.node.Resources(),k+1,0);const A=look(p.node.get(N('Annots')));if(A&&A.asArray)A.asArray().forEach(a=>{const ad=dict(a);if(!ad)return;const t=nm(ad.get(N('Subtype')))||'?';annots[t]=(annots[t]||0)+1})});
  return{doc,L,N,look,fonts:[...fonts.values()],imgs:[...imgs.values()],annots,cs}}
const FLT={DCTDecode:'JPEG',FlateDecode:'ZIP (lossless)',JBIG2Decode:'JBIG2 (black & white)',CCITTFaxDecode:'Fax (black & white)',JPXDecode:'JPEG 2000',RunLengthDecode:'Run-length',LZWDecode:'LZW',none:'Not compressed'};
const pagesTxt=s=>{const a=[...s].sort((x,y)=>x-y);if(a.length>8)return`${a.length} pages`;return a.join(', ')};
P.add({id:'fonts',g:'info',ic:'🔠',name:'PDF font inspector',desc:'Which fonts are used, and whether they are embedded',kw:'fonts typeface embedded missing subset',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const w=await walk(r);const F=w.fonts.sort((a,b)=>a.name.localeCompare(b.name));const miss=F.filter(f=>!f.emb);
    return{msg:`${F.length} font${F.length===1?'':'s'}${miss.length?` · ${miss.length} not embedded`:''}`,html:F.length?`${miss.length?`<p><span class="no">${miss.length} font${miss.length>1?'s are':' is'} not embedded</span> – the PDF may look different on another computer.</p>`:'<p><span class="ok">All fonts are embedded</span> – the PDF looks the same everywhere.</p>'}
      <table><tr><th>Font</th><th>Type</th><th>Embedded</th><th>Encoding</th><th>Pages</th></tr>${F.map(f=>`<tr><td>${E(f.name)}${f.subset?' <small class="pd-note">(subset)</small>':''}</td><td>${E(f.type)}</td><td>${f.emb?'<span class="ok">Yes</span>':'<span class="no">No</span>'}</td><td>${E(f.enc)}</td><td>${pagesTxt(f.pages)}</td></tr>`).join('')}</table>`:'<p>No fonts – the pages are pictures only (a scan).</p>'}}});
P.add({id:'colors',g:'info',ic:'🎨',name:'Colour space inspector',desc:'Picture colour types (RGB, CMYK, grey) and comment types',kw:'color colour cmyk rgb grayscale images print annotations',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const w=await walk(r);const g={};w.imgs.forEach(i=>{g[i.cs]=(g[i.cs]||0)+1});
    return{html:`<h4>Pictures</h4>${w.imgs.length?`<p>${Object.entries(g).map(([k,n])=>`<b>${n}</b> × ${E(k)}`).join(' · ')}</p><table><tr><th>Size (px)</th><th>Colour</th><th>Bits</th><th>Stored as</th><th>Bytes</th><th>Pages</th></tr>${w.imgs.slice(0,300).map(i=>`<tr><td>${i.w} × ${i.h}</td><td>${E(i.cs)}</td><td>${i.bpc||'–'}</td><td>${E(i.flt.split('+').map(x=>FLT[x]||x).join(' + '))}</td><td>${size(i.bytes)}</td><td>${pagesTxt(i.pages)}</td></tr>`).join('')}</table>`:'<p>No pictures.</p>'}
      <h4>Colour spaces named on the pages</h4><p>${w.cs.size?[...w.cs].map(([k,n])=>`${E(k)} (${n})`).join(' · '):'Only the standard RGB / CMYK / grey ones.'}</p>
      <h4>Comments and other annotations</h4><p>${Object.keys(w.annots).length?Object.entries(w.annots).map(([k,n])=>`<b>${n}</b> × ${E(k)}`).join(' · '):'None.'}</p>`}}});
P.add({id:'structure',g:'info',ic:'🧬',name:'PDF structure inspector',desc:'Version, pages, fonts, pictures, attachments, comments, layers, forms',kw:'structure inspect analyse overview summary internals',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const f=await facts(r);let w=null,werr='';try{w=await walk(r)}catch(e){werr=e.message}let fields=0;try{fields=w?w.doc.getForm().getFields().length:0}catch(e){}
    const {L:pl}=await pageList(r);const sz={};pl.forEach(p=>{const k=paper(p.w/H.PT_MM,p.h/H.PT_MM);sz[k]=(sz[k]||0)+1});
    return{html:kv([['File',`${E(r.name)} · ${size(r.size)}`],['PDF version',E(f.ver)],['Pages',`${pl.length} (${Object.entries(sz).map(([k,n])=>`${n} × ${k}`).join(', ')})`],['Locked',f.enc?'<span class="no">Yes</span>':'No'],
      w?['Fonts',`${w.fonts.length} (${w.fonts.filter(x=>!x.emb).length} not embedded)`]:null,w?['Pictures',`${w.imgs.length}${w.imgs.length?` · ${size(w.imgs.reduce((a,i)=>a+i.bytes,0))}`:''}`]:null,
      w?['Comments / links',Object.keys(w.annots).length?Object.entries(w.annots).map(([k,n])=>`${n} ${E(k)}`).join(', '):'None']:null,['Bookmarks',f.outline?`${f.outline} at the top level`:'None'],['Attachments',f.att||'None'],
      ['Layers',f.layers||'None'],['Form fields',f.form?(fields||'yes')+(f.xfa?' (XFA)':''):'None'],['Digital signatures',f.sig?'Yes':'No'],['JavaScript',f.js?`<span class="no">Yes</span>`:'No'],['Tagged',f.tagged?'Yes':'No'],['PDF/A',f.pdfa||'No'],
      ['Title',E(f.info.Title||'–')],['Author',E(f.info.Author||'–')],['Made with',E([f.info.Creator,f.info.Producer].filter(Boolean).join(' · ')||'–')]])+(werr?`<p class="pd-note">${E(werr)}</p>`:'')}}});

/* ---------------- size analyser ---------------- */
P.add({id:'sizes',g:'info',ic:'⚖️',name:'PDF size analyser',desc:'See what makes a PDF large: pictures, fonts, pages',kw:'size large big heavy why analyse mb bytes',accept:'pdf',auto:true,runLabel:'Check again',
  async run(c){const r=first(c);const L=await lib();const doc=await plDoc(r);const N=L.PDFName.of;const look=o=>o instanceof L.PDFRef?doc.context.lookup(o):o;
    const fontFiles=new Set(),contents=new Set();
    for(const [,o] of doc.context.enumerateIndirectObjects()){if(o instanceof L.PDFDict&&nm(o.get(N('Type')))==='FontDescriptor')['FontFile','FontFile2','FontFile3'].forEach(k=>{const v=o.get(N(k));if(v)fontFiles.add(v.toString())})}
    const pageOf=new Map();doc.getPages().forEach((p,k)=>{const cn=p.node.get(N('Contents'));const add=v=>{if(v instanceof L.PDFRef){contents.add(v.toString());pageOf.set(v.toString(),k+1)}};if(cn instanceof L.PDFArray)cn.asArray().forEach(add);else add(cn)});
    const cat={Pictures:0,Fonts:0,'Page text & drawings':0,'Drawings reused on pages':0,Attachments:0,'Hidden details (XMP)':0,'Colour profiles':0,Other:0};const big=[];let streams=0;
    for(const [ref,o] of doc.context.enumerateIndirectObjects()){if(!o||!o.dict)continue;const n=o.contents?o.contents.length:(o.getContentsSize?o.getContentsSize():0);if(!n)continue;streams+=n;const d=o.dict,id=ref.toString();
      const ty=nm(d.get(N('Type'))),st=nm(d.get(N('Subtype')));let k='Other',what='';
      if(st==='Image'){k='Pictures';const w=look(d.get(N('Width'))),h=look(d.get(N('Height')));what=`${w&&w.asNumber?w.asNumber():'?'} × ${h&&h.asNumber?h.asNumber():'?'} px picture`}
      else if(fontFiles.has(id)||d.get(N('Length1'))||['Type1C','CIDFontType0C','OpenType'].includes(st)){k='Fonts';what='font file'}
      else if(contents.has(id)){k='Page text & drawings';what='page '+pageOf.get(id)+' content'}else if(st==='Form'){k='Drawings reused on pages';what='reusable drawing'}
      else if(ty==='EmbeddedFile'){k='Attachments';what='attached file'}else if(ty==='Metadata'){k='Hidden details (XMP)';what='XMP details'}else if(d.get(N('N'))&&d.get(N('Alternate'))){k='Colour profiles';what='colour profile'}else what=ty||st||'data';
      cat[k]+=n;big.push({n,what,k})}
    const total=r.size,over=Math.max(0,total-streams);cat['PDF structure']=over;const mx=Math.max(1,...Object.values(cat));big.sort((a,b)=>b.n-a.n);
    const tip=cat.Pictures>total*.6?'Most of the size is pictures (often scans). <b>Compress PDF</b> (coming in the next update) or re-scanning at 150–200 dpi in black & white will make it much smaller.':cat.Fonts>total*.4?'Fonts take most of the space – usually full fonts embedded more than once. Saving it again from Word with “Embed only the characters used” helps.':cat.Attachments>total*.4?'Attached files take most of the space – see 📎 Attachments in a PDF.':'';
    return{msg:size(total),html:`<p style="font-size:15px;margin:2px 0 10px">Total <b>${size(total)}</b> · ${doc.getPageCount()} pages · about ${size(total/Math.max(1,doc.getPageCount()))} per page</p>${tip?`<p>💡 ${tip}</p>`:''}
      <table><tr><th>What</th><th>Size</th><th>Share</th><th style="width:40%"></th></tr>${Object.entries(cat).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<tr><td>${E(k)}</td><td>${size(n)}</td><td>${Math.round(n/total*100)}%</td><td><div class="bar" style="width:${n/mx*100}%"></div></td></tr>`).join('')}</table>
      <h4>Largest items</h4><table><tr><th>Item</th><th>Kind</th><th>Size</th></tr>${big.slice(0,12).map(x=>`<tr><td>${E(x.what)}</td><td>${E(x.k)}</td><td>${size(x.n)}</td></tr>`).join('')}</table>`}}});
})();
