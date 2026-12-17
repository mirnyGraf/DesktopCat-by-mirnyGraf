function anime(canvas){
  const c=canvas.getContext("2d"),bodyDraw=ink(canvas,true);
  const outline="#532d30",fur="#f6a24b",furD="#dc7f2e",furL="#ffc577";
  function fill(d,color){c.fillStyle=color;c.fill(new Path2D(d))}
  function line(d,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))}
  function wash(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function eye(s,gaze,open){
    c.save();c.scale(s,1);
    const lid=`M11 -7 C16 ${5-39*open} 40 ${6-40*open} 47 -10`;
    const eyeShape=lid+" C40 6 16 5 11 -7Z";
    if(open>.01){
      fill(eyeShape,"#fff8ed");
      c.save();c.clip(new Path2D(eyeShape));
      c.translate(gaze*s+28,-10);
      fill("M-15 0 A15 17 0 1 0 15 0 A15 17 0 1 0 -15 0",wash(0,-14,0,14,"#12354a","#177e86","#3bc6c2","#c0fff3"));
      fill("M-9 0 A9 12 0 1 0 9 0 A9 12 0 1 0 -9 0","#102e40");
      c.scale(s,1);
      fill("M-11 -7 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M4 3 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0","#fff");
      line("M-8 9 Q-3 13 3 11","#baffec",1.7);
      c.restore();line(eyeShape,outline,1.3);
    }
    line(lid,outline,3);
    fill("M42 -12 Q47 -11 52 -15 Q50 -9 45 -8Z",outline);
    c.restore();
  }
  function head(p,t){
    c.save();
    c.translate(246+p.weight*.82,127+p.lean*.69+p.breath*.8);
    c.rotate(p.roll*.56);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const ear="M19-41 Q32-66 59-82 Q70-85 65-23Z";
      fill(ear,fur);line(ear,outline,2.6);
      fill("M31-40 Q43-61 57-71 Q62-51 59-29Z","#ec8484");
      fill("M36-45 L46-55 L44-48 L55-54 L51-44 L61-46 L56-32Z","#ffd6bd");
      c.restore();
    }
    const face=`M0-57 C23-57 44-44 53-31 C63-27 68-16 68-2 L75 5 Q68 3 63 7
      L71 16 Q64 14 60 19 L68 28 Q61 26 57 31 C48 42 38 51 24 54 Q0 60-24 54
      C-38 51-48 42-57 31 Q-61 26-68 28 L-60 19 Q-64 14-71 16 L-63 7
      Q-68 3-75 5 L-68-2 C-68-16-63-27-53-31 C-44-44-23-57 0-57Z`;
    fill(face,wash(0,-52,0,60,furL,fur,furD));
    c.save();c.clip(new Path2D(face));
    fill("M27-55 Q64-25 55 5 L62 4 Q57 27 33 46 L72 47 L80-55Z",furD);
    fill("M-31-54 Q-24-36-16-34 L-22-56 M-13-58 Q-8-35-1-29 Q7-39 9-58 M17-56 L13-37 Q26-43 29-53","#c86332");
    line("M-49-29 Q-38-43-25-44 M-46-26 l6-5","#ffe4a3",3);
    const muzzle="M-65 8 Q-50 2-23 7 Q-9 9 0-1 Q9 9 23 7 Q50 2 65 8 L70 60 H-70Z";
    fill(muzzle,wash(0,4,0,58,"#fff8e9","#fff3de","#f0d3ab"));
    fill("M-70 22 Q0 78 70 22 V62 H-70Z","#edc293");
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      line("M20-32 Q29-37 37-32","#a45132",2);
      c.translate(39,14);
      const g=c.createRadialGradient(0,0,1,0,0,14);
      g.addColorStop(0,"#ff8ca5a6");g.addColorStop(1,"#ff8ca500");
      c.fillStyle=g;c.beginPath();c.ellipse(0,0,14,7,0,0,Math.PI*2);c.fill();
      line("M-6 2 l2-4 M0 2 l2-4 M6 2 l2-4","#eb9189",1.3);
      c.restore();
    }
    c.restore();line(face,outline,2.6);
    const open=ease(Math.abs((t+1.6)%4.7-.15)/.145);
    eye(-1,p.gaze,open);eye(1,p.gaze,open);
    fill("M-6 9 Q0 5 6 9 Q5 13 0 14 Q-5 13-6 9","#c96570");
    line("M0 14 V18 Q-8 25-14 19 M0 18 Q8 25 14 19",outline,1.9);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      line("M28 22 Q59 16 83 19 M29 26 Q57 25 79 32 M27 31 Q49 34 68 44","#744231ba",1.3);
      c.restore();
    }
    c.restore();
  }
  return function draw(p,t){
    bodyDraw(p,t);
    c.save();c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin="round";
    head(p,t);c.restore();
  };
}
