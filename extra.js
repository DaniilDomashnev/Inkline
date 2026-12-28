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
let spineBody=s=>(B.spineImg?`<img src="${B.spineImg}" style="position:absolute;left:10mm;top:0;width:${s}mm;height:100%;object-fit:cover">`:'')+(B.spineNoText?'':`<span style="font-size:${Math.min(s*.65,7)}mm;text-shadow:0 0 4px #000">${esc(B.spineLabel||B.title+' · '+B.author)}</span>`);
spine=s=>`<div class="spine" style="left:25mm;width:${s+20}mm;background:${B.color}">${spineBody(s)}</div>`+[35,35+s].map(p=>`<i class="tick" style="left:${p}mm;top:0"></i><i class="tick" style="left:${p}mm;bottom:0"></i>`).join('');

/* стекло и перетаскиваемый ползунок нижней панели */
document.head.appendChild(document.createElement('style')).textContent=`@media(max-width:860px){
.tabbar{touch-action:none;user-select:none;-webkit-user-select:none;background:linear-gradient(160deg,rgba(255,255,255,.45),rgba(255,255,255,.12))!important;-webkit-backdrop-filter:blur(12px) saturate(220%) brightness(1.08)!important;backdrop-filter:blur(12px) saturate(220%) brightness(1.08)!important;box-shadow:0 12px 36px rgba(0,0,0,.22),inset 0 1.5px 1px rgba(255,255,255,.95),inset 0 -1.5px 2px rgba(255,255,255,.5),inset 0 0 18px rgba(255,255,255,.25)!important}
[data-theme=dark] .tabbar{background:linear-gradient(160deg,rgba(90,90,98,.45),rgba(30,30,34,.3))!important;box-shadow:0 12px 36px rgba(0,0,0,.6),inset 0 1px 1px rgba(255,255,255,.35),inset 0 0 18px rgba(255,255,255,.06)!important}
.tabbar button{position:relative;z-index:1;background:none!important;transform:none!important}
.pill{position:absolute;top:6px;bottom:6px;left:0;border-radius:26px;background:rgba(120,120,128,.2);box-shadow:inset 0 1px 1px rgba(255,255,255,.7);transition:transform .35s cubic-bezier(.3,1.4,.5,1),width .2s;pointer-events:none}
.tabbar.drag .pill{transition:none;scale:1.08 1.18;background:rgba(255,255,255,.35)}}`;
function glassBar(){const bar=$('.tabbar');if(!bar||bar.querySelector('.pill'))return;const pill=document.createElement('i');pill.className='pill';bar.prepend(pill);
 const btns=[...bar.querySelectorAll('button')],put=(x,w)=>{pill.style.width=w+'px';pill.style.transform=`translateX(${x}px)`},rest=()=>{const b=bar.querySelector('button.on');pill.hidden=!b;if(b)put(b.offsetLeft,b.offsetWidth)};
 requestAnimationFrame(rest);let start=null,drag=false,target;
 bar.onpointerdown=e=>{start=e.clientX;drag=false};
 bar.onpointermove=e=>{if(start===null||(!drag&&Math.abs(e.clientX-start)<8))return;if(!drag){drag=true;bar.setPointerCapture(e.pointerId);bar.classList.add('drag');pill.hidden=false}
  const r=bar.getBoundingClientRect(),w=btns[0].offsetWidth,x=Math.max(6,Math.min(r.width-w-6,e.clientX-r.left-w/2));put(x,w);target=btns.reduce((a,b)=>Math.abs(b.offsetLeft-x)<Math.abs(a.offsetLeft-x)?b:a)};
 bar.onpointerup=bar.onpointercancel=e=>{start=null;if(!drag)return;bar.classList.remove('drag');if(e.type=='pointerup')target.click();rest()}}

