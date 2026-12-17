function pixel(canvas){
  const c=canvas.getContext("2d"),round=Math.round;
  let ink,brown,rust,red,orange,gold,cream,white,shade,earDark,earLight,earGlint,
    eyeDark,eyeShade,eyeIris,eyeShine,eyeGlint,nose,noseLight;
  function applyPalette(){
    const c=CatTheme.pixelPalette();
    ink=c.ink;brown=c.brown;rust=c.rust;red=c.red;orange=c.orange;gold=c.gold;cream=c.cream;
    white=c.white;shade=c.shade;earDark=c.earDark;earLight=c.earLight;earGlint=c.earGlint;
    eyeDark=c.eyeDark;eyeShade=c.eyeShade;eyeIris=c.eyeIris;eyeShine=c.eyeShine;eyeGlint=c.eyeGlint;
    nose=c.nose;noseLight=c.noseLight;
  }
  applyPalette();
  CatTheme.subscribe(applyPalette);
  // One grid cell is 2.5 scene units, or five backing pixels.
  function box(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function ell(x,y,w,h,color){
    for(let i=-h;i<=h;i++){
      const r=round(w*Math.sqrt(1-(i/(h+.35))**2));
      box(x-r,y+i,2*r+1,1,color);
    }
  }
  function stripe(x,y,dx,dy,color,width=1){
    const n=Math.max(Math.abs(dx),Math.abs(dy),1);
    for(let i=0;i<=n;i++)box(x+i*dx/n,y+i*dy/n,width,width,color);
  }
  const isTortie=()=>CatTheme.state.coat==="tortie";
  const patchDark="#393438",patchCream="#fff0d6";
  function tail(p){
    const swing=round(p.tail*.36),tortie=isTortie();
    for(const border of [true,false]){
      for(let i=0;i<=80;i++){
        const u=i/80,a=u*3.86-1.8;
        const x=126+u*27+Math.cos(a)*16,y=82-Math.sin(a)*10-u*8+swing*u;
        if(border)ell(x,y,6,6,ink);
        else{
          const tip=i>71,band=!tortie&&i%19<6;
          const dark=tortie&&((i>=25&&i<=39)||(i>=53&&i<=66));
          ell(x,y,5,5,dark?"#2d292e":tip?shade:band?brown:rust);
          ell(x,y-1,4,4,dark?patchDark:tip?cream:band?rust:orange);
          if(!dark&&(!band||tip))box(x-1,y-4,2,1,tip?white:gold);
        }
      }
    }
  }
  function body(p){
    tail(p);
    const x=98+round(p.hip/2.5);
    ell(x,78,32,17,ink);ell(x,78,31,16,red);
    ell(x-5,75,25,12,orange);
    if(isTortie()){
      ell(x-23,75,6,6,patchDark);
      ell(x-18,72,5,4,patchDark);
      ell(x+22,76,6,4,patchCream);
    }else{
      stripe(x-22,71,7,-4,gold);
      stripe(x+14,69,7,3,rust,2);
    }
    for(const s of [-1,1]){
      const thigh=x+s*26;
      ell(thigh,83,11,12,ink);ell(thigh,83,10,11,rust);
      ell(thigh-1,81,8,8,red);
      stripe(thigh-6,79,4,-4,orange,2);
      for(let j=0;j<3;j++)stripe(thigh+s*4,75+j*4,s*3,2,brown,2);
      const paw=98+s*29;
      ell(paw,92,8,4,ink);ell(paw,92,7,3,shade);
      ell(paw-1,91,5,2,cream);
      box(paw-4,90,3,1,white);
      for(const i of [-2,2])box(paw+i,92,1,2,brown);
    }
    // Back and flank stripes stay on the anchored torso; chest follows the shoulders.
    const chest=round((246+p.weight)/2.5);
    const y=round((186+p.lean)/2.5)+4;
    ell(round((chest+x)/2),y-6,23,14,red);
    ell(chest,y,24,15,brown);ell(chest,y-1,23,14,red);
    if(isTortie()){
      ell(chest+17,y-4,5,6,patchDark);
      ell(chest+14,y-7,5,4,patchDark);
    }
    ell(chest,y,13,13,shade);ell(chest,y-2,12,12,cream);
    ell(chest-2,y-4,8,9,white);
    stripe(chest-8,y+2,3,5,white,2);
    stripe(chest-4,y+6,3,4,white);
    stripe(chest+10,y+2,-3,5,shade);
  }
  function arm(p,s,end){
    const {sx,sy,ex,ey}=leg(p,s,end);
    const x=round(sx/2.5),y=round(sy/2.5);
    const arc=(a,b,e,f)=>round(mix(a,b,f)+4*f*(1-f)*(e/2.5-(a+b)/2));
    const tx=round(end[0]/2.5),ty=round(end[1]/2.5);
    const n=Math.max(12,Math.abs(ty-y)*2,Math.abs(tx-x)*2);
    // Sweep a tapered foreleg along a curved centre line, then shade its interior.
    for(const border of [true,false]){
      for(let j=0;j<=n;j++){
        const f=j/n,dx=arc(x,tx,ex,f),dy=arc(y,ty,ey,f);
        const r=round(6-2*f);
        if(border)ell(dx,dy,r+1,r+1,ink);
        else{
          ell(dx,dy,r,r,rust);
          ell(dx,dy-1,r-1,r-1,red);
          ell(dx-1,dy-1,r-2,r-2,orange);
          if(f>.15&&f<.45)box(dx-2,dy-r+2,2,1,gold);
        }
      }
    }
    if(ty-y>9){
      for(const f of [.28,.5]){
        const a=arc(x,tx,ex,f);
        stripe(a-4,arc(y,ty,ey,f),6,1,brown,2);
      }
    }
    const h=p.side===s?4:5;
    ell(tx,ty,6,h,ink);ell(tx,ty,5,h-1,shade);
    ell(tx-1,ty-1,4,h-2,cream);
    box(tx-3,ty-2,3,1,white);
    for(const i of [-2,2])box(tx+i,ty+1,1,h-3,brown);
  }
  function head(p,t){
    const x=round((246+p.weight)/2.5),y=round((127+p.lean*.86+p.breath*.8)/2.5);
    const blink=Math.abs((t+1.6)%4.7-.15),b=Math.min(1,blink/.145),open=p.pet?0:b*b*(3-2*b);
    for(const s of [-1,1]){
      const tipY=y-38+round(p.roll*5),baseY=y-17;
      for(let row=tipY;row<=baseY;row++){
        const f=(row-tipY)/(baseY-tipY);
        const inner=x+s*round(mix(25,5,f));
        const outer=x+s*round(mix(25,24,f));
        const left=Math.min(inner,outer),width=Math.abs(outer-inner)+1;
        box(left,row,width,1,ink);
        if(f>=.12&&width>=4)box(left+1,row,width-2,1,f<.26?red:orange);
        if(f>=.32&&f<=.88&&width>=7){
          const inset=round(width*.27);
          box(left+inset,row,width-2*inset,1,f<.48?earDark:earLight);
          if(f>=.43&&f<.72){
            const glint=s<0?left+width-inset-1:left+inset;
            box(glint,row,1,1,earGlint);
          }
        }
      }
    }
    ell(x,y-2,29,23,ink);ell(x,y+3,31,19,ink);
    ell(x,y-2,28,22,orange);ell(x,y+3,30,18,red);
    ell(x-1,y-5,26,18,orange);
    ell(x-5,y-12,18,8,gold);
    stripe(x-20,y-12,5,-4,cream);
    stripe(x-18,y-8,3,-2,gold,2);
    const tortie=isTortie();
    if(tortie){
      ell(x+14,y-14,8,6,patchDark);
      ell(x+20,y-10,5,5,patchDark);
      ell(x-8,y-17,5,5,patchCream);
      box(x-11,y-15,9,3,patchCream);
    }
    for(const s of [-1,1]){
      if(!tortie){
        for(let j=0;j<3;j++)stripe(x+s*(27-j),y-4+j*5,-s*6,2,rust,2);
        stripe(x+s*12,y-19,-s*5,7,rust,2);
        stripe(x+s*6,y-22,-s*3,9,brown,2);
      }
      const ex=x+s*13,ey=y-3;
      stripe(ex-4,ey-8,6,-1,brown);
      if(open<.10){
        // A single soft eyelid curve keeps the blink symmetrical.
        stripe(ex-6,ey,11,1,ink,2);
        box(ex-7,ey,2,1,ink);box(ex+5,ey+2,2,1,ink);
      }else{
        const h=Math.max(1,round(6*open)),g=round(p.gaze*.55);
        ell(ex,ey,7,h+1,ink);
        ell(ex,ey,6,h,open>.55?eyeShade:eyeDark);
        ell(ex,ey+(open>.55?1:0),5,Math.max(1,h-1),eyeIris);
        box(ex+g-1,ey-Math.max(1,h-2),2,Math.max(2,2*h-2),ink);
        box(ex-3,ey-Math.max(1,h-3),2,Math.min(2,Math.max(1,h-1)),white);
        if(open>.7)box(ex-2,ey+1,1,1,eyeShine);
        if(open>.7)box(ex+Math.min(4,g+2),ey+h-2,1,1,eyeGlint);
      }
      ell(x+s*17,y+9,9,5,s<0?gold:orange);
      ell(x+s*7,y+11,10,6,shade);
      ell(x+s*7-1,y+10,9,5,cream);
      ell(x+s*6-1,y+9,6,3,white);
    }
    for(const s of [-1,1]){
      stripe(x+s*14,y+10,s*19,-3,cream);
      stripe(x+s*15,y+12,s*19,2,cream);
      stripe(x+s*14,y+14,s*15,4,shade);
      box(x+s*10,y+10,1,1,rust);
      box(x+s*12,y+12,1,1,rust);
      box(x+s*8,y+12,1,1,shade);
    }
    ell(x,y+7,3,2,ink);
    box(x-2,y+6,4,1,nose);
    box(x-1,y+6,1,1,noseLight);
    box(x,y+9,1,3,ink);
    for(const s of [-1,1])stripe(x,y+11,s*4,2,brown);
  }
  return function draw(p,t){
    const K=window.STAGE_K||2,PIX=2.5*K;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
    c.setTransform(PIX,0,0,PIX,0,0);
    c.translate(13,0);body(p);drawProp(c,p,"pixel",t);
    c.save();c.setTransform(K,0,0,K,32.5*K,0);peripherals(c,p,"pixel");c.restore();
    arm(p,-1,p.left);arm(p,1,p.right);head(p,t);drawAccessory(c,p,"pixel");
  };
}
