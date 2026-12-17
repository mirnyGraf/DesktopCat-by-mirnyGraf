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
  const K=CatTheme.surface("keyboard"),M=CatTheme.surface("mouse"),rgba=CatTheme.alpha;
  const dark=K.ink,light=K.hi;
  const snap=n=>px?Math.round(n/2.5)*2.5:n;
  function rect(x,y,w,h,color){
    const min=px?2.5:0;
    c.fillStyle=color;c.fillRect(snap(x),snap(y),Math.max(min,snap(x+w)-snap(x)),Math.max(min,snap(y+h)-snap(y)));
  }
  function pxEllipse(cx,cy,rx,ry,color){
    for(let dy=-ry;dy<=ry;dy+=2.5){
      const half=Math.round(rx*Math.sqrt(Math.max(0,1-(dy/ry)**2))/2.5)*2.5;
      rect(cx-half,cy+dy,2*half+2.5,2.5,color);
    }
  }
  function gradient(x0,y0,x1,y1,...stops){
    const g=c.createLinearGradient(x0,y0,x1,y1);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }
  c.lineJoin="round";
  if(px){
    rect(101,302,290,5,rgba(K.deep,.42));
    rect(112,244,268,5,K.ink);
    rect(106,249,280,8,K.ink);
    rect(103,257,286,46,K.ink);
    rect(105.5,252.5,281,8,K.dark);
    rect(107.5,257.5,276,40,K.mid);
    rect(107.5,257.5,276,2.5,K.light);
    rect(107.5,294,276,3.5,K.dark);
    rect(110,250,272,2.5,K.hi);
  }else{
    // One table plane: a soft shadow, a thick bevelled case and a lit top deck.
    c.fillStyle="rgba(20,22,18,.22)";
    c.beginPath();c.ellipse(246,304,156,12,0,0,Math.PI*2);c.fill();
    const bodyStyle=gradient(0,246,0,312,K.mid,K.dark,K.deep);
    const deckStyle=gradient(0,244,0,304,K.hi,K.light,K.mid);
    const wall=new Path2D("M108 251 Q240 247 384 251 L398 295 Q401 306 386 307 Q239 313 94 307 Q82 305 92 295Z");
    c.fillStyle=bodyStyle;c.fill(wall);c.strokeStyle=K.ink;c.lineWidth=2.5;c.stroke(wall);
    const deck=new Path2D("M114 245 Q244 242 378 245 Q386 246 389 253 L398 291 Q400 299 389 300 Q241 305 99 300 Q89 299 92 291 L108 253 Q110 246 114 245Z");
    c.fillStyle=deckStyle;c.fill(deck);c.strokeStyle=K.ink;c.lineWidth=2.4;c.stroke(deck);
    c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1.3;c.stroke(new Path2D("M116 248 Q245 245 376 248"));
    c.strokeStyle=rgba(K.ink,.18);c.lineWidth=2;c.stroke(new Path2D("M96 294 Q243 299 395 293"));
  }
  for(const [id,k] of keys){
    const active=p.hit===id,press=active?1.3:0,x=k.x-k.w/2,y=k.y-5+press;
    if(px){
      const sx=snap(x),sy=snap(y),sw=snap(x+k.w)-sx;
      rect(x,y+2,k.w,10,K.ink);
      rect(x+1.25,y+0.5,k.w-2.5,8.75,active?K.active:K.hi);
      if(sw>10){
        rect(sx+2.5,sy+2.5,snap(x+k.w)-sx-5,1.25,active?K.activeLight:"#ffffffba");
        rect(sx+2.5,sy+6.5,snap(x+k.w)-sx-5,2.5,active?K.activeDark:K.mid);
        rect(k.x-2.5,sy+3.75,5,1.25,active?K.activeText:K.dark);
      }
      if(active)rect(k.x-11,y+12,22,2.5,K.active);
    }else{
      c.beginPath();c.roundRect(x,y+2.4,k.w,9.6,2.2);c.fillStyle=rgba(K.ink,.45);c.fill();
      const topGrad=active
        ?gradient(0,y,0,y+10,K.activeLight,K.active,K.activeDark)
        :gradient(0,y,0,y+10,K.hi,K.light,K.mid);
      c.beginPath();c.roundRect(x,y-0.2,k.w,9.6,2.2);c.fillStyle=topGrad;c.fill();
      c.strokeStyle=active?K.activeDark:K.dark;
      c.lineWidth=.75;c.stroke();
      c.beginPath();c.roundRect(x+1.1,y+2,k.w-2.2,5.8,1.4);c.strokeStyle="rgba(255,255,255,.5)";c.lineWidth=.55;c.stroke();
      c.save();c.translate(k.x,y+5.2);c.rotate(Math.PI);
      c.fillStyle=active?K.activeText:K.label;c.globalAlpha=.9;
      c.font="bold 7.5px serif";c.textAlign="center";c.fillText(k.label,0,2.7);
      c.restore();
    }
  }
  const x=snap(mouse.x+p.mx),y=snap(mouse.y+p.my);
  if(px){
    rect(x-30,y+17.5,60,5,rgba(M.deep,.38));
    pxEllipse(x,y+5,31,16,M.ink);
    pxEllipse(x,y+3.75,30,15,M.dark);
    pxEllipse(x,y,29,15,M.ink);
    pxEllipse(x,y-1.25,27.5,13.75,M.mid);
    pxEllipse(x-0.5,y-3,25,11.75,M.light);
    pxEllipse(x-2,y-5,19,8,M.hi);
    // Central button seam, two palm buttons and a raised wheel.
    rect(x-1.25,y-2.5,2.5,16.25,M.deep);
    rect(x-22.5,y+1.25,2.5,10,M.dark);
    rect(x+20,y+1.25,2.5,10,M.dark);
    rect(x-15,y+2.5,7.5,1.25,M.hi);
    rect(x+7.5,y+2.5,7.5,1.25,M.hi);
    rect(x-3.75,y+1.25,7.5,8.75,M.ink);
    rect(x-1.25,y+2.5,2.5,6.25,p.click?M.active:M.mid);
    rect(x-1.25,y+3.75,1.25,2.5,p.click?M.activeLight:M.hi);
    rect(x-15,y-11.25,17.5,2.5,M.hi);
    rect(x-24,y+7.5,5,2.5,M.dark);
  }else{
    c.fillStyle="rgba(20,22,18,.22)";
    c.beginPath();c.ellipse(x+1,y+9.5,31,15.5,0,0,Math.PI*2);c.fill();
    const shell="M-28 2 C-29-8-19-14 0-15 C19-14 29-8 28 2 C27 11 16 16 0 16 C-16 16-27 11-28 2Z";
    c.save();c.translate(x,y+5.5);
    const wallFill=gradient(0,-12,0,20,M.mid,M.dark,M.deep);
    c.fillStyle=wallFill;c.strokeStyle=M.ink;c.lineWidth=2.1;
    c.fill(new Path2D(shell));c.stroke(new Path2D(shell));c.restore();
    c.save();c.translate(x,y);
    const topFill=gradient(-20,-15,16,16,M.hi,M.light,M.mid);
    c.fillStyle=topFill;c.strokeStyle=M.ink;c.lineWidth=2.1;
    c.fill(new Path2D(shell));c.stroke(new Path2D(shell));
    // Soft specular patch on the palm rest and bevel along the front lip.
    c.save();c.clip(new Path2D(shell));
    c.fillStyle="rgba(255,255,255,.4)";
    c.beginPath();c.ellipse(-7,-6,17,7,-.12,0,Math.PI*2);c.fill();
    c.strokeStyle="rgba(255,255,255,.46)";c.lineWidth=1.4;
    c.beginPath();c.ellipse(0,0,24,12.2,0,Math.PI*1.08,Math.PI*1.92);c.stroke();
    c.strokeStyle=rgba(M.ink,.2);c.lineWidth=2;
    c.beginPath();c.moveTo(-27,6);c.quadraticCurveTo(0,16,27,6);c.stroke();
    c.restore();
    // Seam and buttons face the cat's working direction (lower edge of the mouse).
    c.strokeStyle=M.ink;c.lineWidth=1.45;c.lineCap="round";
    c.beginPath();c.moveTo(0,-2);c.lineTo(0,15);c.stroke();
    c.strokeStyle=rgba(M.ink,.4);c.lineWidth=.8;
    c.beginPath();c.moveTo(-26,5);c.quadraticCurveTo(-14,1,0,1);c.quadraticCurveTo(14,1,26,5);c.stroke();
    c.beginPath();c.roundRect(-3.7,4.8,7.4,8.8,3.4);
    c.fillStyle=p.click?M.active:M.mid;c.fill();
    c.strokeStyle=M.ink;c.lineWidth=1.2;c.stroke();
    c.strokeStyle=p.click?M.activeLight:"rgba(255,255,255,.55)";c.lineWidth=.9;
    c.beginPath();c.moveTo(-1.4,7);c.lineTo(1.3,7);c.stroke();
    c.restore();
  }
  c.restore();
}
const mouse={x:62,y:270};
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
function propShake(mode,t){
  let period=0,offset=0,beat=.56;
  if(mode==="mouse"){period=3.6;beat=3.6}
  else if(mode==="type"){
    const spaceBeat=phrase.findIndex(([side,id])=>id===24);
    if(spaceBeat<0)return 0;
    beat=.56;period=beat*phrase.length;offset=spaceBeat*beat;
  }else return 0;
  let sum=0,base=Math.floor((t-offset)/period);
  for(let k=base-1;k<=base;k++){
    const dt=t-(k*period+offset+.565*beat);
    if(dt>=0&&dt<1.3)sum+=Math.sin(dt*23)*Math.exp(-dt*4.2);
  }
  return sum;
}
function pose(mode,t){
  const breath=Math.sin(t*2.35);
  const p={breath,weight:breath*.8,roll:0,lean:breath*.9,hip:0,tail:Math.sin(t*2)*4,
    gaze:0,extend:0,mx:0,my:0,click:false,hit:null,side:0,left:[197,235],right:[296,235],propShake:0};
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
  p.propShake=propShake(mode,t);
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
const renderers=[ink(el("ink")),pixel(el("pixel")),anime(el("anime"))];
let time=2,mode="mouse",previous=null,frame,current,origin,paused;
function paint(){
  current=pose(mode,time);
  if(origin&&time<.2){
    const f=ease(time/.2);
    for(const k of ["weight","lean","roll","extend","tail","breath","gaze","mx","my","propShake"])current[k]=mix(origin[k],current[k],f);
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
el("size").onchange=()=>document.body.style.setProperty("--size",el("size").value);
const buttons=document.querySelectorAll("[data-mode]");
for(const b of buttons)b.onclick=()=>{
  origin=paused?null:current;mode=b.dataset.mode;
  time=paused?({mouse:2,type:.31,idle:0})[mode]:0;
  buttons.forEach(other=>other.setAttribute("aria-pressed",String(other===b)));paint();
};
const appearance=[["coat","coat"],["eyes","eyes"],["keyboard","keyboard"],["mouseColor","mouse"],["accessory","accessory"],["prop","prop"]];
for(const [id,key] of appearance)el(id).onchange=()=>{CatTheme.set(key,el(id).value);paint();};
const query=new URLSearchParams(location.search);
for(const [id,key] of appearance){
  const value=query.get(id);
  if(value){CatTheme.set(key,value);el(id).value=value;}
}
if(query.get("paused")==="1")paused=true;
paint();setPaused(paused||matchMedia("(prefers-reduced-motion: reduce)").matches);
if(query.get("style")){el("style").value=query.get("style");el("style").onchange();}
if(query.get("mode")){const chosen=document.querySelector(`[data-mode="${query.get("mode")}"]`);if(chosen)chosen.click();}
if(query.has("t")){time=Number(query.get("t"));paint();}