/* подгонка картинок обложки */
const FX={z:[1,1,3,.05,'Увеличение'],x:[50,0,100,1,'Сдвиг по горизонтали'],y:[50,0,100,1,'Сдвиг по вертикали'],dim:[0,0,.9,.05,'Затемнение'],op:[1,.1,1,.05,'Непрозрачность'],blur:[0,0,8,.5,'Размытие']};
const fx=side=>{const s=B.fx?.[side]||{},o={fit:s.fit=='contain'||s.fit=='fill'?s.fit:'cover'};for(const[k,[d,min,max]]of Object.entries(FX))o[k]=Math.max(min,Math.min(max,isFinite(s[k])?+s[k]:d));return o};
const normFx=norm;norm=b=>Object.assign(normFx(b),{fx:JSON.parse(JSON.stringify(b.fx||{})),titleSize:+b.titleSize||34,titleY:+b.titleY||40,textColor:/^#[0-9a-f]{6}$/i.test(b.textColor)?b.textColor:'#eeeeee'});
const pic=(src,side,pos='left:0;top:0;width:100%;height:100%')=>{const f=fx(side);return`<span style="position:absolute;overflow:hidden;${pos}"><img src="${src}" style="width:100%;height:100%;object-fit:${f.fit};object-position:${f.x}% ${f.y}%;transform:scale(${f.z});transform-origin:${f.x}% ${f.y}%;opacity:${f.op};filter:blur(${f.blur}mm)"><i style="position:absolute;inset:0;background:rgba(0,0,0,${f.dim})"></i></span>`};
function setFx(side,k,v){B.fx={...B.fx,[side]:{...fx(side),[k]:v}};later();drawCover()}
half=front=>{const own=front?B.cover:B.back,src=own||(front?'':B.cover),sh='text-shadow:0 0 6px rgba(0,0,0,.8)',
 img=!src?'':own?pic(src,front?'cover':'back'):`<img class="bg" src="${src}" style="filter:brightness(.25) blur(2px)">`,box=t=>`<div class="half" style="background:${B.color};color:${B.textColor}">${img}${t}</div>`;
 if(front)return box(B.coverText||!B.cover?`<div style="top:14mm;font-size:14pt;letter-spacing:.15em;${sh}">${esc(B.author)}</div><div style="top:${B.titleY}mm;font-size:${B.titleSize}pt;line-height:1.15;font-weight:bold;${sh}">${esc(B.title)}</div>`:'');
 return box((B.backText?`<div style="top:30mm;font-size:12pt;line-height:1.5;${sh}">${paras(B.about).map(p=>`<p>${esc(p)}</p>`).join('')}</div>`:'')+(B.backSign?`<div style="bottom:16mm;font-size:10pt;${sh}">${esc(B.author)} · ${esc(B.year)}</div>`:''))};
const spineFx=spineBody;spineBody=s=>(B.spineImg?pic(B.spineImg,'spine',`left:10mm;top:0;width:${s}mm;height:100%`):'')+(B.spineNoText?'':`<span style="font-size:${Math.min(s*.65,7)}mm;color:${B.textColor};text-shadow:0 0 4px #000">${esc(B.spineLabel||B.title+' · '+B.author)}</span>`);
/* JPG передней стороны с теми же настройками */
coverCanvas=async()=>{const c=document.createElement('canvas');c.width=1600;c.height=2560;const x=c.getContext('2d'),f=fx('cover'),px=1600/148.5;x.fillStyle=B.color;x.fillRect(0,0,1600,2560);
 if(B.cover){const i=new Image;i.src=B.cover;await i.decode();const k=Math[f.fit=='contain'?'min':'max'](1600/i.width,2560/i.height)*f.z;x.globalAlpha=f.op;x.filter=`blur(${f.blur*px}px)`;x.drawImage(i,(1600-i.width*k)*f.x/100,(2560-i.height*k)*f.y/100,i.width*k,i.height*k);x.globalAlpha=1;x.filter='none';x.fillStyle=`rgba(0,0,0,${f.dim})`;x.fillRect(0,0,1600,2560)}
 if(B.coverText||!B.cover){x.textAlign='center';x.fillStyle=B.textColor;x.shadowColor='#000';x.shadowBlur=20;x.font='70px Georgia,serif';x.fillText(B.author,800,220,1400);const size=B.titleSize*4.7;x.font=`bold ${size}px Georgia,serif`;let line='',y=B.titleY*px+size;
  for(const w of B.title.split(' ')){if(line&&x.measureText(line+' '+w).width>1400){x.fillText(line,800,y,1450);y+=size*1.18;line=w}else line=line?line+' '+w:w}x.fillText(line,800,y,1450)}return c};
/* оформление: обложка всегда на виду, настройки по вкладкам */
let part='cover',side='front',autoSpine=8;
document.head.appendChild(document.createElement('style')).textContent=`.dz{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:16px;align-items:start}
.dz-view{position:sticky;top:16px;height:calc(100vh - 160px);min-height:360px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--card);border-radius:22px;padding:16px}
.dz .seg2{display:flex;gap:4px;background:var(--fill);border-radius:14px;padding:4px;margin-bottom:8px}.seg2 button{flex:1;border:0;background:none;padding:8px 4px;font-size:13px}.seg2 button.on{background:var(--ink);color:var(--paper)}
.dz input[type=color]{width:64px;height:40px;padding:4px;cursor:pointer}.dz input[type=range]{padding:0;accent-color:var(--ink)}.dz .pick-img{display:flex;gap:8px;margin-top:12px}.pick-img label{flex:1;margin:0;text-align:center;color:var(--text)}
@media(max-width:860px){.dz{display:block}.dz-view{top:0;z-index:6;height:36vh;min-height:0;margin-bottom:10px}}`;
function drawCover(){const box=$('#cov');if(!box)return;const s=B.spine||autoSpine,
 sp=`<div style="position:relative;width:${s}mm;height:209.6mm;overflow:hidden;flex:none"><div class="spine" style="left:-10mm;width:${s+20}mm;background:${B.color}">${spineBody(s)}</div></div>`;
 box.innerHTML=`<div style="display:flex;width:max-content;box-shadow:0 8px 30px rgba(0,0,0,.35)">${side=='front'?half(true):side=='back'?half(false):side=='spine'?sp:half(false)+sp+half(true)}</div>`;
 const d=box.firstChild;d.style.zoom=Math.min(1.3,(box.clientWidth-32)/d.offsetWidth,(box.clientHeight-32)/d.offsetHeight)}
const range=(v,min,max,step,t,fn)=>`<label>${t}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" oninput="${fn}">`;
const check=(k,t,inv)=>`<label><input type="checkbox" ${B[k]!=!!inv?'checked':''} onchange="B.${k}=this.checked!=${!!inv};save();drawCover()"> ${t}</label>`;
const imgTools=(key,fxName)=>{const f=fx(fxName);return`<div class="pick-img"><label class="btn">${B[key]?'Заменить картинку':'Выбрать картинку'}<input type="file" hidden accept="image/png,image/jpeg" onchange="setImg('${key}',this)"></label>${B[key]?`<button onclick="B.${key}='';save();render()">Убрать</button>`:''}</div>`+
 (B[key]?(fxName=='spine'?`<label>Как вставить картинку</label><select onchange="setFx('spine','fit',this.value)">${opts([['cover','Заполнить (края обрежутся)'],['contain','Целиком (будут поля)'],['fill','Растянуть ровно по корешку']],f.fit)}</select><button style="margin-top:10px" onclick="rotateSpine()">Повернуть на 90°</button>`:`<label><input type="checkbox" ${f.fit=='contain'?'checked':''} onchange="setFx('${fxName}','fit',this.checked?'contain':'cover')"> Вписать целиком</label>`)+Object.entries(FX).map(([k,[,min,max,step,n]])=>range(f[k],min,max,step,n,`setFx('${fxName}','${k}',+this.value)`)).join('')+`<button style="margin-top:10px" onclick="delete B.fx['${fxName}'];save();render()">Сбросить подгонку</button>`:'')};
const tabs=(list,now,fn)=>`<div class="seg2">${list.map(([k,t])=>`<button class="${k==now?'on':''}" onclick="${fn}('${k}')">${t}</button>`).join('')}</div>`;
function setPart(v){part=v;render()}
function setSide(v){side=v;render()}
designTab=()=>{const top=tabs([['cover','Обложка'],['text','Титульный лист']],part,'setPart');
 if(part=='text'){$('#tab').innerHTML=`<div class="dz" style="display:block;max-width:620px;margin:0 auto">${top}<div class="card">${field('title','Название')}${field('author','Автор')}${field('note','Пометка','Например: тестовый экземпляр')}${field('year','Год')}<label>Сколько слов планируешь в книге</label><input type="number" min="100" step="500" value="${B.goal}" onchange="B.goal=Math.max(1,+this.value||20000);save()">${area('preface','От автора','О чём ты думал, когда писал эту книгу')}</div></div>`;return}
 const panels={front:()=>imgTools('cover','cover')+check('coverText','Писать название и автора поверх')+(B.coverText||!B.cover?range(B.titleSize,18,56,1,'Размер названия','B.titleSize=+this.value;later();drawCover()')+range(B.titleY,25,170,1,'Высота названия','B.titleY=+this.value;later();drawCover()'):''),
  back:()=>imgTools('back','back')+`<label>Описание</label><textarea rows="8" oninput="B.about=this.value;later();drawCover()">${esc(B.about)}</textarea>`+check('backText','Показывать описание')+check('backSign','Показывать автора и год'),
  spine:()=>imgTools('spineImg','spine')+spineTools()+`<label>Надпись (пусто — название и автор)</label><input value="${esc(B.spineLabel)}" oninput="B.spineLabel=this.value;later();drawCover()">`+check('spineNoText','Писать надпись',true)+`<label>Толщина, мм (0 — посчитать при печати)</label><input type="number" min="0" max="60" value="${B.spine}" onchange="B.spine=+this.value||0;save();drawCover()">`,
  all:()=>['color:Цвет фона','textColor:Цвет текста'].map(x=>{const[k,t]=x.split(':');return`<label>${t}</label><input type="color" value="${B[k]}" oninput="B.${k}=this.value;later();drawCover()">`}).join('')};
 $('#tab').innerHTML=`<div class="dz"><div class="dz-view" id="cov"></div><div>${top}<div class="card">${tabs([['front','Перед'],['back','Зад'],['spine','Корешок'],['all','Всё']],side,'setSide')}${panels[side]()}</div></div></div>`;
 drawCover()};
addEventListener('resize',drawCover);

/* синхронизация через секретный gist на GitHub */
const SYNC_FILE='inkline-sync.json';let cfg,syncing=false,syncNote='';
const kv=()=>db.transaction('kv','readwrite').objectStore('kv');
const pack=b=>({...norm(b),history:undefined,chapters:norm(b).chapters.map(c=>({...c,history:[]})),opened:0});
const hash=b=>{let h=5381;for(const ch of JSON.stringify(pack(b)))h=(h*33^ch.charCodeAt(0))>>>0;return h};
async function gh(path,method='GET',body){const r=await fetch('https://api.github.com'+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)});if(!r.ok)throw Error(r.status==401?'токен не подходит':'GitHub ответил '+r.status);return r.json()}
/* местная история глав не теряется, а заменённый текст уходит в неё */
function takeRemote(local,remote){const n=norm(remote);n.opened=local?.opened||0;local?.chapters.forEach((c,i)=>{const d=n.chapters[i];if(!d)return;d.history=c.history;if(c.text!==d.text)d.history=[{t:Date.now(),text:c.text},...c.history].slice(0,10)});return n}
function merge(remote){const R=new Map(remote.map(b=>[b.id,norm(b)])),L=new Map(S.books.map(b=>[b.id,b])),out=[],base=cfg.base||{};let changed=false;
 for(const id of new Set([...L.keys(),...R.keys()])){const l=L.get(id),r=R.get(id),a=base[id],hl=l&&hash(l),hr=r&&hash(r);
  if(l&&r){if(hl==hr||hr==a)out.push(l);else if(hl==a){out.push(takeRemote(l,r));changed=true}else{const c=takeRemote(null,r);c.id=uid();c.title+=' (с другого устройства)';out.push(l,c);changed=true}}
  else if(l){if(hl!==a)out.push(l);else changed=true}
  else if(hr!==a){out.push(takeRemote(null,r));changed=true}}
 S.books=out;return changed}
