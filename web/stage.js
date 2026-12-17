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

/* Interactive desktop-pet stage: one transparent canvas, one active style. */
const canvas=document.getElementById("stage");
const stageCtx=canvas.getContext("2d");
const renderers={ink:ink(canvas),pixel:pixel(canvas),anime:anime(canvas)};
const S={style:"ink",active:true,fps:30,showKeys:false,gaze:[0,0],mode:"idle",start:0,target:null,
  time:0,prev:0,lastDraw:0,raf:0,petUntil:-100,shakeTimes:[],bubbles:[],dirty:true,frames:0,gazeHoldUntil:-1,
  mouseHeld:false,mouseStart:0,mouseHoldUntil:-1,mouseReleaseStart:-100,mousePressStart:-100,mousePressUntil:-100,mouseReach:0};
function resizeStage(){
  const dpr=window.devicePixelRatio||1;
  const w=Math.max(160,Math.round(window.innerWidth*dpr)),h=Math.max(110,Math.round(window.innerHeight*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  window.STAGE_K=w/560;S.dirty=true;
}
window.addEventListener('resize',resizeStage);
const BUBBLE_ROWS=["1234567890-=","QWERTYUIOP[]","ASDFGHJKL;'","ZXCVBNM,./"];
function bubbleOrigin(label){
  const t=String(label==null?"":label).trim().toUpperCase();
  if(isSpaceLabel(t))return {x:246,y:282};
  for(let r=0;r<BUBBLE_ROWS.length;r++){
    const row=BUBBLE_ROWS[r],idx=row.indexOf(t);
    if(idx>=0){
      const left=[104,112,118,124][r],width=[276,268,258,244][r];
      return {x:left+width*(idx+.5)/row.length,y:250+r*8.4};
    }
  }
  if(t.length===1){const code=t.charCodeAt(0);return {x:132+(code*37)%228,y:254+(code*17)%23}}
  return {x:246,y:256};
}
const LATIN_TO_RU={A:"Ф",B:"И",C:"С",D:"В",E:"У",F:"А",G:"П",H:"Р",I:"Ш",J:"О",K:"Л",L:"Д",M:"Ь",N:"Т",O:"Щ",P:"З",Q:"Й",R:"К",S:"Ы",T:"Е",U:"Г",V:"М",W:"Ц",X:"Ч",Y:"Н",Z:"Я"};
function isSpaceLabel(label){return ["␣","SPACE"," ","—","_"].includes(String(label||"").toUpperCase())}
function findKey(label){
  const raw=String(label==null?"":label).trim(),t=raw.toUpperCase();
  if(isSpaceLabel(t))return {id:24,k:keys.get(24),side:1};
  for(const [id,k] of keys)if(k.label.toUpperCase()===t)return {id,k,side:k.x<246?-1:1};
  const ru=LATIN_TO_RU[t[0]]||t[0];
  for(const [id,k] of keys)if(k.label.toUpperCase()===ru)return {id,k,side:k.x<246?-1:1};
  const o=bubbleOrigin(label);let best=null,bd=Infinity;
  for(const [id,k] of keys){
    const d=(k.x-o.x)**2+(k.y-o.y)**2;
    if(d<bd){bd=d;best={id,k,side:k.x<246?-1:1}}
  }
  return best;
}
function addShake(t){S.shakeTimes.push(t);if(S.shakeTimes.length>8)S.shakeTimes.shift()}
function shakeAt(t){
  let sum=0;
  for(const ts of S.shakeTimes){
    const dt=t-ts;
    if(dt>=0&&dt<1.4)sum+=Math.sin(dt*23)*Math.exp(-dt*4.2);
  }
  S.shakeTimes=S.shakeTimes.filter(ts=>t-ts<1.4);
  return sum;
}
function basePose(t){
  const breath=Math.sin(t*2.35);
  return {breath,weight:breath*.8,roll:0,lean:breath*.9,hip:0,tail:Math.sin(t*2)*4,
    gaze:0,extend:0,mx:0,my:0,click:false,hit:null,side:0,left:[197,235],right:[296,235],
    propShake:0,pet:t<S.petUntil};
}
function poseState(t){
  const p=basePose(t);
  const gx=Math.max(-3,Math.min(3,S.gaze[0])),gy=Math.max(-3,Math.min(3,S.gaze[1]));
  p.gaze+=gx;p.roll+=gx*.012;p.lean+=gy*.45;
  if(p.pet){p.roll+=.07*Math.sin(t*3.5);p.lean+=1.8*Math.sin(t*2.6);p.tail+=6*Math.sin(t*4)}
  // Continuous mouse hold: reach once, keep paw on the mouse through clicks, then release.
  if(S.mouseHeld&&t>=S.mouseHoldUntil){S.mouseHeld=false;S.mouseReleaseStart=t}
  let mr=0;
  if(S.mouseHeld)mr=ease((t-S.mouseStart)/.36);
  else{const dt=t-S.mouseReleaseStart;if(dt>=0&&dt<.45)mr=1-ease(dt/.45)}
  S.mouseReach=mr;
  if(mr>.001){
    const step=ease(Math.min(1,mr/.3))*ease(Math.min(1,(1-mr)/.3));
    p.right=[296-25*step,235-9*Math.sin(Math.PI*step)];
    const press=t<S.mousePressUntil&&t>=S.mousePressStart;
    const pulse=press?Math.sin(Math.PI*Math.max(0,Math.min(1,(t-S.mousePressStart)/.2))):0;
    p.mx=3*pulse;p.my=-4*pulse;p.click=pulse>.3;
    p.weight+=5*Math.min(1,mr/.2)-57*mr+p.mx*.4;
    p.lean+=17*mr+p.my*.46;
    p.extend=-mr;p.roll+=-.27*mr;
    p.gaze+=-5*mr;p.tail+=12*mr;
    p.left=[mix(197,mouse.x+9+p.mx,mr),mix(235,mouse.y+15+p.my+(p.click?2:0),mr)-Math.sin(Math.PI*mr)*16];
    if(mr>.98)p.side=-1;
  }
  if(S.mode==="type"&&S.target){
    const beat=(t-S.start)/.56,f=Math.max(0,Math.min(1,beat));
    const {side,k,id}=S.target;
    const reach=ease((f-.12)/.37)*(1-ease((f-.65)/.31)),press=f>=.5&&f<=.63;
    const prepare=ease(f/.12)*(1-ease((f-.12)/.19));
    const trunk=ease((f-.09)/.37)*(1-ease((f-.65)/.35));
    const distance=Math.hypot(k.x-246-side*45,k.y-186);
    p.weight+=trunk*(k.x-246-side*45)*.28-side*prepare*3;
    p.lean+=trunk*Math.max(3,(distance-66)*.6);
    p.extend=side*trunk*.35;
    p.roll+=side*trunk*.15;p.tail-=side*trunk*6;p.gaze+=side*ease(f/.2)*(1-ease((f-.7)/.3))*2;
    const paw=side<0?"left":"right";
    p[paw]=[mix(p[paw][0],k.x,reach),mix(p[paw][1],k.y,reach)-Math.sin(Math.PI*reach)*15+(press?2:0)];
    if(press&&S.showKeys){p.hit=id;p.side=side}
    if(beat>=1.05)S.mode="idle";
  }
  p.propShake=shakeAt(t);
  return p;
}
function drawHeart(c,x,y,size,alpha){
  c.save();c.globalAlpha=alpha;c.fillStyle="#e86f85";c.font=size+"px serif";c.textAlign="center";c.textBaseline="middle";
  c.fillText("♥",x,y);c.restore();
}
function overlay(p,t){
  const c=stageCtx,K=window.STAGE_K||2;
  c.save();c.setTransform(K,0,0,K,0,0);
  if(p.pet){
    const left=Math.max(0,Math.min(1,(S.petUntil-t)/.8));
    for(let i=0;i<4;i++){
      const ph=(t*1.1+i*.25)%1;
      drawHeart(c,315+i*24+Math.sin(t*2+i)*8,120-ph*65+Math.sin(t*3+i)*3,13+i*2.5,left*(1-ph*.7));
    }
  }
  if(S.showKeys){
    S.bubbles=S.bubbles.filter(b=>t-b.time<1.2);
    for(const b of S.bubbles){
      const age=t-b.time,alpha=Math.max(0,1-age/1.2),y=b.y-age*62-12;
      c.globalAlpha=alpha;c.fillStyle="#f3f4ed";
      c.beginPath();c.roundRect(b.x-12,y-11,24,22,4);c.fill();
      c.fillStyle="#222222";c.font="bold 11px system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";
      c.fillText(b.text,b.x,y+1);
    }
  }else S.bubbles.length=0;
  c.restore();
}
function paintStage(){
  const p=poseState(S.time);
  solve(p);
  const draw=renderers[S.style]||renderers.ink;
  draw(p,S.time);
  overlay(p,S.time);
  S.frames++;
  S.dirty=false;
}
function loop(now){
  if(!S.active){S.raf=0;return}
  S.raf=requestAnimationFrame(loop);
  if(!S.prev)S.prev=now;
  const dt=Math.min((now-S.prev)/1000,.05);S.prev=now;S.time+=dt;
  const activeNow=S.mode==="type"||S.mouseHeld||S.shakeTimes.length>0||S.bubbles.length>0||
    S.time<S.petUntil||S.dirty||S.time<S.gazeHoldUntil;
  const targetFps=activeNow?S.fps:Math.min(S.fps,16);
  const minFrame=1000/Math.max(1,targetFps);
  if(now-S.lastDraw>=minFrame-2||S.dirty){S.lastDraw=now;paintStage()}
}
function setActive(value){
  value=!!value;
  if(S.active===value&&(value?S.raf:!S.raf))return;
  S.active=value;S.prev=0;
  if(value){if(!S.raf)S.raf=requestAnimationFrame(loop)}
  else{
    if(S.raf)cancelAnimationFrame(S.raf);
    S.raf=0;
    clearTyping();
    paintStage();
  }
}
function clearTyping(){
  S.mode="idle";
  S.target=null;
  S.bubbles.length=0;
  S.shakeTimes.length=0;
}
function setShowKeys(value){
  if(S.showKeys&&!value)clearTyping();
  S.showKeys=!!value;
}
const PetStage={
  applySettings(cfg){
    if(!cfg)return;
    if(cfg.style)S.style=cfg.style;
    if(cfg.coat)CatTheme.set("coat",cfg.coat);
    if(cfg.eyes)CatTheme.set("eyes",cfg.eyes);
    if(cfg.keyboard)CatTheme.set("keyboard",cfg.keyboard);
    if(cfg.mouseColor)CatTheme.set("mouse",cfg.mouseColor);
    if(cfg.accessory)CatTheme.set("accessory",cfg.accessory);
    if(cfg.prop)CatTheme.set("prop",cfg.prop);
    if(cfg.showKeys!==undefined)setShowKeys(cfg.showKeys);
    if(cfg.profile)S.fps=cfg.profile==="Eco"?20:cfg.profile==="Smooth"?40:30;
    S.dirty=true;
    if(!S.active||!S.raf)setTimeout(()=>{if(!S.raf)paintStage()},0);
  },
  press(label,side){
    const showKey=S.showKeys&&label!==null;
    const found=findKey(showKey?label:(side<0?"F":"J"));if(!found)return;
    if(S.mouseHeld){S.mouseHeld=false;S.mouseReleaseStart=S.time}
    S.mode="type";S.start=S.time;S.target=found;
    if(showKey&&isSpaceLabel(label))addShake(S.time);
    if(showKey){
      const text=isSpaceLabel(label)?"␣":String(label||"").slice(0,2),origin=bubbleOrigin(label);
      S.bubbles.push({text,x:origin.x,y:origin.y,time:S.time});
      if(S.bubbles.length>10)S.bubbles.shift();
    }
    if(!S.raf)paintStage();
  },
  mouse(button){
    if(!S.mouseHeld){S.mouseHeld=true;S.mouseStart=S.time}
    S.mouseHoldUntil=S.time+1.35;
    S.mousePressStart=S.time;S.mousePressUntil=S.time+.22;
    addShake(S.time);
    if(!S.raf)paintStage();
  },
  mouseActivity(){if(S.mouseHeld)S.mouseHoldUntil=S.time+1.1},
  pet(){S.petUntil=S.time+2.5;if(!S.raf)paintStage()},
  setGaze(x,y){
    x=Number(x)||0;y=Number(y)||0;
    if(S.gaze[0]!==x||S.gaze[1]!==y){S.gaze=[x,y];S.gazeHoldUntil=S.time+.45;S.dirty=true}
  },
  setActive(value){setActive(value)},
  redraw(){paintStage()},
  getFrames(){return S.frames},
  setProfile(profile){S.fps=profile==="Eco"?20:profile==="Smooth"?40:30},
  setShowKeys(v){setShowKeys(v)}
};
window.addEventListener("error",()=>{window.__petFailed=true});
window.PetStage=PetStage;
resizeStage();
paintStage();
window.__petReady=true;
S.prev=performance.now();S.raf=requestAnimationFrame(loop);
