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

navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
load().then(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,50));if(db){file=await get(db,'file');if(file){await writeFile();render()}}});