async function sync(manual){if(!cfg?.token||syncing)return;syncing=true;
 try{if(!cfg.gist){let found;for(let p=1;p<6&&!found;p++){const l=await gh('/gists?per_page=100&page='+p);found=l.find(g=>g.files[SYNC_FILE]);if(l.length<100)break}
    cfg.gist=(found||await gh('/gists','POST',{description:'Inkline: мои книги',public:false,files:{[SYNC_FILE]:{content:'[]'}}})).id;cfg.base={}}
  const f=(await gh('/gists/'+cfg.gist)).files[SYNC_FILE],text=f.truncated?await(await fetch(f.raw_url,{cache:'no-store'})).text():f.content,remote=JSON.parse(text);
  const changed=merge(remote),send=JSON.stringify(S.books.map(pack)),base=Object.fromEntries(S.books.map(b=>[b.id,hash(b)]));
  if(send!==text)await gh('/gists/'+cfg.gist,'PATCH',{files:{[SYNC_FILE]:{content:send}}});
  cfg.base=base;kv().put(cfg,'sync');saveLocal();syncNote='Синхронизировано в '+new Date().toLocaleTimeString('ru');
  if(changed){if(B){B=S.books.find(b=>b.id==B.id);if(!B)return go('home');ci=Math.min(ci,B.chapters.length-1)}render()}else if(manual)render()}
 catch(e){syncNote='Не получилось: '+e.message;if(manual)render()}finally{syncing=false}}
