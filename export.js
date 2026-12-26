/* PDF и Word с точными размерами */
let inkReady;
const inkFonts=()=>inkReady||=Promise.all(Object.entries(INK_FONTS).map(async([k,v])=>{const f=new FontFace('InkSerif',Uint8Array.from(atob(v),c=>c.charCodeAt(0)),{weight:k=='bold'?'700':'400',style:k=='italic'?'italic':'normal'});document.fonts.add(await f.load())}));

/* PDF повторяет предпросмотр: берём позиции букв из разметки браузера */
async function savePdf(mode){const btn=$('#pdfbtn');btn.disabled=true;btn.textContent='Готовлю PDF…';
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0';host.innerHTML=$('#print').innerHTML;document.body.append(host);
 try{await inkFonts();await document.fonts.ready;
  const w=mode=='a5'?148:297,o=w>210?'l':'p',pdf=new jspdf.jsPDF({unit:'mm',format:[w,210],orientation:o,compress:true}),mm=25.4/96;
  for(const[k,v]of Object.entries(INK_FONTS)){pdf.addFileToVFS(k+'.ttf',v);pdf.addFont(k+'.ttf','Ink',k)}
  [...host.querySelectorAll('.sheet')].forEach((s,n)=>{if(n)pdf.addPage([w,210],o);const base=s.getBoundingClientRect(),walk=document.createTreeWalker(s,NodeFilter.SHOW_TEXT),range=document.createRange();let node;
   while(node=walk.nextNode()){const st=getComputedStyle(node.parentElement),t=node.data;let run='',at;
    pdf.setFont('Ink',st.fontStyle=='italic'?'italic':+st.fontWeight>=600?'bold':'normal');pdf.setFontSize(parseFloat(st.fontSize)*.75);
    const flush=hyphen=>{if(run)pdf.text(run+(hyphen&&!/[-—–]$/.test(run)?'-':''),(at.left-base.left)*mm,(at.top-base.top+at.height*.805)*mm);run=''};
    for(let i=0;i<t.length;i++){if(/\s/.test(t[i])){flush();continue}if(t[i]=='\u00ad')continue;
     range.setStart(node,i);range.setEnd(node,i+1);const rs=range.getClientRects(),r=rs[rs.length-1];if(!r)continue;
     if(run&&Math.abs(r.top-at.top)>2)flush(true);if(!run)at=r;run+=t[i]}
    flush()}});
  download(fname()+({a5:' А5',two:' 2 на А4',booklet:' брошюра'})[mode]+'.pdf',pdf.output('blob'))}
 catch(e){console.error(e);toast('Не получилось создать PDF')}
 finally{host.remove();btn.disabled=false;btn.textContent='Скачать PDF'}}

/* настоящий .docx: лист А5, зеркальные поля, красная строка 8 мм, номера страниц */
function doc(){const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
 p=(t,s)=>`<w:p>${s?`<w:pPr><w:pStyle w:val="${s}"/></w:pPr>`:''}<w:r><w:t xml:space="preserve">${X(t)}</w:t></w:r></w:p>`,
 style=(id,name,pp,rp)=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${id=='Normal'?'':'<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:pPr>${pp}</w:pPr><w:rPr>${rp}</w:rPr></w:style>`,
 body=p(B.title,'Title')+p(B.author,'Subtitle')+(B.preface.trim()?p('От автора','Heading1')+paras(B.preface).map(x=>p(x)).join(''):'')+B.chapters.map((c,i)=>p(c.name||'Глава '+(i+1),'Heading1')+paras(c.text).map(x=>p(x)).join('')).join(''),
 type='application/vnd.openxmlformats-officedocument.wordprocessingml.',ct=(n,t)=>`<Override PartName="/word/${n}.xml" ContentType="${type}${t}+xml"/>`,
 rel=(id,t,target)=>`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${target}"/>`,
 rels=x=>`${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
 const files=[['[Content_Types].xml',`${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ct('document','document.main')}${ct('styles','styles')}${ct('settings','settings')}${ct('footer1','footer')}</Types>`],
 ['_rels/.rels',rels(rel('r1','officeDocument','word/document.xml'))],
 ['word/_rels/document.xml.rels',rels(rel('r1','styles','styles.xml')+rel('r2','settings','settings.xml')+rel('r3','footer','footer1.xml'))],
 ['word/settings.xml',`${head}<w:settings ${ns}><w:mirrorMargins/><w:autoHyphenation/></w:settings>`],
 ['word/styles.xml',`${head}<w:styles ${ns}>${style('Normal','Normal','<w:spacing w:after="0" w:line="264" w:lineRule="auto"/><w:ind w:firstLine="454"/><w:jc w:val="both"/>','<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="23"/><w:lang w:val="ru-RU"/>')}${style('Title','Title','<w:spacing w:before="2400" w:after="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>','<w:b/><w:sz w:val="48"/>')}${style('Subtitle','Subtitle','<w:ind w:firstLine="0"/><w:jc w:val="center"/>','<w:sz w:val="28"/>')}${style('Heading1','heading 1','<w:keepNext/><w:spacing w:before="280" w:after="260"/><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>','<w:b/><w:sz w:val="28"/>')}</w:styles>`],
 ['word/footer1.xml',`${head}<w:ftr ${ns}><w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr="PAGE"/></w:p></w:ftr>`],
 ['word/document.xml',`${head}<w:document ${ns}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="r3"/><w:pgSz w:w="8391" w:h="11906"/><w:pgMar w:top="964" w:right="907" w:bottom="1134" w:left="1247" w:header="454" w:footer="454" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`]];
 download(fname()+'.docx',new Blob([zip(files)],{type:type+'document'}))}

/* редактор: каждый абзац — отдельный <p>, красная строка видна сразу */
function readText(el){let out='',first=true;const walk=n=>{if(n.nodeType==3){out+=n.data;first=false;return}if(n.nodeName=='BR'){if(n.nextSibling){out+='\n'}return}if(/^(P|DIV|LI|H\d)$/.test(n.nodeName)){if(!first)out+='\n';first=false}n.childNodes.forEach(walk)};el.childNodes.forEach(walk);return out.replace(/\u00a0/g,' ')}
function setupEditor(t,text){document.execCommand('defaultParagraphSeparator',false,'p');
 t.innerHTML=text.split('\n').map(l=>`<p>${esc(l)||'<br>'}</p>`).join('');
 Object.defineProperty(t,'value',{get:()=>readText(t)});
 const empty=()=>t.classList.toggle('empty-text',!t.textContent&&t.children.length<2);empty();
 t.addEventListener('input',()=>{if(t.firstChild?.nodeType==3)document.execCommand('formatBlock',false,'p');empty()});
 t.addEventListener('beforeinput',e=>{if(e.inputType.startsWith('format'))e.preventDefault()});
 t.addEventListener('drop',e=>e.preventDefault())}
