/* Анимации интерфейса и листание страниц. Режим берётся из «Оформления»:
   html[data-anim=full|calm|off], data-flip=page|slide|fade|none, --sp — множитель времени. */
(()=>{
const root=document.documentElement,mode=()=>root.dataset.anim||'full',sp=()=>+root.style.getPropertyValue('--sp')||1;
const el=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls});

/* ---- листание в режиме чтения ---- */
let finish=null;
window.flipPages=(book,dir,draw)=>{finish?.();
 const kind=mode()=='off'?'none':root.dataset.flip||'page';
 if(kind=='none')return draw();
 const old=[...book.children].map(p=>p.cloneNode(true));draw();
 const now=[...book.children].map(p=>p.cloneNode(true)),ms=sp()*(kind=='page'?720:kind=='slide'?380:300),layers=[],runs=[];
 const layer=(page,cls)=>{const d=el('div','fl '+cls);if(page)d.append(page);book.append(d);layers.push(d);return d};
 const run=(node,frames,o={})=>{const a=node.animate(frames,{duration:ms,easing:'cubic-bezier(.35,.05,.25,1)',fill:'both',...o});runs.push(a);return a};
 if(kind=='fade')old.forEach((p,i)=>run(layer(p,old.length>1?(i?'r':'l'):'one'),[{opacity:1},{opacity:0}]));
 else if(kind=='slide'){old.forEach((p,i)=>run(layer(p,old.length>1?(i?'r':'l'):'one'),[{transform:'none',opacity:1},{transform:`translateX(${-dir*35}%)`,opacity:0}]));
  [...book.children].filter(c=>!c.classList.contains('fl')).forEach(c=>run(c,[{transform:`translateX(${dir*35}%)`,opacity:0},{transform:'none',opacity:1}]))}
 else{
  /* лист с двумя сторонами поворачивается вокруг корешка */
  const two=now.length>1&&old.length>1,fwd=dir>0;let leaf,front,back,from,to;
  if(two){layer(old[fwd?0:1],fwd?'l':'r');leaf=layer(null,'leaf '+(fwd?'r':'l'));front=old[fwd?1:0];back=now[fwd?0:1];from=0;to=fwd?-180:180}
  else{if(!fwd)layer(old[0],'one');leaf=layer(null,'leaf one');front=fwd?old[0]:now[0];from=fwd?0:-115;to=fwd?-115:0}
  for(const [page,side] of [[front,'front'],[back,'back']]){if(!page)continue;const f=el('div','face '+side),shade=el('i','shade');f.append(page,shade);leaf.append(f);
   run(shade,two?[{opacity:side=='front'?0:.55},{opacity:side=='front'?.55:0}]:[{opacity:fwd?0:.55},{opacity:fwd?.55:0}])}
  run(leaf,two?[{transform:`rotateY(${from}deg)`},{transform:`rotateY(${to}deg)`}]
   :[{transform:`rotateY(${from}deg)`,opacity:fwd?1:0},{opacity:1,offset:fwd?.65:.35},{transform:`rotateY(${to}deg)`,opacity:fwd?0:1}])}
 let timer;const done=()=>{clearTimeout(timer);runs.forEach(a=>a.cancel());layers.forEach(l=>l.remove());if(finish===done)finish=null};
 finish=done;timer=setTimeout(done,ms+30)};

/* ---- появление экранов и карточек ---- */
const BLOCKS='#main>*:not(#tab):not(#found),#found>.card,#found .tile,#found .item,#found>h2,#tab>.card,#tab>.cols>*,#tab>.editor>*,#tab>.dz>*,#tab>.opts>*,#tab .group,#tab .item';
let shown='',seen=new WeakSet();
const io='IntersectionObserver'in window&&new IntersectionObserver(list=>{let n=0;for(const e of list)if(e.isIntersecting){io.unobserve(e.target);e.target.classList.remove('an-wait');enter(e.target,n++)}},{rootMargin:'0px 0px -30px 0px'});
function enter(node,i){if(mode()=='off')return;const full=mode()=='full';
 node.animate(full?[{opacity:0,transform:'translateY(22px) scale(.975)'},{opacity:1,transform:'none'}]:[{opacity:0},{opacity:1}],
  {duration:(full?460:260)*sp(),delay:full?Math.min(i,8)*55*sp():0,easing:'cubic-bezier(.2,.9,.25,1.1)',fill:'backwards'})}
