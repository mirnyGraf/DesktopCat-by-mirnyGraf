"use strict";
function drawAccessory(c,p,style){
  const accessory=CatTheme.state.accessory;
  if(!accessory||accessory==="none")return;
  if(style==="pixel"){
    const round=Math.round;
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
    const ell=(cx,cy,rx,ry,color)=>{
      for(let i=-ry;i<=ry;i++){
        const r=round(rx*Math.sqrt(Math.max(0,1-(i/(ry+.3))**2)));
        box(cx-r,cy+i,2*r+1,1,color);
      }
    };
    if(accessory==="flower"){
      const hx=round((246+p.weight)/2.5),hy=round((127+p.lean*.86+p.breath*.8)/2.5),fx=hx+17,fy=hy-12;
      for(const [dx,dy] of [[-3,-1],[0,-4],[3,-1],[-2,2],[2,2]]){
        ell(fx+dx,fy+dy,2,2,"#6d2d45");
        ell(fx+dx,fy+dy,1,1,"#ff9fb4");
        box(fx+dx-1,fy+dy-1,1,1,"#ffd0da");
      }
      ell(fx,fy,2,2,"#6d2d45");ell(fx,fy,1,1,"#ffd05a");box(fx-1,fy,1,1,"#fff1b7");
      return;
    }
    const cx=round((246+p.weight*.95)/2.5),cy=round((185+p.lean*.55+p.breath*.4)/2.5);
    if(accessory==="bow"){
      ell(cx-6,cy,6,4,"#3a1a2a");ell(cx+6,cy,6,4,"#3a1a2a");
      ell(cx-6,cy,5,3,"#d94b58");ell(cx+6,cy,5,3,"#d94b58");
      ell(cx-6,cy+1,4,2,"#9b3045");ell(cx+6,cy+1,4,2,"#9b3045");
      box(cx-9,cy-1,3,1,"#ff8f93");box(cx+7,cy-1,3,1,"#ff8f93");
      ell(cx,cy,3,4,"#3a1a2a");ell(cx,cy,2,3,"#d94b58");box(cx-1,cy-2,1,2,"#ff8f93");
    }else if(accessory==="collar"){
      for(let i=-8;i<=8;i++){
        const yy=cy+round((i*i)/26);
        box(cx+i*2,yy,2,4,"#1d5968");
        box(cx+i*2,yy+1,2,2,(i+8)%4===0?"#72cbd0":"#2c8d9f");
      }
      ell(cx,cy+6,4,5,"#1d5968");ell(cx,cy+6,3,4,"#f3c04f");
      box(cx-1,cy+4,1,1,"#fff0a6");box(cx-2,cy+7,4,1,"#8a5a1e");box(cx,cy+9,1,1,"#8a5a1e");
    }
    return;
  }
  const inkStyle=style==="ink";
  const outline=inkStyle?"#2b211c":"#4d2d32";
  c.save();
  c.lineCap="round";c.lineJoin="round";
  const fillStroke=(d,fill,width=2.2)=>{
    const path=new Path2D(d);
    c.fillStyle=fill;c.fill(path);
    c.strokeStyle=outline;c.lineWidth=width;c.stroke(path);
  };
  if(accessory==="flower"){
    c.translate((inkStyle?246:278.5)+p.weight,127+p.lean*.86+p.breath*.8);
    c.rotate(p.roll*.56);
    const fx=39,fy=-37;
    const petal=inkStyle?"#d58d95":"#ff9fb4",petalHi=inkStyle?"#f0bcc0":"#ffd0da",center=inkStyle?"#e2b45c":"#ffd05a";
    for(let i=0;i<5;i++){
      const a=-Math.PI/2+i*Math.PI*2/5,px=fx+Math.cos(a)*7.2,py=fy+Math.sin(a)*7.2;
      c.save();c.translate(px,py);c.rotate(a+Math.PI/2);
      c.beginPath();c.ellipse(0,0,6.2,8,0,0,Math.PI*2);
      c.fillStyle=petal;c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
      c.beginPath();c.ellipse(-1.4,-1.2,2.3,3.4,0,0,Math.PI*2);c.fillStyle=petalHi;c.globalAlpha=.7;c.fill();c.globalAlpha=1;
      c.restore();
    }
    c.beginPath();c.arc(fx,fy,5.4,0,Math.PI*2);c.fillStyle=center;c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
    c.beginPath();c.arc(fx-1.6,fy-1.6,1.6,0,Math.PI*2);c.fillStyle=inkStyle?"#ffe3a0":"#fff1b7";c.fill();
    c.restore();return;
  }
  c.translate((inkStyle?246:278.5)+p.weight*.95,187+p.lean*.55+p.breath*.4);
  c.rotate(p.roll*.45);
  if(accessory==="bow"){
    const main=inkStyle?"#a53d36":"#ed5d72",hi=inkStyle?"#d76b5b":"#ff9ca6",dark=inkStyle?"#6e2929":"#bd3c55";
    const left="M-2 0 C-13 -20 -38 -23 -42 -4 C-45 14 -23 21 -2 5Z";
    const right="M2 0 C13 -20 38 -23 42 -4 C45 14 23 21 2 5Z";
    fillStroke(left,main);fillStroke(right,main);
    c.strokeStyle=hi;c.lineWidth=2.2;c.beginPath();c.moveTo(-9,-3);c.quadraticCurveTo(-24,-11,-35,-5);c.moveTo(9,-3);c.quadraticCurveTo(24,-11,35,-5);c.stroke();
    c.strokeStyle=dark;c.lineWidth=1.6;c.beginPath();c.moveTo(-9,4);c.quadraticCurveTo(-22,10,-33,8);c.moveTo(9,4);c.quadraticCurveTo(22,10,33,8);c.stroke();
    c.beginPath();c.ellipse(0,0,8.5,10.5,0,0,Math.PI*2);c.fillStyle=main;c.fill();c.strokeStyle=outline;c.lineWidth=2.2;c.stroke();
    c.strokeStyle=hi;c.lineWidth=1.6;c.beginPath();c.moveTo(-3,-5);c.quadraticCurveTo(0,-7,3,-5);c.stroke();
  }else if(accessory==="collar"){
    const main=inkStyle?"#3f7e80":"#2c8d9f",hi=inkStyle?"#93bfb6":"#72cbd0",gold=inkStyle?"#e0b45e":"#f3c04f",goldDark=inkStyle?"#7a5427":"#9a6a24",goldHi=inkStyle?"#ffe2a0":"#fff0a6";
    const band="M-40 -6 Q0 12 40 -6";
    c.strokeStyle=outline;c.lineWidth=9.5;c.stroke(new Path2D(band));
    c.strokeStyle=main;c.lineWidth=6;c.stroke(new Path2D(band));
    c.strokeStyle=hi;c.lineWidth=1.5;c.beginPath();c.moveTo(-33,-3.5);c.quadraticCurveTo(0,10,33,-3.5);c.stroke();
    const by=10;
    c.beginPath();c.arc(0,by,8,0,Math.PI*2);c.fillStyle=gold;c.fill();c.strokeStyle=outline;c.lineWidth=2.1;c.stroke();
    c.beginPath();c.arc(-2.2,by-2.4,2.3,0,Math.PI*2);c.fillStyle=goldHi;c.fill();
    c.strokeStyle=goldDark;c.lineWidth=1.8;c.beginPath();c.moveTo(-4.2,by+2.3);c.lineTo(4.2,by+2.3);c.stroke();
    c.beginPath();c.arc(0,by+4.4,1.55,0,Math.PI*2);c.fillStyle=goldDark;c.fill();
  }
  c.restore();
}
