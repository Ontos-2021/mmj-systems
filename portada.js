'use strict';
{
const progressAt=(y,a,b)=>b>a?Math.min(1,Math.max(0,(y-a)/(b-a))):0,
ease=(p,a,b)=>{
  const t=progressAt(p,a,b);
  return t*t*(3-2*t);
};
const base={x:758,y:198},poseAt=(p,span=24)=>{
  const away=1-ease(p,.34,.60)+ease(p,.75,1),lift=ease(p,.60,.66)-ease(p,.70,.75),
    x=444+260*away,y=207-87*away+63*lift,
    tile=p>=.66?{x:444,y:344}:{x,y:y+74},
    dx=x-base.x,dy=y-base.y,h=Math.sqrt(178**2/(dx*dx+dy*dy)-.25),
    elbow={x:base.x+dx/2-dy*h,y:base.y+dy/2+dx*h},near=span*(1-2*p);
  return {wrist:{x,y},elbow,tile,jaw:13*ease(p,.66,.70),near,far:-near/2,
    signal:ease(p,.11,.51),charge:ease(p,.11,.19)-ease(p,.47,.53),
    dark:ease(p,.68,.88),finish:ease(p,.79,1)};
};
const canMove=({reduced,saveData,height})=>!reduced&&!saveData&&height>=480;
const at=({x,y})=>`translate(${x} ${y})`;
const link=(a,b)=>`${at(a)} rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI})`;

function mount(d,w){
  const b1=d.querySelector('[data-portada]'),svg=b1?.querySelector('[data-b1-stage]');
  if(!svg||!w.matchMedia||!w.requestAnimationFrame)return;
  const on=(k,f)=>w.addEventListener(k,f,{passive:true});
  on('focusin',e=>{
    if(!e.target.closest('.menu-button,#navigation'))d.querySelector('.menu-button[aria-expanded=true]')?.click();
  });
  const art={},rect=e=>e.getBoundingClientRect();
  for(const el of svg.querySelectorAll('[data-part]'))art[el.dataset.part]=el;
  const quiet=w.matchMedia('(prefers-reduced-motion:reduce),print,(forced-colors:active)'),
    small=w.matchMedia('(max-height:24rem),(max-width:56rem) and (max-height:33rem)'),
    net=w.navigator.connection;
  let start,end,dy,bw,vw,raf,last,photos;

  function paint(){
    const y=w.scrollY,p=progressAt(y,start,end);
    for(const [el,a,b] of photos)if(y>a&&y<b)el.style.setProperty('--photo-offset',(y-a)/(b-a)-.5);
    if(!end||p===last)return;
    last=p;
    const t=p*dy,zoom=1-Math.max(0,1-vw*.47/bw)*ease(t,0,bw*.46),
      s=poseAt(p,(vw<768?24:64)*640/bw),lens=1.32-.26*ease(p,.06,.55)+.12*s.finish;
    const ops={
      camera:`translate(640 344) scale(${zoom}) translate(-640 -344)`,
      lens:`translate(${320-50*(s.signal-s.finish)} 344) scale(${lens}) translate(-296 -344)`,
      near:`translate(0 ${s.near})`,far:`translate(0 ${s.far})`,
      upper:link(base,s.elbow),lower:link(s.elbow,s.wrist),wrist:at(s.wrist),
      left:`translate(${-s.jaw} 0) scale(-1 1)`,right:`translate(${s.jaw} 0)`,tile:at(s.tile)
    };
    for(const k in ops)art[k].setAttribute('transform',ops[k]);
    svg.style.cssText=`translate:0 ${t}px;--night:${100*s.dark}%;--lock:${s.finish};--pulse:${s.charge};--offset:${-s.signal}`;
  }
  const queue=()=>raf??=w.requestAnimationFrame(()=>{raf=null;paint()});
  function sync(){
    const g=rect(b1.querySelector('.b1-verdict')),h=w.innerHeight,y=w.scrollY;
    vw=w.innerWidth;
    last=null;
    const off=quiet.matches||net?.saveData,depth=!off&&!small.matches;
    d.documentElement.toggleAttribute('data-depth-motion',depth);
    photos=depth?Array.from(d.querySelectorAll('[data-depth-photo]'),el=>{
      const r=rect(el),top=r.top+y;
      return [el,top-h,top+r.height];
    }):[];
    if(canMove({reduced:off||g.width>vw*.65,height:h})){
      const box=rect(svg.parentElement),mid=box.top+box.height/2;
      bw=box.width;
      dy=g.top+g.height/2-mid;
      start=Math.max(0,mid+y-h*.73);
      end=mid+dy+y-h*.54;
    }else{
      end=0;
      svg.removeAttribute('style');
      for(const k in art)art[k].removeAttribute('transform');
      art.tile.setAttribute('transform','translate(444 344)');
    }
    if(end||depth)on('scroll',queue);
    else w.removeEventListener('scroll',queue);
    paint();
  }
  on('resize',sync);
  on('pageshow',sync);
  for(const m of [quiet,small,net])m?.addEventListener?.('change',sync);
  if(w.ResizeObserver)new w.ResizeObserver(sync).observe(d.body);
  sync();
}
if(typeof module==='object'&&module.exports)module.exports={progressAt,poseAt,canMove,mount};
else mount(document,window);
}
