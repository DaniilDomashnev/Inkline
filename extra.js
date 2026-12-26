/* настройки страницы */
const SIZES={a5:{w:148,h:210,pt:11.5,inner:22,outer:16,top:17,bottom:20},a6:{w:105,h:148,pt:10,inner:14,outer:10,top:12,bottom:15}};
function layout(b=B){const s=b?.layout?.size=='a6'?'a6':'a5',d=SIZES[s],l=b?.layout||{},n=(k,min,max)=>Math.min(max,Math.max(min,+l[k]||d[k]));
 return{...d,size:s,pt:n('pt',8,16),inner:n('inner',8,30),outer:n('outer',8,30),top:n('top',8,30),newPage:!!l.newPage}}
const normBase=norm;norm=b=>Object.assign(normBase(b),{layout:{...b.layout}});
const layCss=document.head.appendChild(document.createElement('style'));
function applyLayout(){const l=layout(),th=l.h-l.top-l.bottom,tw=l.w-l.inner-l.outer;
 layCss.textContent=`.pg{width:${l.w}mm;height:${l.h-.4}mm}.pg,.body{font-size:${l.pt}pt;line-height:${(l.pt*1.33).toFixed(1)}pt}
 .body{left:${l.inner}mm;right:${l.outer}mm;top:${l.top}mm;height:${th}mm}.body.even{left:${l.outer}mm;right:${l.inner}mm}#measure .body{width:${tw}mm;height:${th}mm}
 .num{left:${l.inner}mm;right:${l.outer}mm;bottom:${l.size=='a6'?5:8}mm}.num.even{left:${l.outer}mm;right:${l.inner}mm}
 .sheet:has(.pg){width:${2*l.w}mm;height:${l.h-.4}mm}.sheet.a5:has(.pg){width:${l.w}mm}.toc p{display:flex;justify-content:space-between;gap:8px;text-indent:0;white-space:nowrap}`}
function setLay(k,v){B.layout[k]=v;if(k=='size')B.layout={size:v,newPage:B.layout.newPage};save();render()}
const exportBase=exportTab;exportTab=()=>{exportBase();const l=layout(),num=(k,t)=>`<label>${t}<input type="number" step="0.5" value="${l[k]}" onchange="setLay('${k}',+this.value)"></label>`;
 $('#tab').insertAdjacentHTML('afterbegin',`<div class="card" style="margin-bottom:16px"><b>Страница книги</b><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0 10px">
 <label>Размер<select onchange="setLay('size',this.value)"><option value="a5">А5</option><option value="a6" ${l.size=='a6'?'selected':''}>А6</option></select></label>${num('pt','Кегль, пт')}${num('inner','Поле у корешка, мм')}${num('outer','Внешнее поле, мм')}${num('top','Верхнее поле, мм')}</div>
 <label><input type="checkbox" ${l.newPage?'checked':''} onchange="setLay('newPage',this.checked)"> Каждая глава с новой страницы</label></div>`)};

/* оглавление в конце книги: номера основных страниц не сдвигаются */
function tocPages(body){const nums=body.flatMap((h,i)=>Array((h.match(/<h3/g)||[]).length).fill(i+1)),per=layout().size=='a6'?18:26,max=layout().size=='a6'?28:45,out=[];
 const rows=B.chapters.map((c,i)=>{const n=c.name||'Глава '+(i+1);return`<p><span>${esc(n.length>max?n.slice(0,max)+'…':n)}</span><span>${nums[i]||''}</span></p>`});
 for(let i=0;i<rows.length;i+=per)out.push(`<div class="body" lang="ru"><div class="toc"><h3>Содержание</h3>${rows.slice(i,i+per).join('')}</div></div>`);return out}

/* заметки [[так]]: видны в редакторе, в книгу не попадают */
function markNotes(){if(!window.Highlight||!CSS.highlights)return;const t=$('#txt'),h=new Highlight;
 if(t){const w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())for(const m of n.data.matchAll(/\[\[[^\]\n]*\]\]/g)){const r=new Range;r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);h.add(r)}}
 CSS.highlights.set('note',h)}
