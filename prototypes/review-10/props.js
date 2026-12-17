"use strict";
function drawProp(c,p,style,t){
  const prop=CatTheme.state.prop;
  if(!prop||prop==="none")return;
  const inkStyle=style==="ink",px=style==="pixel";
  if(px){
    const round=Math.round,sh=p.propShake||0;
    let gx=172,gy=121;
    if(prop!=="tree"){
      gx+=round(sh*(prop==="ornament"?2.2:1.1));
      gy+=round(-Math.abs(sh)*(prop==="ornament"?1.2:.4));
    }
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
    const ell=(cx,cy,rx,ry,color)=>{
      for(let i=-ry;i<=ry;i++){
        const r=round(rx*Math.sqrt(Math.max(0,1-(i/(ry+.3))**2)));
        box(cx-r,cy+i,2*r+1,1,color);
      }
    };
    const shadow=()=>{box(gx-14,gy+2,28,2,"#1a1a2622");box(gx-10,gy+4,20,1,"#1a1a2618")};
    if(prop==="tree"){
      shadow();
      box(gx-2,gy-4,5,5,"#5a3a2c");box(gx-1,gy-4,2,4,"#7b523b");
      // Pointed fir widening toward the trunk, with a sway increasing to the top.
      for(let i=0;i<=23;i++){
        const half=Math.max(2,12-Math.floor(i*.42)),y=gy-5-i;
        const sway=round(sh*(i/23)*1.8);
        box(gx+sway-half-1,y,2*half+3,1,"#163c32");
        box(gx+sway-half,y,2*half+1,1,i%5===0?"#4d9d78":i%2===0?"#2f7559":"#3b8a68");
      }
      const os=round(sh*.6);
      box(gx-5+os,gy-11,2,2,"#e0525d");box(gx+4+os,gy-13,2,2,"#f3c04f");
      box(gx-3+os,gy-18,2,2,"#6fc3de");box(gx+2+os,gy-21,2,2,"#e0525d");
      box(gx-1+os,gy-25,2,2,"#f3c04f");
      const sx=gx+round(sh*1.8),sy=gy-33;
      box(sx,sy-3,1,7,"#f6c950");box(sx-3,sy,7,1,"#f6c950");box(sx-1,sy-1,3,3,"#ffe28d");
      return;
    }
    if(prop==="ornament"){
      shadow();
      ell(gx,gy-8,8,8,"#5b2130");ell(gx,gy-8,7,7,"#c53a4b");ell(gx-2,gy-10,5,5,"#e25a62");
      ell(gx-3,gy-12,3,3,"#ff9a9f");ell(gx-4,gy-13,1,1,"#ffe3e2");
      box(gx-3,gy-17,6,3,"#8d6624");box(gx-2,gy-17,4,1,"#f3c04f");
      box(gx-3,gy-12,2,2,"#f3c04f");box(gx+2,gy-5,2,2,"#f3c04f");
      box(gx-1,gy-20,2,3,"#8d6624");box(gx-1,gy-21,2,1,"#f3c04f");
      return;
    }
    if(prop==="gift"){
      shadow();
      box(gx-12,gy-14,24,17,"#432231");box(gx-11,gy-13,22,15,"#c83f52");
      box(gx-11,gy-13,22,3,"#e35a69");
      box(gx-2,gy-14,4,17,"#f3c04f");box(gx-1,gy-14,2,17,"#ffe39a");
      box(gx-12,gy-6,24,2,"#f3c04f");
      ell(gx-5,gy-16,4,3,"#432231");ell(gx+5,gy-16,4,3,"#432231");
      ell(gx-5,gy-16,3,2,"#f3c04f");ell(gx+5,gy-16,3,2,"#f3c04f");
      ell(gx,gy-15,2,2,"#c83f52");
      return;
    }
    if(prop==="yarn"){
      shadow();
      ell(gx,gy-8,8,8,"#243a52");ell(gx,gy-8,7,7,"#4d8fae");ell(gx-2,gy-10,5,5,"#73b5cd");
      box(gx-6,gy-10,4,1,"#2c6684");box(gx+1,gy-12,5,1,"#2c6684");box(gx-5,gy-6,6,1,"#2c6684");box(gx+1,gy-5,4,1,"#2c6684");
      box(gx+6,gy-3,3,1,"#4d8fae");box(gx+8,gy-2,1,2,"#4d8fae");box(gx+7,gy+1,3,1,"#4d8fae");
      return;
    }
    if(prop==="plant"){
      shadow();
      box(gx-7,gy-8,14,11,"#6b3a2d");box(gx-6,gy-7,12,9,"#b5674e");box(gx-8,gy-9,16,3,"#d18466");
      box(gx-1,gy-18,2,10,"#3d7d4e");box(gx-6,gy-21,3,9,"#3d7d4e");box(gx+4,gy-22,3,10,"#3d7d4e");
      ell(gx-5,gy-22,3,5,"#5fae6c");ell(gx+6,gy-23,3,5,"#5fae6c");ell(gx,gy-27,3,6,"#7cc47f");
      ell(gx-4,gy-27,2,2,"#ff9fb4");ell(gx+5,gy-29,2,2,"#ffd05a");ell(gx+1,gy-32,2,2,"#ff9fb4");
      return;
    }
    return;
  }
  const baseX=430,baseY=301,sh=p.propShake||0;
  const outline=inkStyle?"#2b211c":"#4d2d32";
  const shape=(d,fill,width=2.2)=>{
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path)}
    c.strokeStyle=outline;c.lineWidth=width;c.lineJoin="round";c.stroke(path);
  };
  const oval=(x,y,rx,ry,fill,stroke=true)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=outline;c.lineWidth=2.1;c.stroke()}
  };
  const groundShadow=()=>{
    c.fillStyle="rgba(25,22,18,.2)";
    c.beginPath();c.ellipse(baseX,baseY+2,25,5,0,0,Math.PI*2);c.fill();
  };
  c.save();c.lineCap="round";c.lineJoin="round";
  if(prop==="tree"){
    groundShadow();
    c.save();c.translate(baseX,baseY);c.rotate(sh*.03);c.translate(-baseX,-baseY);
    shape(`M${baseX-4} ${baseY-11} h8 v12 h-8Z`,inkStyle?"#6b4a36":"#8a5b3d");
    const gDark=inkStyle?"#244f40":"#1e5c41",gMid=inkStyle?"#3c7e62":"#338361",gLight=inkStyle?"#5d9d80":"#5cb583";
    const tree="M"+baseX+" "+(baseY-86)+" L"+(baseX-20)+" "+(baseY-56)+" L"+(baseX-11)+" "+(baseY-56)
      +" L"+(baseX-29)+" "+(baseY-31)+" L"+(baseX-16)+" "+(baseY-31)+" L"+(baseX-35)+" "+(baseY-9)+" H"+(baseX+35)
      +" L"+(baseX+16)+" "+(baseY-31)+" L"+(baseX+29)+" "+(baseY-31)+" L"+(baseX+11)+" "+(baseY-56)+" L"+(baseX+20)+" "+(baseY-56)+"Z";
    const path=new Path2D(tree);
    const grad=c.createLinearGradient(baseX-25,baseY-84,baseX+28,baseY-10);
    grad.addColorStop(0,gLight);grad.addColorStop(.5,gMid);grad.addColorStop(1,gDark);
    c.fillStyle=grad;c.fill(path);c.strokeStyle=outline;c.lineWidth=inkStyle?2:2.4;c.stroke(path);
    c.strokeStyle=gLight;c.lineWidth=1.7;c.beginPath();
    c.moveTo(baseX-15,baseY-60);c.lineTo(baseX-7,baseY-60);c.moveTo(baseX-22,baseY-35);c.lineTo(baseX-11,baseY-35);c.moveTo(baseX-26,baseY-14);c.lineTo(baseX-12,baseY-14);c.stroke();
    // Garland, baubles and a gold star.
    const ornaments=[[-8,-45,inkStyle?"#c85550":"#e0525d"], [9,-29,inkStyle?"#e0b45e":"#f3c04f"], [-14,-22,"#5f9fb5"], [3,-63,"#e3b85a"], [16,-14,"#e0525d"], [-3,-15,"#6d9fc2"]];
    for(const [dx,dy,col] of ornaments){
      c.beginPath();c.arc(baseX+dx,baseY+dy,3.4,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle=outline;c.lineWidth=1.1;c.stroke();
    }
    c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1.1;
    c.beginPath();c.moveTo(baseX-17,baseY-11);c.quadraticCurveTo(baseX-6,baseY-8,baseX+4,baseY-12);c.stroke();
    const star=(cx,cy,r1,r2)=>{
      c.beginPath();
      for(let i=0;i<10;i++){
        const a=-Math.PI/2+i*Math.PI/5,r=i%2?r2:r1;
        c[i?"lineTo":"moveTo"](cx+Math.cos(a)*r,cy+Math.sin(a)*r);
      }
      c.closePath();c.fillStyle=inkStyle?"#e6bb5f":"#ffd05a";c.fill();c.strokeStyle=outline;c.lineWidth=1.5;c.stroke();
    };
    star(baseX,baseY-90,7.5,3.4);
    c.restore();
  }else if(prop==="ornament"){
    groundShadow();
    const cx=baseX,cy=baseY-18;
    c.save();c.translate(sh*6,0);c.translate(cx,cy);c.rotate(sh*.5);c.translate(-cx,-cy);
    const grad=c.createRadialGradient(cx-7,cy-8,1,cx,cy,20);
    grad.addColorStop(0,inkStyle?"#f08b85":"#ffb0a4");grad.addColorStop(.45,inkStyle?"#c7424b":"#e34b58");grad.addColorStop(1,inkStyle?"#792836":"#a52a41");
    oval(cx,cy,17,17,grad);
    c.save();c.beginPath();c.arc(cx,cy,16,0,Math.PI*2);c.clip();
    c.strokeStyle=inkStyle?"#f4d08b":"#ffe39a";c.lineWidth=2.2;
    c.beginPath();c.moveTo(cx-15,cy+1);c.quadraticCurveTo(cx,cy+7,cx+15,cy-1);c.stroke();
    for(const [dx,dy] of [[-7,4],[1,6],[8,3]]){c.beginPath();c.arc(cx+dx,cy+dy,1.7,0,Math.PI*2);c.fillStyle="rgba(255,244,210,.65)";c.fill()}
    c.restore();
    c.strokeStyle="rgba(255,255,255,.65)";c.lineWidth=2.4;c.beginPath();c.arc(cx-5,cy-6,8,Math.PI*1.08,Math.PI*1.55);c.stroke();
    c.fillStyle=inkStyle?"#b8873b":"#f3c04f";c.strokeStyle=outline;c.lineWidth=2;
    c.beginPath();c.roundRect(cx-6,cy-24,12,8,2);c.fill();c.stroke();
    c.beginPath();c.arc(cx,cy-27,3.5,Math.PI,0);c.strokeStyle=outline;c.lineWidth=2;c.stroke();
    c.restore();
  }else if(prop==="gift"){
    groundShadow();
    c.save();c.translate(sh*.9,0);c.translate(baseX,baseY);c.rotate(sh*.025);c.translate(-baseX,-baseY);
    shape(`M${baseX-21} ${baseY-34} h42 v34 h-42Z`,inkStyle?"#b9404a":"#d94a5b");
    shape(`M${baseX-23} ${baseY-39} h46 v10 h-46Z`,inkStyle?"#ce5b60":"#ed6573");
    c.fillStyle=inkStyle?"#e0b45e":"#f3c04f";c.fillRect(baseX-4,baseY-39,8,39);
    c.fillRect(baseX-22,baseY-18,44,6);
    c.strokeStyle=inkStyle?"#9a7334":"#bd882d";c.lineWidth=1;
    c.beginPath();c.moveTo(baseX-1.5,baseY-38);c.lineTo(baseX-1.5,baseY-1);c.moveTo(baseX+2,baseY-38);c.lineTo(baseX+2,baseY-1);c.stroke();
    // Ribbon bow on top.
    const bow=inkStyle?"#e0b45e":"#f3c04f";
    oval(baseX-9,baseY-43,9,6,inkStyle?"#bc4b51":"#e25a69");oval(baseX+9,baseY-43,9,6,inkStyle?"#bc4b51":"#e25a69");
    oval(baseX,baseY-41,4.2,4.2,bow);
    c.restore();
  }else if(prop==="yarn"){
    groundShadow();
    const cx=baseX,cy=baseY-16;
    c.save();c.translate(sh*1.1,0);c.translate(cx,cy);c.rotate(sh*.045);c.translate(-cx,-cy);
    oval(cx,cy,16,16,inkStyle?"#56879e":"#5ca6c2");
    c.save();c.beginPath();c.arc(cx,cy,15.5,0,Math.PI*2);c.clip();
    c.strokeStyle=inkStyle?"#2c5c75":"#2d759b";c.lineWidth=2;
    for(const off of [-9,-3,4,10]){
      c.beginPath();c.moveTo(cx-18,cy+off);c.quadraticCurveTo(cx,cy+off-8,cx+18,cy+off+5);c.stroke();
    }
    c.restore();
    c.strokeStyle=inkStyle?"#7db2c6":"#8fd0e2";c.lineWidth=2.2;c.beginPath();c.arc(cx-4,cy-5,11,Math.PI*1.1,Math.PI*1.6);c.stroke();
    c.strokeStyle=inkStyle?"#3f728c":"#357f9f";c.lineWidth=2.2;c.beginPath();c.moveTo(cx+14,cy+5);c.bezierCurveTo(cx+26,cy+10,cx+18,cy+18,cx+27,cy+16);c.stroke();
    c.restore();
  }else if(prop==="plant"){
    groundShadow();
    c.save();c.translate(sh*.7,0);c.translate(baseX,baseY);c.rotate(sh*.03);c.translate(-baseX,-baseY);
    shape(`M${baseX-13} ${baseY-18} h26 l-4 18 h-18Z`,inkStyle?"#a06250":"#b86952");
    shape(`M${baseX-15} ${baseY-22} h30 v6 h-30Z`,inkStyle?"#c07a62":"#d4886d");
    c.strokeStyle=inkStyle?"#3d6d4d":"#3f8257";c.lineWidth=3;
    c.beginPath();c.moveTo(baseX,baseY-22);c.quadraticCurveTo(baseX-5,baseY-36,baseX-2,baseY-48);c.moveTo(baseX-6,baseY-22);c.quadraticCurveTo(baseX-17,baseY-35,baseX-18,baseY-44);c.moveTo(baseX+7,baseY-22);c.quadraticCurveTo(baseX+18,baseY-34,baseX+17,baseY-45);c.stroke();
    const leaf=(x,y,rx,ry,rot,col)=>{c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle=outline;c.lineWidth=1.7;c.stroke();c.restore()};
    const leafFill=inkStyle?"#5d9270":"#67b47f",leafFill2=inkStyle?"#79a888":"#8dcd99";
    leaf(baseX-18,baseY-47,7,12,-.55,leafFill);leaf(baseX+18,baseY-49,7,12,.6,leafFill);leaf(baseX-2,baseY-54,8,14,.05,leafFill2);
    oval(baseX-20,baseY-52,4,4,inkStyle?"#d88c93":"#ff9fb4");oval(baseX+19,baseY-56,4,4,inkStyle?"#e2b45c":"#ffd05a");oval(baseX+1,baseY-62,4,4,inkStyle?"#d88c93":"#ffb3c0");
    c.restore();
  }
  c.restore();
}
