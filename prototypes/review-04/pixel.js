function pixel(canvas){
  const c=canvas.getContext("2d"),round=Math.round;
  const ink="#281b29",brown="#743522",rust="#ad4e27",red="#d97030",orange="#ef9442",
    gold="#ffbb5c",cream="#ffdf9d",white="#fff2cf",shade="#d79765";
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
  function tail(p){
    const swing=round(p.tail*.36);
    for(const border of [true,false]){
      for(let i=0;i<=80;i++){
        const u=i/80,a=u*3.86-1.8;
        const x=126+u*27+Math.cos(a)*16,y=82-Math.sin(a)*10-u*8+swing*u;
        const color=i>71?cream:i%19<6?brown:orange;
        ell(x,y,border?6:5,border?6:5,border?ink:color);
        if(!border)box(x,y-4,2,1,color===orange?gold:color);
      }
    }
  }
  function body(p){
    tail(p);
    const x=98+round(p.hip/2.5),y=78+round(p.lean*.18);
    ell(x,78,32,17,ink);ell(x,78,31,16,red);
    for(const s of [-1,1]){
      const thigh=x+s*26;
      ell(thigh,83,11,12,ink);ell(thigh,83,10,11,rust);
      ell(thigh,81,9,9,orange);
      for(let j=0;j<3;j++)stripe(thigh+s*5,74+j*4,s*3,2,brown,2);
      ell(98+s*29,92,8,4,ink);ell(98+s*29,92,7,3,shade);
      ell(98+s*29,91,6,2,cream);
      for(const i of [-2,2])box(98+s*29+i,92,1,3,rust);
    }
    const chest=98+round(p.weight*.38);
    ell(round((chest+x)/2),y-6,23,14,red);
    ell(chest,y,24,15,brown);ell(chest,y-1,23,14,red);
    ell(chest,y,13,13,shade);ell(chest,y-2,12,12,cream);
    ell(chest,y-3,9,9,white);
    for(const s of [-1,1]){
      stripe(chest+s*10,y+3,-s*3,5,cream,2);
      stripe(chest+s*8,y+3,-s*2,3,white,2);
    }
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
          ell(dx-1,dy-1,r-1,r-1,orange);
          if(f<.6)box(dx-r+1,dy-1,2,2,gold);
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
    ell(tx,ty,6,h,ink);ell(tx,ty,5,h-1,shade);ell(tx,ty-1,5,h-2,white);
    for(const i of [-2,2])box(tx+i,ty+1,1,h-1,brown);
  }
  function head(p,t){
    const x=round((246+p.weight)/2.5),y=round((127+p.lean*.86+p.breath*.8)/2.5);
    const blink=Math.abs((t+1.6)%4.7-.15);
    for(const s of [-1,1]){
      const tip=y-34+round(s*p.roll*12);
      for(let i=0;i<24;i++){
        const w=2+round(i*.65),left=x+s*(25-round(i*.24))-w;
        box(left,tip+i,w*2+1,1,ink);
        if(i>1)box(left+1,tip+i,w*2-1,1,gold);
        if(i>5)box(left+4,tip+i,w*2-7,1,i<11?"#bb5250":"#ee9075");
      }
    }
    ell(x,y-2,29,23,ink);ell(x,y+3,31,19,ink);
    ell(x,y-2,28,22,orange);ell(x,y+3,30,18,red);
    ell(x,y-3,27,20,orange);ell(x-2,y-9,23,12,gold);
    ell(x,y-6,23,12,orange);
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        stripe(x+s*27,y-4+j*5,-s*6,2,rust,2);
        stripe(x+s*28,y+j*4,s*3,1,red,2);
      }
      stripe(x+s*11,y-21,-s*4,7,rust,2);
      stripe(x+s*6,y-22,-s*3,9,brown,2);
      const ex=x+s*12,ey=y-2+round(s*p.roll*7);
      stripe(ex-4,ey-8,6,-1,brown);
      if(blink<.07)box(ex-6,ey,13,2,ink);
      else{
        const h=blink<.15?3:6,g=round(p.gaze*.55);
        ell(ex,ey,7,h,ink);ell(ex,ey,6,h-1,"#517151");
        ell(ex,ey+1,5,h-2,"#bace61");
        ell(ex+g,ey,3,h-1,ink);
        box(ex+g-2,ey-2,2,2,"#fffdf3");box(ex+g+2,ey+1,1,1,white);
        box(ex+3,ey+h-3,2,1,"#fff491");
      }
      ell(x+s*17,y+10,9,5,gold);
      ell(x+s*7,y+11,10,6,cream);
      ell(x+s*6,y+10,8,5,white);
      stripe(x+s*13,y+10,s*21,-3,cream);
      stripe(x+s*14,y+12,s*21,2,cream);
      stripe(x+s*12,y+14,s*17,5,cream);
      box(x+s*10,y+9,1,1,rust);box(x+s*8,y+11,1,1,rust);
    }
    ell(x,y+7,3,2,ink);box(x-2,y+6,5,2,"#e58072");
    box(x,y+9,1,3,ink);
    for(const s of [-1,1])stripe(x,y+11,s*4,2,brown);
  }
  return function draw(p,t){
    c.setTransform(5,0,0,5,0,0);c.clearRect(0,0,224,155);
    c.translate(13,0);body(p);
    c.save();c.setTransform(2,0,0,2,65,0);peripherals(c,p,"pixel");c.restore();
    arm(p,-1,p.left);arm(p,1,p.right);head(p,t);
  };
}
