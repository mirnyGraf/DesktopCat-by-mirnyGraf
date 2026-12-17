function ink(canvas,animeStyle=false) {
  const c=canvas.getContext("2d");
  const coal=animeStyle?"#64332e":"#2a211d", soot=animeStyle?"#e67c43":"#3e2c25", honey="#f5c477";
  function fill(d,color) {
    c.fillStyle=color;c.fill(new Path2D(d));
  }
  function line(d,color,width=1) {
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function inkEdge(d,width) {
    line(d,"#35241c24",width+2.6);
    line(d,"#291e18c9",width);
  }
  function wash(x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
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
    fill("M45 25 C92 43 139 63 167 38 C184 23 177 9 154 12 C168 0 192 5 192 23 C194 53 150 76 108 62 Q71 56 45 38Z",coal);
    fill("M66 35 C112 50 153 65 178 31 C165 65 122 67 66 40Z","#bf7849");
    line("M109 56 Q153 69 178 42 M149 65 Q174 58 183 48","#80523a",.8);
    }
    c.restore();
    c.save();
    c.translate(246+p.hip,242);
    c.transform(1,0,-p.weight*.005,1,0,0);
    c.translate(0,-65);
    c.scale(1+.012*p.breath,1);
    const back="M-91 51 C-93 30-78 24-76 6 C-72-19-49-33-14-35 C35-42 68-20 76 5 C81 20 97 36 94 52 Q88 67 67 64 L-62 65 Q-88 65-91 51Z";
    const backPath=animeStyle
      ?"M-73 50 C-78 31 -65 14 -58 4 C-38 -10 28 -13 55 0 C73 13 78 32 71 50 Q62 63 40 62 L-44 63 Q-68 62 -73 50Z"
      :back;
    fill(backPath,animeStyle?wash(-62,-30,42,63,"#f0ae5d","#c4683d","#8f482f")
      :wash(-62,-34,42,66,"#efba79","#c27c47","#855034","#493228"));
    if(animeStyle)line(backPath,coal,2.4);else inkEdge(back,1.7);
    fill("M-79 29 Q-69 1-44-13 Q-56 4-57 18Z M71 1 Q62-10 42-16 Q60 0 68 19Z",animeStyle?"#ad5333":soot);
    line("M-85 54 q8-9 24-9 m-19 13 13-6 M66 52 q11-7 21 3",animeStyle?"#ffc580":"#d19160",1.4);
    c.restore();
    c.save();
    c.translate(246+p.weight*.96,197+p.lean*.48);
    c.rotate(p.roll*.56);
    const shoulder=animeStyle
      ?"M-59 6 C-63 -8 -52 -29 -33 -40 Q-8 -51 20 -45 C42 -40 57 -25 60 -4 Q64 18 46 31 Q22 41 0 36 Q-35 36 -59 6Z"
      :"M-66 7 C-72-8-56-34-36-44 Q-12-55 22-48 C49-44 66-26 67-3 Q72 24 48 34 Q12 45-30 37 Q-58 34-66 7Z";
    fill(shoulder,animeStyle?wash(-25,-44,34,34,"#f6b05c","#de8244","#b75c37")
      :wash(-35,-44,27,34,"#e7ab68","#b77744","#6e3c2a","#392820"));
    if(animeStyle){
      fill("M35 -35 C55 -24 62 -3 55 16 Q49 28 38 34 Q48 15 45 -2 Q42 -22 29 -35Z","#c86c3d");
      fill("M-48 -28 Q-38 -37 -25 -40 Q-36 -29 -40 -14Z","#ffd28c99");
      const bib="M-26 -25 Q-8 -36 12 -33 Q28 -31 30 -18 Q34 -3 22 11 Q13 25 0 30 Q-15 23 -22 10 Q-33 -4 -26 -25Z";
      fill(bib,wash(0,-30,0,30,"#fff9e9","#ffe9c6","#eecb98"));
      line(bib,"#9a5a3c",1.4);
      line("M-31 -11 q5 13 16 22 M31 -10 q-5 13 -16 22","#a85a39",2.1);
      line("M-43 -15 Q-36 4 -40 22 M43 -14 Q36 6 40 22",coal,1.7);
      line("M-20 -12 q10 8 20 0 M-16 2 q8 7 17 0 M-10 15 q5 4 10 0","#d8a36c",1.5);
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
    const aperture=Math.min(1,.06+Math.abs((t+1.6)%4.7-.15)/.145);
    const face=`M-73-9 C-68-46-38-60-8-59 C30-63 63-48 70-18
      L76-7 71-7 78 7 71 8 Q73 26 54 38 L48 37 45 44 38 43
      Q8 61-28 48 L-34 45-40 46-45 40 Q-65 35-71 17 L-78 18-73 9-79 10Z`;
    fill(face,fur);
    c.save();c.clip(new Path2D(face));
    fill("M-16-60 Q-13-42-2-26 Q4-47 10-60Z M-34-54 Q-31-39-21-33 L-25-57Z M26-57 Q25-42 16-34 Q33-42 36-54Z",coal);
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
    c.save();c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,560,386);
    c.lineCap=c.lineJoin="round";
    c.translate(32.5,0);
    body(p);peripherals(c,p,animeStyle?"anime":"ink");
    paw(p,-1,p.left);paw(p,1,p.right);
    if(!animeStyle)head(p,t);
    c.restore();
  };
}