const saveLocal=save;let syncTimer;save=function(){saveLocal.apply(this,arguments);clearTimeout(syncTimer);syncTimer=setTimeout(sync,15000)};
document.addEventListener('visibilitychange',()=>sync());
function connect(){const token=$('#tok').value.trim();if(!token)return toast('Сначала вставь токен');cfg={token,base:{}};kv().put(cfg,'sync');syncNote='Подключаюсь…';closeSheet();render();sync(true)}
function disconnect(){cfg=null;kv().delete('sync');syncNote='';closeSheet();render()}
document.head.appendChild(document.createElement('style')).textContent=`a{color:var(--text)}.step{display:flex;gap:12px;margin:0 0 18px}.step>b{flex:none;width:28px;height:28px;border-radius:50%;background:var(--ink);color:var(--paper);display:grid;place-items:center;font-size:13px}.step>div{flex:1;min-width:0}.step p{margin:3px 0 8px}.wide-btn{width:100%;text-align:center}`;
const syncStep=(n,title,body)=>`<div class="step"><b>${n}</b><div><p>${title}</p>${body}</div></div>`;
function syncSheet(){openSheet('ПК и телефон',cfg?`<p class="mut">${esc(syncNote||'Подключено')}</p><button class="pri wide-btn" onclick="closeSheet();sync(true)">Синхронизировать сейчас</button><button class="wide-btn" style="margin-top:8px" onclick="disconnect()">Отключить это устройство</button>`:
 `<p class="mut" style="margin-bottom:18px">Начни на компьютере, продолжи на телефоне. Настроить нужно один раз на каждом устройстве.</p>`+
 syncStep(1,'Получи ключ на GitHub. Внизу той страницы нажми Generate token и скопируй его.','<a class="btn" href="https://github.com/settings/tokens/new?scopes=gist&description=Inkline" target="_blank" rel="noopener">Открыть GitHub ›</a>')+
 syncStep(2,'Вставь ключ сюда. Никому его не показывай.','<input id="tok" type="password" placeholder="ghp_…" autocomplete="off">')+
 `<button class="pri wide-btn" onclick="connect()">Подключить</button>`)}
