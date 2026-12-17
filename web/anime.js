function anime(canvas){
  const c=canvas.getContext("2d"),bodyDraw=ink(canvas,true);
  const outline="#532d30",fur="#f6a24b",furD="#dc7f2e",furL="#ffc577";
  function tint(color){return CatTheme.mapFur(color)}
  function fill(d,color){c.fillStyle=tint(color);c.fill(new Path2D(d))}
  function line(d,color,width=1){c.strokeStyle=tint(color);c.lineWidth=width;c.stroke(new Path2D(d))}
  function wash(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),tint(color)));
    return g;
  }
  function eye(s,gaze,open){
    c.save();c.scale(s,1);
    const lid=`M11 -7 C16 ${5-39*open} 40 ${6-40*open} 47 -10`;
    const eyeShape=lid+" C40 6 16 5 11 -7Z";
    if(open>.01){
      fill(eyeShape,wash(0,-29,0,6,"#a991ab","#e6d8dd","#fff9e9"));
      c.save();c.clip(new Path2D(eyeShape));
      c.translate(gaze*s+28,-10);
      fill("M-15 0 A15 17 0 1 0 15 0 A15 17 0 1 0 -15 0",wash(0,-16,0,16,"#102d44","#1b576f","#269eaa","#a6ebc5"));
      fill("M-9 0 A9 12 0 1 0 9 0 A9 12 0 1 0 -9 0","#102e40");
      line("M-12 6 Q-9 13-3 15 M5 14 Q10 12 12 8","#bffce8a8",.85);
      c.scale(s,1);
      fill("M-10-9 Q-7-13-3-10 Q0-7-4-5 Q-8-4-10-6Z M5 4 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0-3.2 0Z","#fff");
      line("M-8 9 Q-3 13 3 11","#baffec",1.7);
      c.restore();line(eyeShape,outline,1.3);
    }
    line(lid,outline,3);
    fill("M43-10 Q48-10 52-14 Q50-9 46-8Z",outline);
    c.restore();
  }
  function head(p,t){
    const tortie=CatTheme.state.coat==="tortie";
    c.save();
    c.translate(278.5+p.weight,127+p.lean*.86+p.breath*.8);
    c.rotate(p.roll*.56);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const ear="M19-41 Q32-66 59-82 Q70-85 65-23Z";
      fill(ear,wash(27,-77,66,-28,furL,fur,"#bf663e"));
      if(tortie&&s===1){
        c.save();c.clip(new Path2D(ear));
        fill("M39-85 H75 V-43 Q63-46 60-57 Q53-59 52-68 L39-71Z","#393438");
        c.restore();
      }
      line(ear,outline,2.6);
      fill("M31-40 Q43-61 57-71 Q62-51 59-29Z",wash(43,-70,62,-30,"#ffc5ad","#de8680","#ac505d"));
      fill("M36-45 L46-55 L44-48 L55-54 L51-44 L61-46 L56-32Z","#ffd6bd");
      c.restore();
    }
    const face=`M0 -57 C23 -57 44 -44 53 -31
      C63 -25 69 -13 69 2 C69 17 61 31 48 41
      C36 51 18 57 0 57 C-18 57 -36 51 -48 41
      C-61 31 -69 17 -69 2 C-69 -13 -63 -25 -53 -31
      C-44 -44 -23 -57 0 -57Z`;
    fill(face,wash(-42,-53,47,56,"#ffdb98",furL,fur,"#d58352"));
    c.save();c.clip(new Path2D(face));
    fill(face,wash(8,-16,71,35,"#a84c5200","#a84c5216","#a84c5259"));
    if(tortie){
      fill("M21-64 Q14-48 24-39 Q38-36 37-25 Q47-15 57-21 Q64-15 73-18 L76-65Z","#393438");
      fill("M-53-57 Q-35-57-32-47 Q-19-40-26-32 Q-38-25-50-31 Q-63-30-70-38Z","#fff0d6");
    }else fill("M-31-54 Q-24-36-16-34 L-22-56 M-13-58 Q-8-35-1-29 Q7-39 9-58 M17-56 L13-37 Q26-43 29-53","#c86332");
    line("M-49-29 Q-38-43-25-44 M-46-26 l6-5","#ffe4a3",3);
    const muzzle=`M-74 17 C-61 8 -44 3 -28 6 C-15 9 -7 7 0 0
      C7 7 15 9 28 6 C44 3 61 8 74 17 V62 H-74Z`;
    fill(muzzle,wash(0,4,0,58,"#fff8e9","#fff0d9","#edcba7"));
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      line("M20-32 Q29-37 37-32","#a45132",2);
      c.translate(39,14);
      const g=c.createRadialGradient(0,0,1,0,0,14);
      g.addColorStop(0,tint("#ff8ca5a6"));g.addColorStop(1,tint("#ff8ca500"));
      c.fillStyle=g;c.beginPath();c.ellipse(0,0,14,7,0,0,Math.PI*2);c.fill();
      c.restore();
    }
    c.restore();line(face,outline,2.6);
    const open=p.pet?.02:ease(Math.abs((t+1.6)%4.7-.15)/.145);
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
    c.save();const K=window.STAGE_K||2;c.setTransform(K,0,0,K,0,0);c.lineCap=c.lineJoin="round";
    head(p,t);drawAccessory(c,p,"anime");c.restore();
  };
}
