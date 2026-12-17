function real(canvas) {
  const c = canvas.getContext("2d");
  const bodyDraw = ink(canvas, true);
  const sprite = document.createElement("canvas");
  sprite.width = 400;
  sprite.height = 296;
  const g = sprite.getContext("2d");

  function fill(ctx, d, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  function line(ctx, d, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(d));
  }
  function shade(ctx, x, y, r, ...colors) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  g.setTransform(2, 0, 0, 2, 200, 176);
  g.lineCap = "round";
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    fill(g, "M22-43 Q38-69 61-81 Q69-82 68-56 L65-20Z",
      shade(g, 50, -58, 42, "#e4a25a", "#99532e", "#593322"));
    fill(g, "M34-44 Q49-65 61-72 Q65-56 59-33Z",
      shade(g, 54, -58, 25, "#d99483", "#9d5a50", "#58332e"));
    for (let i = 0; i < 13; i++) {
      const x = 34 + i * 2;
      line(g, `M${x} -39 q5 -8 3 ${-12 - i % 4}`, "#ffe0b475", .6);
    }
    g.restore();
  }

  const face = "M0-57 C39-60 65-37 69-9 Q78 14 66 29 C56 47 24 54 0 54 C-24 54-56 47-66 29 Q-78 14-69-9 C-65-37-39-60 0-57Z";
  fill(g, face, shade(g, -22, -27, 105, "#f7cd8b", "#dd914d", "#9d532e", "#59351f"));
  g.save();
  g.clip(new Path2D(face));
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    fill(g, "M3-61 Q5-44 1-28 Q14-40 15-61Z M23-58 Q22-43 15-34 Q31-42 34-56Z M72-7 Q53-3 47 4 Q61 0 76 5Z M75 11 Q55 13 48 20 Q63 16 73 24Z", "#71391f9c");
    fill(g, "M0 16 Q15 5 31 16 Q49 30 30 42 Q9 52 0 43Z",
      shade(g, 16, 25, 30, "#fff4d8", "#f0c992", "#df9a5500"));
    g.restore();
  }

  let seed = 41;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 4400; i++) {
    const x = random() * 150 - 75, y = random() * 116 - 60;
    const dx = (x / 20) * (y < -29 ? -.45 : 1);
    const dy = 1.4 + random() * 4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + dx * .35, y + dy * .7, x + dx, y + dy);
    g.strokeStyle = random() < .57 ? "#fff0cd40" : "#4627193b";
    g.lineWidth = .35 + random() * .45;
    g.stroke();
  }
  g.restore();

  line(g, "M0 26 v6 q-6 7-16 3 M0 32 q6 7 16 3", "#5a3529", 1.2);
  fill(g, "M-9 20 Q0 16 9 20 Q8 25 0 28 Q-8 25-9 20Z",
    shade(g, -3, 19, 13, "#cf9385", "#9c5c53", "#512b2a"));
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 5; i++) {
      const x = 15 + i * 2, y = 24 + i * 2;
      g.fillStyle = "#795340";
      g.fillRect(x, y, 1.3, 1.3);
      const whisker = `M${x} ${y} Q53 ${y - 10 + i * 2} ${92 - i * 4} ${17 + i * 8}`;
      line(g, whisker, "#674b3850", 1.25);
      line(g, whisker, "#fff2d6ce", .62);
    }
    g.restore();
  }

  return function draw(p, t) {
    bodyDraw(p, t);
    c.save();
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.translate(278.5 + p.weight, 127 + p.lean * .86 + p.breath * .8);
    c.rotate(p.roll * .56);
    c.lineCap = "round";
    c.drawImage(sprite, -100, -88, 200, 148);

    const open = ease(Math.abs((t + 1.6) % 4.7 - .15) / .145);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const upper = `M12 -5 Q27 ${1 - 33 * open} 49 -11`;
      const eye = upper + ` Q31 ${1 + 16 * open} 12 -5Z`;
      if (open > .02) {
        fill(c, eye, "#39291d");
        c.save();
        c.clip(new Path2D(eye));
        c.translate(30 + p.gaze * side, -7);
        fill(c, "M-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0-28 0",
          shade(c, 0, 2, 15, "#69502c", "#d9a74b", "#a37a37", "#473923"));
        fill(c, "M0-12 Q9 0 0 12 Q-9 0 0-12Z", "#1a1512");
        c.scale(side, 1);
        line(c, "M-5-5 l2-1", "#fff3d4", 2);
        line(c, "M4 3 l.4-.2", "#fff3d488", 1.3);
        c.restore();
        line(c, eye, "#533624", 1.2);
      }
      line(c, upper, "#39251c", 1.7);
      c.restore();
    }
    c.restore();
  };
}
