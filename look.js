/* Оформление: дизайн, цвета, стекло, объём и фон. Настройки свои на каждом устройстве.
   Вёрстку книги и печать не трогает: все стили только для экрана и интерфейса. */
(()=>{
const root=document.documentElement;
const COLORS={light:['Светлая','#ffffff','#0b0b0c'],dark:['Тёмная','#161618','#f4f4f5'],red:['Красная','#4a0f18','#ff3b4e'],ocean:['Синяя','#0d2547','#4da3ff'],forest:['Изумруд','#0c3328','#35d39a'],violet:['Аметист','#2a1650','#a97bff'],paper:['Бумага','#efe6d3','#7a4a24']};
const DARK=['dark','red','ocean','forest','violet'];
const DEFAULTS={glass:'bar',vol:0,round:100,t:55,blur:26,shine:55,dim:15,wall:'none',anim:matchMedia('(prefers-reduced-motion:reduce)').matches?'off':'full',flip:'page',speed:'mid'};
const PRESETS={classic:['Классика','Как было: ровно и чисто',{glass:'bar',vol:0,round:100,wall:'none'}],
 glass:['Стекло','Прозрачно и с фоном',{glass:'on',vol:25,round:115,wall:'glow'}],
 volume:['Объём','Выпуклые кнопки, без стекла',{glass:'off',vol:80,round:110,wall:'none'}],
 both:['Стекло и объём','Всё сразу',{glass:'on',vol:65,round:120,wall:'glow'}]};
const GLASS={on:'Везде',bar:'Только панель',off:'Выключено'};
const ANIM={full:'Все',calm:'Спокойные',off:'Выключены'},FLIP={page:'Страница',slide:'Сдвиг',fade:'Растворение',none:'Без'},SPEED={fast:'Быстро',mid:'Обычно',slow:'Плавно'};
const WALLS={none:'Без фона',glow:'Свечение',rocks:'Камни',photo:'Своё фото'};
let L={},photo='';
try{L=JSON.parse(localStorage.getItem('inkline-look'))||{}}catch{}
const val=k=>L[k]??DEFAULTS[k];
const keep=()=>{try{localStorage.setItem('inkline-look',JSON.stringify(L))}catch{}};
const color=()=>COLORS[L.color]?L.color:(S.theme=='dark'?'dark':'light');

function apply(){const c=color(),s=root.style,glass=GLASS[val('glass')]?val('glass'):'bar';
 root.dataset.theme=c;root.dataset.look='';root.dataset.glass=glass;root.dataset.vol=val('vol')>0?'on':'off';root.dataset.round=val('round')!=100?'on':'off';
 let w=WALLS[val('wall')]?val('wall'):'none';if(w=='photo'&&!photo)w='none';root.dataset.wall=w;
 root.dataset.anim=val('anim');root.dataset.flip=val('flip');s.setProperty('--sp',{fast:.6,mid:1,slow:1.7}[val('speed')]||1);
 s.setProperty('--v',val('vol')/100);s.setProperty('--r',val('round')/100);s.setProperty('--t',val('t'));s.setProperty('--blur',val('blur')+'px');s.setProperty('--shine',val('shine')/100);s.setProperty('--dim',val('dim')/100);
 if(w=='photo')s.setProperty('--wall',`url("${photo}")`);else s.removeProperty('--wall')}

const ICON='M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1.3-1-1.5-1-2.7 0-.9.7-1.5 1.700-1.500H17c2.3 0 4-1.600 4-4.200C21 6.4 17 3 12 3zM7.5 11.5h.01M10.500 7.500h.01M14.500 7.500h.01';
ICONS.palette=ICON;

/* окно настроек */
const seg=(k,list)=>`<div class="lk-seg">${Object.entries(list).map(([v,n])=>`<button class="${val(k)==v?'on':''}" data-set="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
const slide=(k,name,min,max)=>`<label>${name}</label><input type="range" data-slide="${k}" min="${min}" max="${max}" value="${val(k)}" style="--p:${(val(k)-min)/(max-min)*100}%" aria-label="${name}">`;
function panelHtml(){const now=Object.keys(PRESETS).find(p=>Object.entries(PRESETS[p][2]).every(([k,v])=>val(k)==v)),glass=val('glass');
 return`<div class="cap">Дизайн</div><div class="lk-grid">${Object.entries(PRESETS).map(([k,[n,d]])=>`<button class="lk-card ${now==k?'on':''}" data-preset="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
<div class="cap">Цвет</div><div class="lk-grid">${Object.entries(COLORS).map(([k,[n,a,b]])=>`<button class="lk-color ${color()==k?'on':''}" data-color="${k}"><i style="background:linear-gradient(135deg,${a} 55%,${b} 56%)"></i>${n}</button>`).join('')}</div>
<div class="cap">Стекло</div>${seg('glass',GLASS)}
${glass=='off'?'':slide('t','Прозрачность',0,100)+slide('blur','Размытие',0,60)+slide('shine','Блики на гранях',0,100)}
<div class="cap">Форма</div>${slide('vol','Объём',0,100)}${slide('round','Скругление',20,160)}
<div class="cap">Фон</div>${seg('wall',WALLS)}${val('wall')=='none'?'':slide('dim','Затемнить фон',0,80)}
${val('wall')=='photo'?'<button data-photo style="margin-top:10px">Выбрать другое фото</button>':''}<input type="file" accept="image/*" id="lk-photo" hidden>
<div class="cap">Анимации</div>${seg('anim',ANIM)}
${val('anim')=='off'?'':`<label>Листание в режиме чтения</label>${seg('flip',FLIP)}<label>Скорость</label>${seg('speed',SPEED)}`}
<div class="row"><button data-reset>Вернуть как было</button></div>`}
function openLook(){const old=$('.ov.lookov .sh'),y=old?old.scrollTop:0;openSheet('Оформление',panelHtml());const o=$('.ov');o.classList.add('lookov');o.querySelector('.sh').scrollTop=y}
function change(){keep();apply();window.dispatchEvent(new Event('resize'));glassRest()}
/* подсветка нижней панели зависит от ширины кнопок */
function glassRest(){const b=$('.tabbar button.on'),p=$('.tabbar .pill');if(b&&p){p.style.width=b.offsetWidth+'px';p.style.transform=`translateX(${b.offsetLeft}px)`}}

async function setPhoto(file){try{const img=await createImageBitmap(file),k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.82);
 db?.transaction('kv','readwrite').objectStore('kv').put(photo,'wall');L.wall='photo';change();openLook()}catch{toast('Не получилось открыть это фото')}}

addEventListener('click',e=>{const t=e.target.closest('.lookov button');if(!t)return;const d=t.dataset;
 if(d.preset)Object.assign(L,PRESETS[d.preset][2]);
 else if(d.color){L.color=d.color;S.theme=DARK.includes(d.color)?'dark':'light';save();apply();render()}
 else if(d.set){if(d.set=='wall'&&d.v=='photo'&&!photo)return $('#lk-photo').click();L[d.set]=d.v}
 else if('photo'in d)return $('#lk-photo').click();
 else if('reset'in d)L={color:L.color};
 else return;
 const run=()=>{change();openLook()};
 (d.preset||d.color)&&val('anim')!='off'&&document.startViewTransition?document.startViewTransition(run):run()},true);
addEventListener('input',e=>{const t=e.target,k=t.dataset?.slide;if(!k)return;L[k]=+t.value;t.style.setProperty('--p',(t.value-t.min)/(t.max-t.min)*100+'%');change()});
addEventListener('change',e=>{if(e.target.id=='lk-photo'&&e.target.files[0])setPhoto(e.target.files[0])});

/* встраиваемся: кнопка темы открывает окно, в «Копии и цель» появляется карточка */
window.theme=openLook;
function decorate(){apply();
 document.querySelectorAll('[onclick="theme()"]').forEach(b=>{b.innerHTML=ic('palette')+(b.closest('aside')?'<span>Оформление</span>':'');b.setAttribute('aria-label','Оформление')});
 if(view=='data'&&!$('#lk-card'))$('#main')?.insertAdjacentHTML('beforeend',`<div class="card" id="lk-card" style="margin-top:16px"><h2>Оформление</h2><p class="mut">Дизайн, цвет, стекло, объём, фон и анимации.</p><div class="row"><button class="pri" onclick="theme()">Настроить</button></div></div>`)}
const renderLook=render;render=function(){renderLook.apply(this,arguments);decorate()};
const introLook=intro;intro=function(){introLook.apply(this,arguments);apply()};
apply();
(async()=>{for(let i=0;i<60&&!db;i++)await new Promise(r=>setTimeout(r,50));if(db){photo=await get(db,'wall')||'';apply()}})();

const css=`@media screen{
:root[data-look]{--v:0;--r:1;--t:55;--blur:26px;--shine:.55;--dim:.15;--accent:var(--ink);--rim:255 255 255;--tint:#fff;--g1:#a6a6b2;--g2:#cfcfd8}
:root[data-theme=dark]{--tint:#1b1b20;--g1:#5a5a66;--g2:#2e2e38;--accent:#fff}
:root[data-theme=red]{--bg:#070405;--card:#1b1214;--fill:#2a1c1f;--line:#43282e;--text:#f6f1f2;--mut:#a9979a;--ink:#e8303f;--paper:#fff;--shadow:none;--tint:#26101a;--g1:#c01f33;--g2:#5c0d1a;--accent:#ff4354}
:root[data-theme=ocean]{--bg:#03060d;--card:#101825;--fill:#1a2536;--line:#2a3a54;--text:#f1f4f8;--mut:#93a2b8;--ink:#2f86f0;--paper:#fff;--shadow:none;--tint:#0c1b33;--g1:#1f7ae0;--g2:#123a78;--accent:#5aabff}
:root[data-theme=forest]{--bg:#030806;--card:#0f1a16;--fill:#1a2822;--line:#2a4036;--text:#f0f6f3;--mut:#92a89f;--ink:#27b983;--paper:#03140e;--shadow:none;--tint:#0a211a;--g1:#16a070;--g2:#0b4a37;--accent:#3fe0a8}
:root[data-theme=violet]{--bg:#06040c;--card:#171224;--fill:#241c36;--line:#392c55;--text:#f4f1f9;--mut:#a398b8;--ink:#8b5cf6;--paper:#fff;--shadow:none;--tint:#1c1233;--g1:#7b45e6;--g2:#40207a;--accent:#b794ff}
:root[data-theme=paper]{--bg:#e8dec8;--card:#fbf6ea;--fill:#f0e7d4;--line:#d8cbb0;--text:#33261a;--mut:#85725c;--ink:#6e4222;--paper:#fff8ea;--tint:#fff8e8;--g1:#d9a86a;--g2:#b98a55;--accent:#8a4f25}
:is([data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]){color-scheme:dark}
:is([data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]) .hero{background:radial-gradient(100% 150% at 88% 0,var(--g1),var(--g2) 48%,var(--card))}
:is([data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]) .ring span{background:var(--card)}
:is([data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]) .tabbar button.on .ic{color:var(--accent)}
[data-theme=paper] .hero{background:#3b2414}[data-theme=paper] .ring span{background:#3b2414}

/* фон */
:root[data-look]:not([data-wall=none]){background:var(--bg)}
:root[data-look]:not([data-wall=none]) body{background:none}
:root[data-look]:not([data-wall=none]) body::before{content:"";position:fixed;inset:-40px;z-index:-2;background:var(--wall);background-size:cover;background-position:center}
:root[data-look]:not([data-wall=none]) body::after{content:"";position:fixed;inset:0;z-index:-1;background:var(--bg);opacity:var(--dim)}
:root[data-look]:is([data-theme=light],[data-theme=paper]):not([data-wall=none]) body::after{opacity:calc(.62 + var(--dim)*.45)}
:root[data-glass=on]:is([data-theme=light],[data-theme=paper]){--a:calc(96 - var(--t)*.55)}
[data-wall=glow]{--wall:radial-gradient(38% 32% at 18% 12%,var(--g1),transparent 70%),radial-gradient(34% 38% at 90% 30%,var(--g2),transparent 70%),radial-gradient(45% 35% at 28% 80%,var(--g2),transparent 70%),radial-gradient(30% 28% at 80% 92%,var(--g1),transparent 70%),var(--bg)}
[data-wall=rocks]{--wall:url("vendor/rock.jpg")}

/* скругление */
[data-round=on] :is(button,.btn,input,textarea,select,.lk-seg){border-radius:calc(14px*var(--r))}
[data-round=on] :is(.card,.seg,.dz-view){border-radius:calc(22px*var(--r))}[data-round=on] :is(.hero,.sh){border-radius:calc(28px*var(--r))}
[data-round=on] :is(.item,.group,.thumb,.opts button){border-radius:calc(18px*var(--r))}[data-round=on] #txt{border-radius:calc(20px*var(--r))}
[data-round=on] :is(.icon,.play){border-radius:calc(50%*min(var(--r),1))}
@media(max-width:860px){[data-round=on] .sh{border-bottom-left-radius:0;border-bottom-right-radius:0}}

/* ---- стекло везде ---- */
[data-glass=on]{--a:calc(96 - var(--t)*.8);--gl:color-mix(in srgb,var(--tint) calc(var(--a)*1%),transparent);--gl2:color-mix(in srgb,var(--tint) calc(var(--a)*.6%),transparent);
 --sheen:linear-gradient(160deg,rgb(var(--rim)/calc(var(--shine)*.16)),rgb(var(--rim)/0) 42%,rgb(var(--rim)/0) 70%,rgb(var(--rim)/calc(var(--shine)*.08)));
 --edge:inset 0 1px 0 rgb(var(--rim)/calc(var(--shine)*.55)),inset 0 0 0 1px rgb(var(--rim)/calc(var(--shine)*.18)),inset 0 -12px 24px -18px rgb(var(--rim)/calc(var(--shine)*.5)),0 18px 44px -16px #0006}
[data-glass=on]:is([data-theme=dark],[data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]){
 --sheen:linear-gradient(160deg,rgb(var(--rim)/calc(var(--shine)*.1)),rgb(var(--rim)/0) 40%,rgb(var(--rim)/0) 72%,rgb(var(--rim)/calc(var(--shine)*.05)));
 --edge:inset 0 1px 0 rgb(var(--rim)/calc(var(--shine)*.32)),inset 0 0 0 1px rgb(var(--rim)/calc(var(--shine)*.13)),inset 0 -14px 28px -20px rgb(var(--rim)/calc(var(--shine)*.3)),0 18px 44px -16px #0008}
[data-glass=on] :is(aside,.card,.seg,.item,.sh,.dz-view,.more>div,.toast,[id=txt],.hero){background:var(--sheen),var(--gl);box-shadow:var(--edge);border-color:transparent;
 -webkit-backdrop-filter:blur(var(--blur)) saturate(1.8);backdrop-filter:blur(var(--blur)) saturate(1.8)}
[data-glass=on] .toast{color:var(--text)}
[data-glass=on] :is(.sh,.more>div){background:var(--sheen),color-mix(in srgb,var(--tint) calc(var(--a)*.4% + 52%),transparent)}
[data-glass=on] #txt{background:var(--sheen),color-mix(in srgb,var(--tint) calc(var(--a)*.6% + 34%),transparent)}
[data-glass=on] body.focus #txt{box-shadow:var(--edge)}
[data-glass=on] :is(button,.btn,.group){background:var(--sheen),var(--gl2);box-shadow:var(--edge);border-color:transparent}
[data-glass=on] :is(button,.btn):hover{border-color:rgb(var(--rim)/.4)}
[data-glass=on] :is(.pri,button.on:not(.lk-card):not(.lk-color)){background:linear-gradient(180deg,#ffffff30,#ffffff00 55%),var(--ink);color:var(--paper)}
[data-glass=on] :is(input:not([type=range]),textarea:not([id=txt]),select,.issue){background:var(--gl2)}
[data-glass=on] div.hero{color:#fff;background:var(--sheen),radial-gradient(110% 150% at 90% 0,color-mix(in srgb,var(--g1) 80%,transparent),transparent 62%),color-mix(in srgb,#0b0b0e calc(var(--a)*.6% + 30%),transparent)}
[data-glass=on] .hero input:not([type=range]){background:#fffffff0;color:#000}[data-glass=on] .hero button{background:#fffffff0;color:#000}[data-glass=on] .hero .ring span{background:#0e0e12d0}
[data-glass=on] .ov:not(.reader){background:#0005}

[data-glass=on] nav.tabbar button.on.on{background:none;color:var(--text);box-shadow:none}
/* ---- без стекла: всё плотное, и нижняя панель тоже ---- */
html[data-glass=off] *,html[data-glass=off] *::before{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@media(max-width:860px){html[data-glass=off] .tabbar{background:var(--card)!important;border-color:var(--line)!important;box-shadow:0 8px 24px #0003!important}
 html[data-glass=off] .tabbar.drag .pill,html[data-glass=off] .pill{background:var(--fill);box-shadow:none}
 /* стеклянная панель в новом виде */
 html[data-glass=on] .tabbar{background:linear-gradient(180deg,rgb(var(--rim)/calc(var(--shine)*.14)),rgb(var(--rim)/.01) 50%,rgb(var(--rim)/calc(var(--shine)*.06))),color-mix(in srgb,var(--tint) calc(var(--a)*.55% + 12%),transparent)!important;
  -webkit-backdrop-filter:blur(var(--blur)) saturate(2.2)!important;backdrop-filter:blur(var(--blur)) saturate(2.2)!important;border-color:transparent!important;border-radius:40px;box-shadow:var(--edge),0 22px 40px -14px #000a!important}
 html[data-glass=on] .pill{background:radial-gradient(80% 60% at 50% 0,rgb(var(--rim)/.18),transparent),color-mix(in srgb,var(--text) 10%,transparent);box-shadow:inset 0 0 0 1px rgb(var(--rim)/calc(var(--shine)*.3))}}

/* ---- объём ---- */
[data-vol=on]{--hl:rgb(255 255 255/calc(var(--v)*.6));--lo:color-mix(in srgb,var(--bg) 50%,#000 calc(var(--v)*40%));
 --raise:inset 0 1px 0 var(--hl),0 calc(var(--v)*5px) 0 var(--lo),0 calc(var(--v)*14px) calc(var(--v)*22px) calc(var(--v)*-6px) rgb(0 0 0/calc(var(--v)*.45));
 --slab:inset 0 1px 0 var(--hl),0 calc(var(--v)*6px) 0 var(--lo),0 calc(var(--v)*26px) calc(var(--v)*44px) calc(var(--v)*-14px) rgb(0 0 0/calc(var(--v)*.55))}
[data-vol=on]:is([data-theme=dark],[data-theme=red],[data-theme=ocean],[data-theme=forest],[data-theme=violet]){--hl:rgb(255 255 255/calc(var(--v)*.22));--lo:#000}
[data-vol=on][data-theme=light]{--lo:#c4c4cc}[data-vol=on][data-theme=paper]{--lo:#c8b896}
[data-vol=on] :is(aside,.card,.hero,.seg,.item,.group,.dz-view,#txt,.thumb){box-shadow:var(--slab)}
[data-vol=on] :is(button,.btn){box-shadow:var(--raise);background-image:linear-gradient(180deg,rgb(255 255 255/calc(var(--v)*.14)),transparent 55%,rgb(0 0 0/calc(var(--v)*.08)))}
[data-vol=on] :is(button,.btn):active{transform:translateY(calc(var(--v)*4px));box-shadow:inset 0 2px 6px #0003}
[data-vol=on] :is(.pri,button.on){box-shadow:inset 0 1px 0 var(--hl),0 calc(var(--v)*5px) 0 color-mix(in srgb,var(--ink) 55%,#000),0 calc(var(--v)*14px) calc(var(--v)*22px) calc(var(--v)*-6px) var(--ink)}
[data-vol=on] :is(input:not([type=range]):not([type=checkbox]),textarea:not([id=txt]),select){box-shadow:inset 0 calc(var(--v)*3px) calc(var(--v)*7px) rgb(0 0 0/calc(var(--v)*.3))}
[data-vol=on] .seg{padding-bottom:calc(4px + var(--v)*3px)}

/* плоские кнопки внутри списков и панелей */
:root[data-look]:is([data-glass=on],[data-vol=on]) :is(.seg,.seg2,.chlist,.group,.more>div,aside,.tabbar,.shh) button:not(.on){background:none;box-shadow:none;border-color:transparent}
:root[data-look]:is([data-glass=on],[data-vol=on]) .tabbar button{background:none;box-shadow:none}

/* окно оформления: фон не размывается, чтобы было видно изменения */
.ov.lookov{background:#0003;-webkit-backdrop-filter:none;backdrop-filter:none;place-items:center end}
.lk-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.lk-card{text-align:left}.lk-card b{display:block}.lk-card small{display:block;color:var(--mut);font-weight:400;font-size:12px;line-height:1.3}
.lk-color{display:flex;align-items:center;gap:10px;text-align:left}.lk-color i{width:26px;height:26px;border-radius:50%;flex:none;border:1px solid #8886}
.lookov button.lk-card.on,.lookov button.lk-color.on{border-color:var(--accent);box-shadow:0 0 0 1.5px var(--accent)}
.lk-seg{display:flex;flex-wrap:wrap;gap:4px;padding:4px;background:var(--fill);border-radius:16px;margin-bottom:6px}
.lk-seg button{flex:1;border:0;background:none;box-shadow:none;padding:8px 10px;white-space:nowrap}
.lookov .lk-seg button.on{background:var(--ink);color:var(--paper)}
.lookov input[type=range]{-webkit-appearance:none;appearance:none;height:30px;padding:0;background:none;border:0}
.lookov input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:linear-gradient(90deg,var(--accent) var(--p),#8884 var(--p))}
.lookov input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9px;border-radius:50%;background:#fff;box-shadow:0 2px 8px #0006}
.lookov input[type=range]::-moz-range-track{height:6px;border-radius:6px;background:#8884}.lookov input[type=range]::-moz-range-progress{height:6px;border-radius:6px;background:var(--accent)}
@media(max-width:860px){.ov.lookov{place-items:end stretch}.lookov .sh{max-height:68dvh}}
}`;
document.head.appendChild(document.createElement('style')).textContent=css;
})();
