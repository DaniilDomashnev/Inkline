/* PDF и Word с точными размерами */
let inkReady;
const inkFonts=()=>inkReady||=Promise.all(Object.entries(INK_FONTS).map(async([k,v])=>{const f=new FontFace('InkSerif',Uint8Array.from(atob(v),c=>c.charCodeAt(0)),{weight:k=='bold'?'700':'400',style:k=='italic'?'italic':'normal'});document.fonts.add(await f.load())}));

/* PDF повторяет предпросмотр: берём позиции букв из разметки браузера */
async function savePdf(mode){const btn=$('#pdfbtn');btn.disabled=true;btn.textContent='Готовлю PDF…';
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0';host.innerHTML=$('#print').innerHTML;document.body.append(host);
 try{await inkFonts();await document.fonts.ready;
  const box=host.querySelector('.sheet').getBoundingClientRect(),w=Math.round(box.width*25.4/96),h=Math.round(box.height*25.4/96),o=w>h?'l':'p',pdf=new jspdf.jsPDF({unit:'mm',format:[w,h],orientation:o,compress:true}),mm=25.4/96;
  for(const[k,v]of Object.entries(INK_FONTS)){pdf.addFileToVFS(k+'.ttf',v);pdf.addFont(k+'.ttf','Ink',k)}
  [...host.querySelectorAll('.sheet')].forEach((s,n)=>{if(n)pdf.addPage([w,h],o);const base=s.getBoundingClientRect(),walk=document.createTreeWalker(s,NodeFilter.SHOW_TEXT),range=document.createRange();let node;
   while(node=walk.nextNode()){const st=getComputedStyle(node.parentElement),t=node.data;let run='',at;
    pdf.setFont('Ink',st.fontStyle=='italic'?'italic':+st.fontWeight>=600?'bold':'normal');pdf.setFontSize(parseFloat(st.fontSize)*.75);
    const flush=hyphen=>{if(run)pdf.text(run+(hyphen&&!/[-—–]$/.test(run)?'-':''),(at.left-base.left)*mm,(at.top-base.top+at.height*.805)*mm);run=''};
    for(let i=0;i<t.length;i++){if(/\s/.test(t[i])){flush();continue}if(t[i]=='\u00ad')continue;
     range.setStart(node,i);range.setEnd(node,i+1);const rs=range.getClientRects(),r=rs[rs.length-1];if(!r)continue;
     if(run&&Math.abs(r.top-at.top)>2)flush(true);if(!run)at=r;run+=t[i]}
    flush()}});
  download(fname()+({a5:' страницы',two:' 2 на листе',booklet:' брошюра'})[mode]+'.pdf',pdf.output('blob'))}
 catch(e){console.error(e);toast('Не получилось создать PDF')}
 finally{host.remove();btn.disabled=false;btn.textContent='Скачать PDF'}}

