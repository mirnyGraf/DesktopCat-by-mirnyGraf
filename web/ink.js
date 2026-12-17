function ink(canvas,animeStyle=false) {
  const c=canvas.getContext("2d");
  const coal=animeStyle?"#64332e":"#2a211d", soot=animeStyle?"#e67c43":"#3e2c25", honey="#f5c477";
  function tint(color){return CatTheme.mapFur(color)}
  function fill(d,color) {
    c.fillStyle=tint(color);c.fill(new Path2D(d));
  }
  function line(d,color,width=1) {
    c.strokeStyle=tint(color);c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function inkEdge(d,width) {
    line(d,"#35241c24",width+2.6);
    line(d,"#291e18c9",width);
  }
  function wash(x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),tint(color)));
    return g;
  }
  const isTortie=()=>CatTheme.state.coat==="tortie";
  const patchDark="#393438",patchCream="#fff0d6";
  function tortiePatches(silhouette,dark,light){
    if(!isTortie())return;
    c.save();c.clip(new Path2D(silhouette));
    fill(dark,patchDark);fill(light,patchCream);
    c.restore();
  }
  function body(p) {
    c.save();
    c.translate(246+p.hip,177+p.breath);
    c.rotate(p.tail*.007);
    if(animeStyle){
      const tail="M47 29 C119 74 190 44 175 19 Q165 4 151 19";
      line(tail,coal,31);line(tail,"#f29047",26);
      line("M175 19 Q165 4 151 19","#ffedca",25);
      line("M111 37 l2 22 M135 35 l4 20","#b95732",6);
      line("M84 33 Q124 48 155 32","#ffc36f",3);
    }else{
    const tail="M41 24 C76 34 112 44 138 32 C153 25 160 16 155 8 C150 0 157-8 168-9 Q184-12 193 3 L194-1 Q203 11 199 25 L202 21 C192 57 155 74 115 66 Q74 61 41 41Z";
    fill(tail,wash(137,-10,157,69,"#e0ad77","#b67a50","#794c37","#382820"));
    inkEdge(tail,1.45);
    fill("M70 39 C112 53 153 45 172 20 C163 47 128 60 91 47Z","#edb98066");
    line("M163-3 Q177-6 186 5 M169 2 Q182 1 190 12 M123 60 Q153 61 176 45","#f4bf8766",.9);
    }
    c.restore();
    c.save();
    c.translate(246+p.hip,242);
    c.transform(1,0,-p.weight*.005,1,0,0);
    c.translate(0,-65);
    c.scale(1+.012*p.breath,1);
    if(animeStyle){
      const backA="M-73 50 C-77 35 -66 16 -54 6 C-32 -12 24 -14 53 0 C70 9 78 32 71 50 C66 61 54 63 40 63 Q0 65 -44 63 C-60 63 -70 60 -73 50Z";
      fill(backA,wash(-38,-8,24,63,"#ffc077","#ed9952","#b86742"));
      tortiePatches(backA,
        "M-85 20 Q-65 13-55 25 Q-43 26-44 37 Q-35 47-49 57 Q-62 66-80 54Z",
        "M74 25 Q57 23 54 37 Q43 40 48 53 Q56 67 78 64Z");
      line("M-62 29 C-54 12 -35 3 -15 1","#ffd198a6",1.8);
      line(backA,coal,2.4);
    }else{
      const back="M-65 57 C-70 44-59 29-61 13 C-63-13-43-31-13-35 C25-40 56-23 61 3 C66 22 58 34 66 49 Q72 63 48 65 Q0 62-48 65 Q-62 65-65 57Z";
      fill(back,wash(-62,-34,42,66,"#efba79","#c27c47","#855034","#493228"));
      tortiePatches(back,
        "M-85 20 Q-65 13-55 25 Q-43 26-44 37 Q-35 47-49 57 Q-62 66-80 54Z",
        "M74 25 Q57 23 54 37 Q43 40 48 53 Q56 67 78 64Z");
      inkEdge(back,1.7);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        const haunch="M46 51 C44 36 53 21 68 22 C85 23 95 36 92 50 C101 52 104 60 98 63 Q88 67 72 64 L59 64 Q49 63 46 51Z";
        fill(haunch,wash(62,23,81,65,"#d6a06b","#a46c48","#67422f"));
        inkEdge(haunch,1.25);
        fill("M59 39 Q68 27 81 36 Q68 32 59 39Z","#f3bd816e");
        fill("M68 57 Q79 48 93 53 Q102 57 97 61 Q83 65 68 62Z",
          wash(80,51,80,65,"#d69d64","#9b5b39"));
        line("M63 51 Q77 45 91 50","#543427a8",1.15);
        line("M83 56 q3 2 2 5 M91 55 q3 2 2 5",soot,.9);
        c.restore();
      }
    }
    c.restore();
    c.save();
    c.translate(246+p.weight*.96,197+p.lean*.48);
    c.rotate(p.roll*.56);
    const shoulder=animeStyle
      ?"M-59 6 C-64 -10 -52 -29 -33 -40 C-16 -50 4 -50 20 -45 C42 -39 57 -25 60 -4 C63 13 55 25 43 31 C30 38 14 39 0 36 C-27 35 -53 24 -59 6Z"
      :"M-57 1 C-56-17-46-34-31-43 Q-7-51 20-46 C41-42 54-23 58-7 Q59 5 49 15 L43 14 Q40 23 31 27 L24 25 Q10 35 0 38 Q-13 34-24 26 L-31 28 Q-43 23-45 14 L-51 15 Q-58 10-57 1Z";
    fill(shoulder,animeStyle?wash(-25,-44,34,34,"#f6b05c","#de8244","#b75c37")
      :wash(-35,-44,27,34,"#e7ab68","#b77744","#6e3c2a","#392820"));
    tortiePatches(shoulder,
      "M-64-20 Q-45-27-39-13 Q-27-6-34 7 Q-29 17-44 23 L-65 18Z",
      "M65-12 Q45-17 42-4 Q31 1 36 11 Q25 23 45 30 L65 20Z");
    if(animeStyle){
      const bib="M-25 -22 C-19 -34 13 -37 25 -25 C36 -14 26 6 16 18 C10 25 5 29 0 29 C-8 29 -15 22 -21 12 C-29 0 -31 -12 -25 -22Z";
      fill(bib,wash(-8,-30,9,30,"#fff9e9","#ffe8c5","#edc393"));
    }else{
      fill("M-29-30 Q2-39 33-27 Q29-8 13 1 L17 2 Q11 17-2 26 Q-17 16-21 7 L-15 8 Q-31-5-29-30Z",
        wash(-14,-30,14,25,"#edac60","#c17e48","#704029"));
      line("M-19-9 q5 13 15 21 M5 10 l12-16","#f7ba754d");
    }
    if(animeStyle)line(shoulder,coal,2.4);
    c.restore();
  }
  function paw(p,side,[x,y]) {
    const {sx,sy,d,bend}=leg(p,side,[x,y]);
    c.save();
    c.translate(sx,sy);
    c.rotate(Math.atan2(sx-x,y-sy));
    const contour=`M14 -4 Q${2*bend+15} ${d*.45} 13 ${d-6}
      Q20 ${d+6} 9 ${d+10} Q0 ${d+15} -10 ${d+10} Q-18 ${d+7} -13 ${d-5}
      Q${2*bend-15} ${d*.45} -14 -4`;
    fill(contour+" Q0 -24 14 -4Z",animeStyle?"#f8a45a":wash(-14,-4,13,d+11,"#9a6244","#d89a60","#b9794e","#7b4c35"));
    if(animeStyle)line(contour,coal,2.1);else inkEdge(contour,1.35);
    fill(`M${bend-13} ${d*.43} q6 1 13 6 q-8 1-12 0Z`,animeStyle?coal:"#54302280");
    c.translate(0,d);
    c.rotate(-.64*Math.atan2(sx-x,y-sy));
    fill("M-14 1 Q-14 -11 0 -11 Q14 -11 14 1 Q15 12 0 12 Q-14 12 -14 1Z",animeStyle?"#fff0cf":honey);
    line("M-14 1 Q-14 12 0 12 Q15 12 14 1",coal,1.8);
    if(animeStyle)fill("M-13 -4 Q-4 -9 0 -6 Q8 -10 13 -4 Q17 11 0 12 Q-16 12 -13 -4Z","#fff0cf");
    else fill("M-14 3 Q-3 10 14 2 Q13 12 1 12 Q-12 13-14 3Z","#a86236");
    line("M-8 3 q3 2 2 6 M0 3 q3 3 2 7 M8 2 q3 2 2 5",coal,p.side===side?1.5:1);
    c.restore();
  }
  function head(p,t) {
    c.save();
    c.translate(246+p.weight,127+p.lean*.86+p.breath*.8);
    c.rotate(p.roll*.56);
    const fur=wash(-53,-66,44,49,"#f5be72","#d88542","#ad582f","#663921");
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      fill("M24-46 Q39-70 64-84 C70-76 77-41 64-19Z",coal);
      fill("M34-44 Q48-65 62-76 Q69-56 64-33 Q53-44 34-44Z","#b16b50");
      fill("M39-45 Q56-62 62-65 L56-50 L63-52 L58-40Z",honey);
      c.restore();
    }
    const aperture=p.pet?.09:Math.min(1,.06+Math.abs((t+1.6)%4.7-.15)/.145);
    const face=`M-73-9 C-68-46-38-60-8-59 C30-63 63-48 70-18
      L76-7 71-7 78 7 71 8 Q73 26 54 38 L48 37 45 44 38 43
      Q8 61-28 48 L-34 45-40 46-45 40 Q-65 35-71 17 L-78 18-73 9-79 10Z`;
    fill(face,fur);
    c.save();c.clip(new Path2D(face));
    if(isTortie()){
      fill("M20-67 Q7-48 21-40 Q32-38 33-27 Q38-15 52-19 Q68-11 79-19 L80-65Z",patchDark);
      fill("M-54-60 Q-31-59-33-45 Q-22-35-39-31 Q-56-26-74-37 L-73-61Z",patchCream);
    }else fill("M-16-60 Q-13-42-2-26 Q4-47 10-60Z M-34-54 Q-31-39-21-33 L-25-57Z M26-57 Q25-42 16-34 Q33-42 36-54Z",coal);
    line("M-56-26 Q-47-39-37-42 M-55-21 q7-9 14-12 M40-44 q11 6 16 15","#f7c48599");
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      fill("M77 2 Q59-3 51 3 Q68 6 76 12Z M72 17 Q56 12 48 19 L65 24Z",coal);
      fill("M2 25 Q14 12 37 16 L53 20 46 24 55 27 Q40 45 14 43 Q4 45 0 36Z",
        animeStyle?"#efbd7c":wash(16,14,24,44,"#ffe0a6","#edb87a","#bd774a"));
      c.restore();
    }
    c.restore();
    if(animeStyle)line(face,coal,2.6);else inkEdge(face,1.8);
    fill("M-72-9 Q-66-52-19-58 Q-62-46-72-9 M32-55 Q66-46 71-15 Q62-43 32-55 M-64 27 Q-51 49-18 51 Q-52 45-64 27",
      animeStyle?coal:"#422b218f");
    line("M-74-10 Q-68-43-42-53 M-71-25 Q-66-41-51-49 M53-46 Q66-38 72-20 M-34 47 Q-5 60 19 52",soot,.8);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      fill("M17 25 Q47 13 83 19 Q51 18 17 26Z M19 29 Q54 25 90 35 Q57 28 19 30Z M16 32 Q45 33 73 47 Q46 36 16 33Z",soot);
      c.translate(30,-6);
      const a=(aperture-.06)/.94,open=a*a*(3-2*a);
      const upper=`M-17 1 C-9 ${14-28*open} 8 ${13-27*open} 18 -2`;
      const eye=upper+" C8 13 -9 14 -17 1Z";
      if(open>.01){
        fill(eye,"#f5dfb1");
        c.save();c.clip(new Path2D(eye));
        c.translate((p.gaze+.7*Math.sin(t*2.1))*s-1,2+.6*Math.sin(t*1.4));
        fill("M-11 0 A11 11 0 1 0 11 0 A11 11 0 1 0-11 0Z",
          wash(-5,-9,6,9,"#625a32","#b58b3e","#d9ae51","#878648"));
        fill("M0-8 C8-8 9 8 0 8 C-9 8-8-8 0-8Z",coal);
        c.scale(s,1);
        fill("M-5-4 Q-4-8-1-6 Q1-3-3-2 Q-5-2-5-4Z M3 3 q3-2 3 1 q-2 3-3-1Z","#fff3d4");
        c.restore();line(eye,soot,1);
      }
      line(upper,coal,2.3);
      c.restore();
    }
    fill("M-9 18 Q-5 14 0 16 Q8 14 9 18 Q7 22 0 25 Q-7 22-9 18Z",coal);
    line("M-5 18 Q-2 16.4 1 17.4","#cd926f",.9);
    line("M0 24 v5 q-5 6-13 1 M0 29 q6 6 13 0",soot,1.5);
    c.restore();
  }
  return function draw(p,t) {
    c.save();const K=window.STAGE_K||2;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
    c.setTransform(K,0,0,K,0,0);
    c.lineCap=c.lineJoin="round";
    c.translate(32.5,0);
    body(p);drawProp(c,p,animeStyle?"anime":"ink",t);peripherals(c,p,animeStyle?"anime":"ink");
    paw(p,-1,p.left);paw(p,1,p.right);
    if(!animeStyle){head(p,t);drawAccessory(c,p,"ink");}
    c.restore();
  };
}