function addNote(){const t=$('#txt'),s=getSelection();if(!t.contains(s.anchorNode)){t.focus();s.selectAllChildren(t);s.collapseToEnd()}
 const text=s.toString().replace(/\s+/g,' ');s.collapseToEnd();document.execCommand('insertText',false,text?` [[проверить: ${text}]]`:'[[заметка: ]]')}
function allNotes(){const rows=B.chapters.flatMap((c,i)=>[...c.text.matchAll(/\[\[([^\]\n]*)\]\]/g)].map(m=>`<button style="display:block;width:100%;text-align:left;margin-top:6px" onclick="closeSheet();openCh(${i})"><span class="mut">${esc(c.name)}</span><br>${esc(m[1])}</button>`));
 openSheet('Заметки',rows.join('')||'<p>Заметок пока нет. Выдели фразу и нажми «Пометить».</p>')}
const writeBase=writeTab;writeTab=()=>{writeBase();$('#fbtn').insertAdjacentHTML('beforebegin','<button onmousedown="event.preventDefault()" onclick="addNote()">Пометить</button><button onclick="allNotes()">Заметки</button>');$('#txt').addEventListener('input',markNotes);markNotes()};

/* защита от потери: копия в файл */
let file,fileState='';
async function writeFile(){if(!file)return;try{if(await file.queryPermission({mode:'readwrite'})!='granted'){fileState='ask';return}const w=await file.createWritable();await w.write(JSON.stringify(S.books));await w.close();fileState='ok'}catch(e){if(fileState!='err')toast('Автокопия не записалась');fileState='err'}}
let fileTimer;const saveBase=save;save=function(){saveBase.apply(this,arguments);clearTimeout(fileTimer);fileTimer=setTimeout(writeFile,3000)};
async function chooseFile(){try{if(!file||fileState!='ask'){file=await showSaveFilePicker({suggestedName:'Inkline автокопия.json'});db?.transaction('kv','readwrite').objectStore('kv').put(file,'file')}else await file.requestPermission({mode:'readwrite'});await writeFile();render()}catch(e){}}
function backupBanner(){if(view!='home'||!S.books.length||$('#bk'))return;const can=!!window.showSaveFilePicker,old=Date.now()-(S.backup||0)>3*864e5;
 if(fileState=='ok'||(!old&&!can))return;
 $('main')?.insertAdjacentHTML('afterbegin',`<div class="card" id="bk" style="margin-bottom:14px"><b>${fileState=='ask'?'Автокопия ждёт разрешения':old?'Сделай копию книг':'Автокопия выключена'}</b><p class="mut">Книги хранятся только в этом браузере. Если очистить данные сайта, они пропадут.</p><div class="row">${can?`<button class="pri" onclick="chooseFile()">${fileState=='ask'?'Разрешить':'Включить автокопию в файл'}</button>`:''}<button onclick="backup();render()">Скачать копию</button></div></div>`)}
const renderBase=render;render=function(){renderBase();backupBanner()};

