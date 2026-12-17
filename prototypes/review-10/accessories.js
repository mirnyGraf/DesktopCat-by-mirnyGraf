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
    if(accessory==="flower"||accessory==="snowflake"){
      const hx=round((246+p.weight)/2.5),hy=round((127+p.lean*.86+p.breath*.8)/2.5),fx=hx+17,fy=hy-12;
      if(accessory==="flower"){
        const tone=CatTheme.eyeTone("pixel");
        for(const [dx,dy] of [[-3,-1],[0,-4],[3,-1],[-2,2],[2,2]]){
          ell(fx+dx,fy+dy,2,2,tone.outline);
          ell(fx+dx,fy+dy,1,1,tone.main);
          box(fx+dx-1,fy+dy-1,1,1,tone.mid);
        }
        ell(fx,fy,2,2,tone.outline);ell(fx,fy,1,1,tone.light);box(fx-1,fy,1,1,"#ffffff");
      }else{
        for(let i=-4;i<=4;i++){
          const col=Math.abs(i)===4?"#2c7698":"#bff3ff";
          box(fx+i,fy,1,1,col);box(fx,fy+i,1,1,col);
          if(Math.abs(i)<=3){box(fx+i,fy+i,1,1,i===0?"#ffffff":"#7ed3ec");box(fx+i,fy-i,1,1,"#7ed3ec")}
        }
        for(const [dx,dy] of [[-3,-1],[-3,1],[3,-1],[3,1],[-1,-3],[1,-3],[-1,3],[1,3]])box(fx+dx,fy+dy,1,1,"#e9fbff");
        ell(fx,fy,1,1,"#ffffff");
      }
      return;
    }
    if(accessory==="hat"){
      const hx=round((246+p.weight)/2.5),hy=round((127+p.lean*.86+p.breath*.8)/2.5);
      const red="#d64551",dark="#9e2a3c",hi="#ff99a0",outline="#3a1a2a",white="#fff8ea",trimShade="#d9c8bd";
      // Stepped red cap leaning to the right.
      for(let i=0;i<=10;i++){
        const left=hx-10+round(i*i*.14),width=Math.max(3,20-i*2),y=hy-30-i;
        box(left-1,y,width+2,1,outline);
        box(left,y,width,1,red);
        if(i<4)box(left+1,y,Math.max(1,width-3),1,hi);
        if(i>6)box(left+width-2,y,2,1,dark);
      }
      // White brim across the crown.
      box(hx-13,hy-30,26,5,outline);box(hx-12,hy-29,24,3,white);
      box(hx-12,hy-27,24,1,trimShade);box(hx-10,hy-26,2,1,white);box(hx+7,hy-26,2,1,white);
      // Pom-pom at the drooping tip.
      ell(hx+4,hy-40,3,3,outline);ell(hx+4,hy-40,2,2,white);box(hx+3,hy-41,1,1,"#ffffff");
      return;
    }
    const cx=round((246+p.weight*.95)/2.5),cy=round((185+p.lean*.55+p.breath*.4)/2.5);
    if(accessory==="bow"){
      const tone=CatTheme.eyeTone("pixel");
      ell(cx-6,cy,6,4,tone.outline);ell(cx+6,cy,6,4,tone.outline);
      ell(cx-6,cy,5,3,tone.main);ell(cx+6,cy,5,3,tone.main);
      ell(cx-6,cy+1,4,2,tone.dark);ell(cx+6,cy+1,4,2,tone.dark);
      box(cx-9,cy-1,3,1,tone.mid);box(cx+7,cy-1,3,1,tone.mid);
      ell(cx,cy,3,4,tone.outline);ell(cx,cy,2,3,tone.main);box(cx-1,cy-2,1,2,tone.mid);
    }else if(accessory==="collar"){
      for(let i=-8;i<=8;i++){
        const yy=cy+round((i*i)/26);
        box(cx+i*2,yy,2,4,"#1d5968");
        box(cx+i*2,yy+1,2,2,(i+8)%4===0?"#72cbd0":"#2c8d9f");
      }
      ell(cx,cy+6,4,5,"#1d5968");ell(cx,cy+6,3,4,"#f3c04f");
      box(cx-1,cy+4,1,1,"#fff0a6");box(cx-2,cy+7,4,1,"#8a5a1e");box(cx,cy+9,1,1,"#8a5a1e");
    }else if(accessory==="scarf"){
      for(let i=-8;i<=8;i++){
        const yy=cy+round((i*i)/26),green=((i+8)%5)<2;
        box(cx+i*2,yy,2,5,"#223b33");
        box(cx+i*2,yy+1,2,3,green?"#3e8b5c":"#d64551");
        box(cx+i*2,yy+1,2,1,green?"#7bc08e":"#ff8e93");
      }
      const hx=cx+9;
      box(hx,cy+2,5,13,"#223b33");
      for(let j=0;j<4;j++)box(hx+1,cy+3+j*3,3,2,j%2?"#3e8b5c":"#d64551");
      for(const dx of [1,3,5])box(hx+dx,cy+14,1,2,"#f3c04f");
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
  if(accessory==="flower"||accessory==="snowflake"||accessory==="hat"){
    c.translate((inkStyle?246:278.5)+p.weight,127+p.lean*.86+p.breath*.8);
    c.rotate(p.roll*.56);
    if(accessory==="flower"){
      const fx=39,fy=-37,tone=CatTheme.eyeTone(style);
      const petal=tone.main,petalHi=tone.light,center=tone.pale;
      for(let i=0;i<5;i++){
        const a=-Math.PI/2+i*Math.PI*2/5,px=fx+Math.cos(a)*7.2,py=fy+Math.sin(a)*7.2;
        c.save();c.translate(px,py);c.rotate(a+Math.PI/2);
        c.beginPath();c.ellipse(0,0,6.2,8,0,0,Math.PI*2);
        c.fillStyle=petal;c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
        c.beginPath();c.ellipse(-1.4,-1.2,2.3,3.4,0,0,Math.PI*2);c.fillStyle=petalHi;c.globalAlpha=.75;c.fill();c.globalAlpha=1;
        c.restore();
      }
      c.beginPath();c.arc(fx,fy,5.4,0,Math.PI*2);c.fillStyle=center;c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
      c.beginPath();c.arc(fx-1.6,fy-1.6,1.6,0,Math.PI*2);c.fillStyle="#ffffff";c.globalAlpha=.8;c.fill();c.globalAlpha=1;
    }else if(accessory==="snowflake"){
      const fx=39,fy=-37,ice="#d9f7ff",blue="#69c9e8",deep=inkStyle?"#204454":"#294b5e";
      const ray=(a)=>{
        const dx=Math.cos(a),dy=Math.sin(a);
        const line=(r1,r2)=>{c.beginPath();c.moveTo(fx+dx*r1,fy+dy*r1);c.lineTo(fx+dx*r2,fy+dy*r2);c.stroke()};
        c.strokeStyle=deep;c.lineWidth=4.4;line(0,12.5);
        c.strokeStyle=blue;c.lineWidth=2.1;line(0,12.5);
        for(const off of [-.62,.62]){
          const bx=fx+dx*8.2,by=fy+dy*8.2,bx2=Math.cos(a+off)*4.8,by2=Math.sin(a+off)*4.8;
          c.strokeStyle=deep;c.lineWidth=3.2;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+bx2,by+by2);c.stroke();
          c.strokeStyle=ice;c.lineWidth=1.4;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+bx2,by+by2);c.stroke();
        }
        c.beginPath();c.arc(fx+dx*11.5,fy+dy*11.5,1.8,0,Math.PI*2);c.fillStyle=ice;c.fill();
      };
      for(let i=0;i<6;i++)ray(i*Math.PI/3);
      c.beginPath();c.arc(fx,fy,3.8,0,Math.PI*2);c.fillStyle=blue;c.fill();c.strokeStyle=deep;c.lineWidth=1.8;c.stroke();
      c.beginPath();c.arc(fx-1,fy-1,1.4,0,Math.PI*2);c.fillStyle="#ffffff";c.fill();
    }else if(accessory==="hat"){
      const red=inkStyle?"#c73f4a":"#e24b57",hi=inkStyle?"#eb7a80":"#ff9ba3",dark=inkStyle?"#852735":"#ab2f45",trim=inkStyle?"#fff3dd":"#fff8ee",trimShade=inkStyle?"#d9c6b3":"#e6d4c9";
      const cone="M-35 -45 C-28 -69 -6 -84 15 -82 C34 -80 39 -62 48 -55 C55 -50 57 -42 50 -37 C38 -34 17 -34 -1 -36 C-14 -38 -27 -40 -35 -45Z";
      const conePath=new Path2D(cone);
      c.fillStyle=red;c.fill(conePath);c.strokeStyle=outline;c.lineWidth=2.3;c.stroke(conePath);
      c.strokeStyle=hi;c.lineWidth=3;c.beginPath();c.moveTo(-22,-48);c.bezierCurveTo(-16,-65,-3,-75,11,-77);c.stroke();
      c.strokeStyle=dark;c.lineWidth=1.8;c.beginPath();c.moveTo(30,-54);c.quadraticCurveTo(40,-48,46,-39);c.stroke();
      const band="M-40 -44 C-22 -50 20 -50 38 -43 C42 -38 41 -33 34 -31 C15 -25 -22 -26 -42 -33 C-46 -37 -44 -42 -40 -44Z";
      const bandPath=new Path2D(band);
      c.fillStyle=trim;c.fill(bandPath);c.strokeStyle=outline;c.lineWidth=2.2;c.stroke(bandPath);
      c.strokeStyle=trimShade;c.lineWidth=1.4;c.beginPath();c.moveTo(-35,-36);c.quadraticCurveTo(-10,-30,35,-36);c.stroke();
      c.fillStyle=trim;c.strokeStyle=outline;c.lineWidth=2.1;
      c.beginPath();c.arc(52,-40,8.5,0,Math.PI*2);c.fill();c.stroke();
      c.beginPath();c.arc(47,-45,2.7,0,Math.PI*2);c.fillStyle=inkStyle?"#ffffff":"#ffffff";c.fill();
    }
    c.restore();return;
  }
  c.translate((inkStyle?246:278.5)+p.weight*.95,187+p.lean*.55+p.breath*.4);
  c.rotate(p.roll*.45);
  if(accessory==="bow"){
    const tone=CatTheme.eyeTone(style),main=tone.main,hi=tone.light,dark=tone.dark;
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
  }else if(accessory==="scarf"){
    const main=inkStyle?"#c43f48":"#e24b57",green=inkStyle?"#3d7d5c":"#3e8b5c",gold=inkStyle?"#e0b45e":"#f3c04f",light=inkStyle?"#f3b8a6":"#ffd8b8";
    const band="M-40 -7 Q0 14 40 -7";
    c.strokeStyle=outline;c.lineWidth=14;c.stroke(new Path2D(band));
    c.strokeStyle=main;c.lineWidth=10;c.stroke(new Path2D(band));
    c.setLineDash([5.5,11]);c.strokeStyle=green;c.lineWidth=10;c.stroke(new Path2D(band));c.setLineDash([]);
    c.strokeStyle=outline;c.lineWidth=1.1;c.beginPath();c.moveTo(-34,-9);c.quadraticCurveTo(0,6,34,-9);c.stroke();
    c.save();c.translate(27,3);c.rotate(.28);
    c.beginPath();c.roundRect(-8,0,16,32,4);c.fillStyle=main;c.fill();c.strokeStyle=outline;c.lineWidth=2.2;c.stroke();
    c.save();c.clip(new Path2D("M-8 0 H8 V32 H-8Z"));
    c.fillStyle=green;c.fillRect(-8,7,16,5);c.fillRect(-8,19,16,5);c.fillStyle=light;c.fillRect(-8,7,16,1.2);
    c.restore();
    c.strokeStyle=outline;c.lineWidth=1.8;
    for(const x of [-5,0,5]){c.beginPath();c.moveTo(x,31);c.lineTo(x,38);c.stroke()}
    c.strokeStyle=gold;c.lineWidth=.9;
    for(const x of [-5,0,5]){c.beginPath();c.moveTo(x,32);c.lineTo(x,37.5);c.stroke()}
    c.restore();
    c.beginPath();c.arc(0,4,5,0,Math.PI*2);c.fillStyle=gold;c.fill();c.strokeStyle=outline;c.lineWidth=1.7;c.stroke();
  }
  c.restore();
}
