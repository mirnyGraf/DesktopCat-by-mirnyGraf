"use strict";
const keys=new Map();
for(let r=0;r<3;r++)for(let i=0;i<11;i++){
  if(r===2&&i>2&&i<8)continue;
  const row=2-r,s=.92+row*.055,wide=r===2&&i===2;
  keys.set(r*11+i,{x:246-(i-5+(wide?2.5:0))*23*s-r*2,y:246+(row+.68)*52/3.7,
    w:(wide?134:19)*s,label:wide?"—":["1234567890−","ЙЦУКЕНГШЩЗХ","ФЫ      ДЖЭ"][r][i]});
}
function peripherals(c,p,style){
  c.save();
  const px=style==="pixel",animeStyle=style==="anime";
  const dark=px?"#241c34":animeStyle?"#66445c":"#312720",light=px?"#fff0cc":animeStyle?"#ffe6df":"#f5e8ca";
  const snap=n=>px?Math.round(n/2.5)*2.5:n;
  function rect(x,y,w,h,color){
    const min=px?2.5:0;
    c.fillStyle=color;c.fillRect(snap(x),snap(y),Math.max(min,snap(x+w)-snap(x)),Math.max(min,snap(y+h)-snap(y)));
  }
  if(px){
    rect(101,246,290,60,dark);rect(106,249,280,52,"#80728d");
    rect(106,249,280,48,"#bbb3af");rect(111,249,270,3,light);
  }else{
    c.lineJoin="round";
    const board=new Path2D("M111 246 Q241 244 381 246 L397 298 L393 305 Q229 308 95 305 L94 299Z");
    c.fillStyle=light;c.fill(board);c.lineWidth=3;c.strokeStyle=dark;c.stroke(board);
    c.stroke(new Path2D("M96 298 Q232 301 395 298"));
  }
  for(const [id,k] of keys){
    const active=p.hit===id,x=k.x-k.w/2,y=k.y-5+(active?2:0);
    rect(x,y,k.w,12,dark);
    if(px)rect(snap(x)+2.5,snap(y)+2.5,snap(x+k.w)-snap(x)-5,7.5,active?"#ee612d":light);
    else rect(x+1.6,y+1,k.w-3.2,8.5,active?"#ee612d":light);
    if(px)rect(k.x-3,y+4,6,2.5,"#88748a");
    else{
      c.save();c.translate(k.x,y+5.5);c.rotate(Math.PI);
      c.fillStyle=dark;c.font="bold 8px serif";c.textAlign="center";c.fillText(k.label,0,3);
      c.restore();
    }
    if(active)rect(k.x-13,y+12,26,3,"#f07836");
  }
  const x=snap(mouse.x+p.mx),y=snap(mouse.y+p.my);
  if(px){
    rect(x-20,y-25,40,50,dark);rect(x-15,y-30,30,60,dark);
    rect(x-17.5,y-22.5,35,45,light);rect(x-12.5,y-27.5,25,55,light);
  }else{
    c.beginPath();c.ellipse(x,y,21,32,-.12,0,Math.PI*2);c.fillStyle=light;c.fill();c.stroke();
  }
  rect(x-19,y+4,38,2,dark);rect(x-1,y+5,2,24,dark);
  rect(x-3,y+11,6,10,p.click?"#ee612d":dark);
  c.restore();
}
const mouse={x:66,y:236};
const phrase=[[-1,7],[1,14],[-1,18],[1,3],[-1,30],[1,12],[-1,9],[1,24]];
const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
const mix=(a,b,f)=>a+(b-a)*f;
// Two equal segments. The elbow folds partly into depth in the front view.
const segment=38,limit=2*segment-3;
function leg(p,s,end){
  const sx=246+s*45+p.weight+Math.min(1,Math.max(0,s*p.extend))*s*11;
  const sy=186+p.lean+s*p.roll*32;
  const dx=end[0]-sx,dy=end[1]-sy,d=Math.hypot(dx,dy);
  const fold=Math.sqrt(Math.max(0,segment**2-d*d/4));
  const bend=s*fold*.34;
  return {sx,sy,d,bend,ex:sx+dx/2+dy*bend/d,ey:sy+dy/2-dx*bend/d};
}
function pose(mode,t){
  const breath=Math.sin(t*2.35);
  const p={breath,weight:breath*.8,roll:0,lean:breath*.9,hip:0,tail:Math.sin(t*2)*4,
    gaze:0,extend:0,mx:0,my:0,click:false,hit:null,side:0,left:[197,235],right:[296,235]};
  if(mode==="type"){
    const beat=t/.56,f=beat%1,[side,id]=phrase[Math.floor(beat)%phrase.length],k=keys.get(id);
    const reach=ease((f-.12)/.37)*(1-ease((f-.65)/.31)),press=f>=.5&&f<=.63;
    const prepare=ease(f/.12)*(1-ease((f-.12)/.19));
    const trunk=ease((f-.09)/.37)*(1-ease((f-.65)/.35));
    const distance=Math.hypot(k.x-246-side*45,k.y-186);
    p.weight+=trunk*(k.x-246-side*45)*.28-side*prepare*3;
    p.lean+=trunk*Math.max(3,(distance-66)*.6);
    p.extend=side*trunk*.35;
    p.roll=side*trunk*.15;p.tail-=side*trunk*6;p.gaze=side*ease(f/.2)*(1-ease((f-.7)/.3))*2;
    const paw=side<0?"left":"right";
    p[paw]=[mix(p[paw][0],k.x,reach),mix(p[paw][1],k.y,reach)-Math.sin(Math.PI*reach)*15+(press?2:0)];
    if(press){p.hit=id;p.side=side}
  }else if(mode==="mouse"){
    const f=(t%3.6)/3.6;
    const phase=(a,b,c,d)=>ease((f-a)/(b-a))*(1-ease((f-c)/(d-c)));
    const step=phase(.02,.135,.91,.995);
    p.right=[296-25*step,235-9*Math.sin(Math.PI*step)];
    const prepare=phase(.085,.15,.15,.23);
    const trunk=phase(.15,.38,.72,.91),reach=phase(.18,.405,.7,.89);
    const slide=phase(.42,.53,.6,.7);
    p.mx=slide*6;p.my=slide*-7;p.click=f>.54&&f<.59;
    p.weight+=5*prepare-60*trunk+p.mx*.63;
    p.lean+=20*trunk-2*prepare+p.my*.46;
    p.extend=-trunk;p.roll=-.29*trunk+.05*prepare;
    p.gaze=-5*phase(0,.1,.79,.99);p.tail+=12*phase(.15,.43,.75,1);
    p.left=[mix(197,mouse.x+9+p.mx,reach),
      mix(235,mouse.y+15+p.my+(p.click?2:0),reach)-Math.sin(Math.PI*reach)*16];
    p.side=reach===1?-1:0;
  }
  return p;
}
function solve(p){
  // Move the shoulder girdle towards distant targets, never stretch a leg.
  for(const s of [-1,1]){
    const end=s<0?p.left:p.right;
    const {sx,sy,d}=leg(p,s,end);
    if(d>limit){
      p.weight+=(end[0]-sx)*(1-limit/d);
      p.lean+=(end[1]-sy)*(1-limit/d);
    }
  }
  p.hip=p.weight*.08;
}
const el=id=>document.getElementById(id);
const renderers=[ink(el("ink")),pixel(el("pixel")),anime(el("anime")),real(el("real"))];
let time=2,mode="mouse",previous=null,frame,current,origin,paused;
function paint(){
  current=pose(mode,time);
  if(origin&&time<.2){
    const f=ease(time/.2);
    for(const k of ["weight","lean","roll","extend","tail","breath","gaze","mx","my"])current[k]=mix(origin[k],current[k],f);
    for(const paw of ["left","right"])current[paw]=current[paw].map((n,j)=>mix(origin[paw][j],n,f));
  }
  solve(current);
  for(const draw of renderers)draw(current,time);
}
function loop(now){
  if(previous!==null)time+=Math.min((now-previous)/1000,.05)*Number(el("speed").value);
  previous=now;paint();frame=requestAnimationFrame(loop);
}
function setPaused(value){
  paused=value;el("pause").textContent=paused?"Продолжить":"Пауза";
  cancelAnimationFrame(frame);previous=null;
  if(!paused)frame=requestAnimationFrame(loop);
}
el("pause").onclick=()=>setPaused(!paused);
el("step").onclick=()=>{setPaused(true);time+=1/30;paint()};
el("style").onchange=()=>{
  const selected=el("style").value;
  for(const card of document.querySelectorAll("article"))card.hidden=!!selected&&!card.querySelector("#"+selected);
};
for(const id of ["surface","size"])el(id).onchange=()=>document.body.style.setProperty("--"+id,el(id).value);
const buttons=document.querySelectorAll("[data-mode]");
for(const b of buttons)b.onclick=()=>{
  origin=paused?null:current;mode=b.dataset.mode;
  time=paused?({mouse:2,type:.31,idle:0})[mode]:0;
  buttons.forEach(other=>other.setAttribute("aria-pressed",String(other===b)));paint();
};
paint();setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches);