/* обложка: передняя, задняя и корешок */
const isImg=v=>/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(v)?v:'';
const normCover=norm;norm=b=>{const o=normCover(b);
 return Object.assign(o,{back:isImg(b.back),spineImg:isImg(b.spineImg),backText:b.backText!==false,backSign:b.backSign!==false,spineLabel:String(b.spineLabel??''),spineNoText:!!b.spineNoText,
  color:/^#[0-9a-f]{6}$/i.test(b.color)?b.color:'#141414',coverText:b.coverV?o.coverText:!o.cover,coverV:1})};
function setImg(key,el){const f=el.files[0];if(!f)return;const b=B,im=new Image,url=URL.createObjectURL(f);
 im.onload=()=>{const k=Math.min(1,2800/im.height),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  b[key]=c.toDataURL('image/jpeg',.93);if(key=='cover')b.coverText=false;URL.revokeObjectURL(url);save();if(B==b)render();if(key!='spineImg'&&im.height<1600)toast('Картинка маленькая, на печати будет размыто')};
 im.onerror=()=>toast('Не получилось открыть картинку');im.src=url}
half=front=>{const own=front?B.cover:B.back,src=own||(front?'':B.cover),img=src?`<img class="bg" src="${src}" style="${own?'':'filter:brightness(.25) blur(2px)'}">`:'',sh='text-shadow:0 0 6px #000',box=x=>`<div class="half" style="background:${B.color}">${img}${x}</div>`;
 if(front)return box(B.coverText||!B.cover?`<div style="top:14mm;font-size:14pt;letter-spacing:.15em;${sh}">${esc(B.author)}</div><div style="top:40mm;font-size:34pt;line-height:1.15;font-weight:bold;${sh}">${esc(B.title)}</div>`:'');
 return box((B.backText?`<div style="top:30mm;font-size:12pt;line-height:1.5;${sh}">${paras(B.about).map(p=>`<p>${esc(p)}</p>`).join('')}</div>`:'')+(B.backSign?`<div style="bottom:16mm;font-size:10pt;${sh}">${esc(B.author)} · ${esc(B.year)}</div>`:''))};
const spineBody=s=>(B.spineImg?`<img src="${B.spineImg}" style="position:absolute;left:10mm;top:0;width:${s}mm;height:100%;object-fit:cover">`:'')+(B.spineNoText?'':`<span style="font-size:${Math.min(s*.65,7)}mm;text-shadow:0 0 4px #000">${esc(B.spineLabel||B.title+' · '+B.author)}</span>`);
spine=s=>`<div class="spine" style="left:25mm;width:${s+20}mm;background:${B.color}">${spineBody(s)}</div>`+[35,35+s].map(p=>`<i class="tick" style="left:${p}mm;top:0"></i><i class="tick" style="left:${p}mm;bottom:0"></i>`).join('');

function drawCover(){const box=$('#cov');if(!box)return;const s=B.spine||8;
 box.innerHTML=`<div style="display:flex;width:max-content">${half(false)}<div style="position:relative;width:${s}mm;height:209.6mm;overflow:hidden"><div class="spine" style="left:-10mm;width:${s+20}mm;background:${B.color}">${spineBody(s)}</div></div>${half(true)}</div>`;
 const d=box.firstChild;d.style.zoom=Math.min(1,box.clientWidth/d.offsetWidth)}
const designBase=designTab;designTab=()=>{designBase();
 const file=(k,t)=>`<label>${t}</label><input type="file" accept="image/png,image/jpeg" onchange="setImg('${k}',this)">${B[k]?`<button style="margin-top:6px" onclick="B.${k}='';save();render()">Убрать картинку</button>`:''}`,
 check=(k,t,inv)=>`<label><input type="checkbox" ${B[k]!=!!inv?'checked':''} onchange="B.${k}=this.checked!=${!!inv};save();drawCover()"> ${t}</label>`;
 const card=$('#tab .cols').children[1];
 card.innerHTML=`<h2>Обложка</h2><div id="cov"></div><label>Цвет фона</label><input type="color" value="${B.color}" style="height:44px;padding:4px" oninput="B.color=this.value;later();drawCover()">
 <h2>Передняя сторона</h2>${file('cover','Своя картинка (для печати А5 лучше 1748×2480)')}${check('coverText','Писать название и автора поверх')}
 <h2>Задняя сторона</h2>${file('back','Своя картинка')}<label>Описание</label><textarea rows="7" oninput="B.about=this.value;later();drawCover()">${esc(B.about)}</textarea>${check('backText','Показывать описание')}${check('backSign','Показывать автора и год')}
 <h2>Корешок</h2>${file('spineImg','Своя картинка')}<label>Надпись (пусто — название и автор)</label><input value="${esc(B.spineLabel)}" oninput="B.spineLabel=this.value;later();drawCover()">${check('spineNoText','Писать надпись',true)}
 <label>Толщина, мм (0 — посчитать при печати)</label><input type="number" min="0" max="60" value="${B.spine}" onchange="B.spine=+this.value||0;save();drawCover()">`;
 drawCover()};

navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
load().then(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,50));if(db){file=await get(db,'file');if(file){await writeFile();render()}}});