/* настоящий .docx: лист А5, зеркальные поля, красная строка 8 мм, номера страниц */
function doc(){const l=layout(),tw=mm=>Math.round(mm*56.69),ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
 p=(t,s)=>`<w:p>${s?`<w:pPr><w:pStyle w:val="${s}"/></w:pPr>`:''}<w:r><w:t xml:space="preserve">${X(t)}</w:t></w:r></w:p>`,
 style=(id,name,pp,rp)=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${id=='Normal'?'':'<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:pPr>${pp}</w:pPr><w:rPr>${rp}</w:rPr></w:style>`,
 body=p(B.title,'Title')+p(B.author,'Subtitle')+(B.preface.trim()?p('От автора','Heading1')+paras(B.preface).map(x=>p(x)).join(''):'')+B.chapters.map((c,i)=>p(c.name||'Глава '+(i+1),'Heading1')+paras(c.text).map(x=>p(x)).join('')).join('')+`<w:p><w:pPr><w:pageBreakBefore/><w:jc w:val="center"/></w:pPr><w:r><w:t>Содержание</w:t></w:r></w:p><w:p><w:fldSimple w:instr='TOC \\o "1-1" \\h'><w:r><w:t>Выдели эту строку и нажми F9</w:t></w:r></w:fldSimple></w:p>`,
 type='application/vnd.openxmlformats-officedocument.wordprocessingml.',ct=(n,t)=>`<Override PartName="/word/${n}.xml" ContentType="${type}${t}+xml"/>`,
 rel=(id,t,target)=>`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${target}"/>`,
 rels=x=>`${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
 const files=[['[Content_Types].xml',`${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ct('document','document.main')}${ct('styles','styles')}${ct('settings','settings')}${ct('footer1','footer')}</Types>`],
 ['_rels/.rels',rels(rel('r1','officeDocument','word/document.xml'))],
 ['word/_rels/document.xml.rels',rels(rel('r1','styles','styles.xml')+rel('r2','settings','settings.xml')+rel('r3','footer','footer1.xml'))],
 ['word/settings.xml',`${head}<w:settings ${ns}><w:mirrorMargins/><w:autoHyphenation/><w:updateFields w:val="true"/></w:settings>`],
 ['word/styles.xml',`${head}<w:styles ${ns}>${style('Normal','Normal','<w:spacing w:after="0" w:line="264" w:lineRule="auto"/><w:ind w:firstLine="454"/><w:jc w:val="both"/>','<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="${Math.round(l.pt*2)}"/><w:lang w:val="ru-RU"/>')}${style('Title','Title','<w:spacing w:before="2400" w:after="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>','<w:b/><w:sz w:val="48"/>')}${style('Subtitle','Subtitle','<w:ind w:firstLine="0"/><w:jc w:val="center"/>','<w:sz w:val="28"/>')}${style('Heading1','heading 1',(l.newPage?'<w:pageBreakBefore/>':'')+'<w:keepNext/><w:spacing w:before="280" w:after="260"/><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>','<w:b/><w:sz w:val="28"/>')}</w:styles>`],
 ['word/footer1.xml',`${head}<w:ftr ${ns}><w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr="PAGE"/></w:p></w:ftr>`],
 ['word/document.xml',`${head}<w:document ${ns}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="r3"/><w:pgSz w:w="${tw(l.w)}" w:h="${tw(l.h)}"/><w:pgMar w:top="${tw(l.top)}" w:right="${tw(l.outer)}" w:bottom="${tw(l.bottom)}" w:left="${tw(l.inner)}" w:header="454" w:footer="454" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`]];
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

/* предпросмотр книги разворотами */
async function readBook(ch){const b=B,P=await bookPages();if(B!==b)return;
 closeSheet();const o=document.createElement('div');o.className='ov reader';o.setAttribute('role','dialog');
 o.innerHTML=`<div class="rbar"><select aria-label="Перейти к главе"><option value="">К главе…</option>${B.chapters.map((c,i)=>`<option value="${i}">${esc(c.name)||'Глава '+(i+1)}</option>`).join('')}</select><span></span><button aria-label="Закрыть">✕</button></div><div class="rstage"><div class="rbook"></div></div><div class="rbar"><button aria-label="Назад">‹ Назад</button><button aria-label="Вперёд">Вперёд ›</button></div>`;
 document.body.append(o);
 const stage=o.querySelector('.rstage'),book=o.querySelector('.rbook'),[close,prev,next]=o.querySelectorAll('button'),sel=o.querySelector('select'),info=o.querySelector('span');
 /* на какой странице начинается каждый заголовок */
 const heads=P.flatMap((h,i)=>Array((h.match(/<h3/g)||[]).length).fill(i)),pageOf=i=>heads[i+(B.preface.trim()?1:0)]||0;
 let page=ch==null?0:pageOf(ch);
 const two=()=>innerWidth>760;
 const draw=()=>{if(!o.isConnected)return removeEventListener('resize',draw);
  const left=two()?page-(page%2?0:1):page,ids=two()?[left,left+1]:[page];
  book.innerHTML=ids.map(i=>i>=0&&i<P.length?pg(P[i]):'<div class="pg blank"></div>').join('');
  book.style.zoom=1;book.style.zoom=Math.min(stage.clientWidth/book.offsetWidth,stage.clientHeight/book.offsetHeight,1.4);
  info.textContent=ids.filter(i=>i>=0&&i<P.length).map(i=>i+1).join('–')+' из '+P.length;
  prev.disabled=ids[0]<=0;next.disabled=ids.at(-1)>=P.length-1};
 const turn=d=>{if((d<0?prev:next).disabled)return;page=two()?(page%2?page:page-1)+2*d:page+d;page=Math.max(0,Math.min(P.length-1,page));flip(d,draw)};
 const flip=(d,f)=>window.flipPages?flipPages(book,d,f):f();
 /* колесо мыши, тачпад и нажатие по краям страницы тоже листают */
 let spun=0;stage.onwheel=e=>{e.preventDefault();const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(Math.abs(d)<12||Date.now()-spun<450)return;spun=Date.now();turn(d>0?1:-1)};
 stage.onclick=e=>{const r=book.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;if(x>.7)turn(1);else if(x<.3)turn(-1)};
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);close.onclick=closeSheet;
 sel.onchange=()=>{if(sel.value!==''){const n=pageOf(+sel.value),d=Math.sign(n-page);page=n;d?flip(d,draw):draw()}};
 o.tabIndex=-1;o.focus();o.onkeydown=e=>{if(e.key=='ArrowLeft')turn(-1);if(e.key=='ArrowRight')turn(1);if(e.key=='Escape')closeSheet()};
 let x;stage.ontouchstart=e=>x=e.touches[0].clientX;stage.ontouchend=e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>50)turn(d<0?1:-1)};
 addEventListener('resize',draw);draw()}