function syncCard(){if(view!='home'||$('#sync'))return;$('main')?.insertAdjacentHTML('beforeend',`<div class="group" id="sync" style="margin-top:16px">${rowBtn('share','ПК и телефон',esc(cfg?syncNote||'Подключено':'Не подключено'),'syncSheet()')}</div>`)}
const renderSync=render;render=function(){renderSync();syncCard();glassBar()};

navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
load().then(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,50));if(db){cfg=await get(db,'sync');render();await sync();file=await get(db,'file');if(file){await writeFile();render()}}});

/* настройки надписи на корешке */
const SP_FONTS=['Georgia','Times New Roman','Arial','Playfair Display','Lora','Montserrat','Oswald','Caveat'];
document.head.appendChild(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Lora:ital,wght@0,400;0,700;1,400;1,700&family=Montserrat:ital,wght@0,400;0,700;1,400;1,700&family=Oswald:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&display=swap'}));
const spCfg=(b=B)=>{const s=b.sp||{},n=(k,d,min,max)=>Math.min(max,Math.max(min,isFinite(s[k])?+s[k]:d));
 return{font:SP_FONTS.includes(s.font)?s.font:'Georgia',size:n('size',0,0,20),pos:n('pos',50,5,95),gap:n('gap',0,0,3),bold:!!s.bold,italic:!!s.italic,up:!!s.up,color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:b.textColor}};
const normSp=norm;norm=b=>{const o=normSp(b);if(b.sp)o.sp={...b.sp};return o};
function setSp(k,v){B.sp={...B.sp,[k]:v};later();drawCover()}
const opts=(list,now)=>list.map(([v,t])=>`<option value="${v}" ${v==now?'selected':''}>${t}</option>`).join('');
spineBody=s=>{const c=spCfg(),size=c.size||Math.min(s*.65,7);
 return(B.spineImg?pic(B.spineImg,'spine',`left:10mm;top:0;width:${s}mm;height:100%;transform:none`):'')+(B.spineNoText?'':`<span style="font-family:'${c.font}',serif;font-size:${size}mm;line-height:1;font-weight:${c.bold?700:400};font-style:${c.italic?'italic':'normal'};letter-spacing:${c.gap}mm;color:${c.color};top:${c.pos}%;transform:translate(-50%,-50%) rotate(${c.up?-90:90}deg);text-shadow:0 0 4px #000">${esc(B.spineLabel||B.title+' · '+B.author)}</span>`)};
function spineTools(){const c=spCfg(),slide=(k,t,min,max,step)=>range(c[k],min,max,step,t,`setSp('${k}',+this.value)`),tick=(k,t)=>`<label><input type="checkbox" ${c[k]?'checked':''} onchange="setSp('${k}',this.checked)"> ${t}</label>`;
 return`<label>Шрифт</label><select onchange="setSp('font',this.value)">${opts(SP_FONTS.map(f=>[f,f]),c.font)}</select>`+slide('size','Размер букв (крайнее левое — авто)',0,20,.5)+slide('pos','Положение: выше — ниже',5,95,1)+slide('gap','Расстояние между буквами',0,3,.1)+
 tick('bold','Жирный')+tick('italic','Курсив')+tick('up','Читать снизу вверх')+`<label>Цвет надписи</label><input type="color" value="${c.color}" oninput="setSp('color',this.value)">`}
async function rotateSpine(){const b=B,i=new Image;i.src=b.spineImg;await i.decode();const c=document.createElement('canvas');c.width=i.height;c.height=i.width;const x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(i,0,0);b.spineImg=c.toDataURL('image/jpeg',.95);save();if(B==b)render()}
/* превью с той же толщиной, что и при печати */
const designSp=designTab;designTab=()=>{designSp();const b=B;if(part=='cover'&&!b.spine)bookPages().then(P=>{if(B!==b)return;autoSpine=Math.max(3,Math.round(P.length/2*.1));drawCover()})};