function count(node){const to=+node.textContent;if(!(to>0))return;const t0=performance.now(),ms=900*sp();
 const step=t=>{const k=Math.min(1,(t-t0)/ms);if(!node.isConnected)return;node.textContent=Math.round(to*(1-(1-k)**3))+(node.dataset.suf||'');if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function appear(){const key=[view,view=='book'?tab:'',B?.id||''].join(),fresh=key!=shown;shown=key;
 if(mode()=='off')return;
 if(fresh){let i=0;document.querySelectorAll(BLOCKS).forEach(n=>{if(seen.has(n))return;seen.add(n);
   /* то, что ниже экрана, появится при прокрутке */
   if(mode()=='full'&&io&&n.getBoundingClientRect().top>innerHeight){n.classList.add('an-wait');io.observe(n)}else enter(n,i++)});
  if(mode()=='full'){document.querySelectorAll('.bar i').forEach(b=>b.animate([{width:'0%'},{width:b.style.width}],{duration:900*sp(),easing:'cubic-bezier(.2,.8,.2,1)'}));
   const ring=$('.ring span');if(ring){const p=ring.textContent.endsWith('%');ring.dataset.suf=p?'%':'';if(p)ring.textContent=parseInt(ring.textContent);const n=+ring.textContent;n>0?count(ring):p&&(ring.textContent=n+'%')}}}}
const renderAnim=render;render=function(){renderAnim.apply(this,arguments);appear()};

/* ---- окна: плавно открываются и закрываются ---- */
let opening=false;
const closeBase=closeSheet;closeSheet=function(){const o=$('.ov');
 if(o&&!opening&&mode()!='off'){const g=o.cloneNode(true);g.classList.replace('ov','ov-ghost');g.inert=true;g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  document.body.append(g);const sh=g.querySelector('.sh');sh&&(sh.scrollTop=o.querySelector('.sh').scrollTop);setTimeout(()=>g.remove(),260*sp())}
 closeBase.apply(this,arguments)};
const openBase=openSheet;openSheet=function(){const again=!!$('.ov');opening=true;try{openBase.apply(this,arguments)}finally{opening=false}if(again)$('.ov').classList.add('noanim')};

/* ---- отклик на нажатие и наклон обложек ---- */
addEventListener('pointerdown',e=>{if(mode()!='full')return;const b=e.target.closest?.('button,.btn,.item,.tile');if(!b||b.disabled||b.closest('.tabbar,.ov-ghost'))return;
 const r=b.getBoundingClientRect(),box=el('span','ripple'),dot=el('i',''),size=Math.hypot(r.width,r.height)*2;
 Object.assign(box.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(b).borderRadius});
 Object.assign(dot.style,{width:size+'px',height:size+'px',left:e.clientX-r.left-size/2+'px',top:e.clientY-r.top-size/2+'px'});
 box.append(dot);document.body.append(box);setTimeout(()=>box.remove(),600*sp())},{passive:true});
let tilted=null;const flat=()=>{if(tilted){tilted.style.transform='';tilted=null}};
addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||mode()!='full')return flat();const t=e.target.closest?.('.tile')?.querySelector('.thumb');
 if(t!==tilted)flat();if(!t)return;tilted=t;const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 t.style.transform=`perspective(600px) rotateY(${x*16}deg) rotateX(${-y*16}deg) translateY(-4px) scale(1.03)`},{passive:true});
addEventListener('scroll',()=>root.classList.toggle('scrolled',scrollY>12),{passive:true});

