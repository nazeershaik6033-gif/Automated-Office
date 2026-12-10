/* =====================================================================
   EPFO Desk · PDF TOOLS – shrink, secure & edit
   Stage 2 fills these in (compress, passwords, redact, compare, annotate,
   editor, Word to PDF). Until then they show as "next" cards.
   ===================================================================== */
(function(){
'use strict';
const P=window.NDPDF;if(!P)return;
[['compress','🗜','Compress PDF','Make a PDF smaller for e-mail and upload limits'],
 ['protect','🔒','Password protect','Lock a PDF with a password (AES-256)'],
 ['unlock','🔓','Unlock PDF','Remove a PDF’s password or printing / copying limits'],
 ['chpass','🔑','Change password','Replace the password or permissions'],
 ['restrict','⛔','Restrict permissions','Block copying, editing or printing'],
 ['redact','⬛','Redact (black out)','Black out text so it is really removed'],
 ['compare','🆚','Compare PDFs','Side by side, overlay and difference views'],
 ['annotate','🖍','Annotate','Highlight, underline, draw and comment'],
 ['editor','📝','PDF editor','Add text and pictures, fill forms'],
 ['studio','🧰','PDF studio','Organise, annotate, sign and watermark in one place'],
 ['word2pdf','📘','Word to PDF','Convert Word (.docx) letters to PDF']
].forEach(([id,ic,name,desc])=>{if(!P.tool(id))P.add({id,g:'sec',ic,name,desc,soon:true})});
})();