const css=`@media screen{
.fl{position:absolute;top:0;bottom:0;pointer-events:none;z-index:2}.fl.l{left:0;width:50%}.fl.r{right:0;width:50%}.fl.one{left:0;right:0}
.rbook{position:relative;perspective:1800px}.fl.leaf{z-index:3;transform-style:preserve-3d;transform-origin:left center}.fl.leaf.l{transform-origin:right center}
.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 0 30px #0006}.face.back{transform:rotateY(180deg)}
.face .shade{position:absolute;inset:0;background:linear-gradient(90deg,#000,#0004 18%,#0000 60%,#0006);opacity:0}
.rstage{touch-action:pan-y;cursor:pointer;overflow:visible}.rbar{position:relative;z-index:5}
.ripple{position:fixed;overflow:hidden;pointer-events:none;z-index:60}
.ripple i{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgb(150 150 165/.45),rgb(150 150 165/.18) 70%,transparent);animation:an-ripple calc(.55s*var(--sp,1)) ease-out forwards}
.ov-ghost{position:fixed;inset:0;z-index:11;display:grid;place-items:center;padding:20px;background:#0006;pointer-events:none;animation:an-out calc(.24s*var(--sp,1)) ease-in forwards}
.ov-ghost.lookov{place-items:center end;background:#0003}.ov-ghost.lookov .sh{animation:none}
@media(max-width:860px){.ov-ghost,.ov-ghost.lookov{place-items:end stretch;padding:0}}
[data-anim=full] .ov:not(.noanim),[data-anim=calm] .ov:not(.noanim){animation:an-fade calc(.25s*var(--sp,1)) ease}
[data-anim=full] .ov:not(.noanim) .sh{animation:an-pop calc(.42s*var(--sp,1)) cubic-bezier(.2,.9,.25,1.15)}
[data-anim=full] .ov-ghost .sh{animation:an-drop calc(.24s*var(--sp,1)) ease-in forwards}
[data-anim=full] .ov.reader:not(.noanim) .rbook{animation:an-book calc(.7s*var(--sp,1)) cubic-bezier(.2,.9,.25,1.1) backwards}
[data-anim=full] .more[open]>div{animation:an-menu calc(.22s*var(--sp,1)) cubic-bezier(.2,.9,.3,1.2);transform-origin:top right}
[data-anim=full] .toast{animation:an-toast calc(.35s*var(--sp,1)) cubic-bezier(.2,.9,.25,1.2)}
[data-anim=full] .tabbar button.on .ic{animation:an-bounce calc(.5s*var(--sp,1)) ease}
[data-anim=full] .onb .art>*:not(.edge){animation:an-pop calc(.6s*var(--sp,1)) cubic-bezier(.2,.9,.25,1.15)}
[data-anim=full] .fan span{transition:transform calc(.35s*var(--sp,1))}[data-anim=full] .empty:hover .fan span:first-child{transform:rotate(-18deg) translate(-8px,10px)}[data-anim=full] .empty:hover .fan span:last-child{transform:rotate(18deg) translate(8px,10px)}
[data-anim=full] .hero svg.waves path{stroke-dasharray:14 7;animation:an-flow 9s linear infinite}
[data-anim=full] :is(.item,.opts button){transition:transform calc(.22s*var(--sp,1)),border-color .15s,box-shadow .22s}
@media(hover:hover){[data-anim=full] :is(.item,.opts button):hover{transform:translateY(-3px)}}
[data-anim=full] .thumb{transition:transform calc(.25s*var(--sp,1)) ease-out}
[data-anim=full] aside button{transition:transform calc(.2s*var(--sp,1)),background-color .2s,color .2s}[data-anim=full] aside button:not(.on):hover{transform:translateX(4px)}
[data-anim=full] .top{position:sticky;top:0;z-index:7;transition:background-color .25s,backdrop-filter .25s}
[data-anim=full].scrolled .top{background:color-mix(in srgb,var(--bg) 70%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
.an-wait{opacity:0}
::view-transition-old(root),::view-transition-new(root){animation-duration:calc(.35s*var(--sp,1))}
[data-anim=off] *,[data-anim=off] *::before,[data-anim=off] *::after{animation:none!important;transition:none!important}
[data-anim=off] .an-wait{opacity:1}
}
@media print{.ov-ghost,.ripple{display:none!important}.an-wait{opacity:1}}
@keyframes an-ripple{from{transform:scale(0);opacity:1}to{transform:scale(1);opacity:0}}
@keyframes an-fade{from{opacity:0}}
@keyframes an-out{to{opacity:0}}
@keyframes an-pop{from{opacity:0;transform:translateY(36px) scale(.94)}}
@keyframes an-drop{to{opacity:0;transform:translateY(30px) scale(.96)}}
@keyframes an-book{from{opacity:0;transform:translateY(40px) scale(.82) rotateX(18deg)}}
@keyframes an-menu{from{opacity:0;transform:scale(.8)}}
@keyframes an-toast{from{opacity:0;translate:0 24px}}
@keyframes an-bounce{35%{transform:translateY(-4px) scale(1.18)}70%{transform:translateY(1px) scale(.96)}}
@keyframes an-flow{to{stroke-dashoffset:-210}}`;
document.head.appendChild(document.createElement('style')).textContent=css;
})();
