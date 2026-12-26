// Original brush shapes in local coordinates. The same drawings are used on
// the curved heads in Three, the family notes and the lanterns along the route.
const coal = "#211825", ivory = "#fff1cd", gold = "#ffca61";
export const neighbours = [
  { coat: 0xc1432b, cap: 0x8e2219, hair: "#37252a", skin: "#f1b080" },
  { coat: 0x17665e, bun: true, hair: "#241a24", skin: "#f3b189" },
  { coat: 0xd1802f, cap: 0x583046, hair: "#39242a", skin: "#df936a" },
  { coat: 0x903347, bun: true, hair: "#483641", skin: "#f3b888" },
  { coat: 0x304d66, cap: 0xb73323, hair: "#262130", skin: "#de9163" },
  { coat: 0xe06548, bun: true, hair: "#392622", skin: "#fed0a1" },
  { coat: 0x555b80, bun: true, hair: "#645565", skin: "#eaa078" },
];
export const townsfolk = { square:0, turn:0, tea:3, drum:2, gong:2, kueh:6, finale:1, card:3, terrace:1 };
const inks = [
  ["#cf2919","#1e1c22"], ["#151a2a","#bb281e"], ["#0d554e","#1f1e23"],
  ["#982b30","#1e1722"], ["#191624","#b45321"], ["#193460","#ad2c19"],
];
export function paint(ctx) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  function shape(d, fill, stroke, width = 1) {
    const path = new Path2D(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
  }
  function oval(x, y, a, b, color, angle = 0) {
    ctx.beginPath(); ctx.ellipse(x,y,a,b,angle,0,Math.PI*2); ctx.fillStyle = color; ctx.fill();
  }
  function mirror(fn) {
    for (const side of [-1,1]) {
      ctx.save(); ctx.scale(side,1); fn(side); ctx.restore();
    }
  }
  return { shape, oval, mirror };
}

// Normalised forehead to chin is -100..100. Keep the eyes well apart and
// high-contrast so both rows read even in the wide opening shot.
export function drawHead(ctx, index, dancer, asleep = false) {
  const { shape, oval, mirror } = paint(ctx);
  const person = neighbours[index];
  const [vermilion, dark] = inks[index % inks.length];
  const cheeks = ctx.createRadialGradient(0,-9,8,0,4,114);
  cheeks.addColorStop(0, dancer ? "#fffbe7" : "#ffdaac");
  cheeks.addColorStop(.79, dancer ? "#fce7c0" : person.skin);
  cheeks.addColorStop(1, dancer ? "#d59773" : "#bd6446");
  ctx.fillStyle = cheeks; ctx.fillRect(-105,-105,210,210);
  if (dancer) {
    shape("M-96 -80Q0 -112 96 -80L101 -31Q89 -52 75 -53Q36 -57 17 -22L0 -2L-17 -22Q-36 -57 -75 -53Q-89 -52 -101 -31Z",vermilion);
    mirror(() => {
      shape(index % 2 ? "M10 -27Q29 -36 52 -68Q45 -42 83 -65Q77 -37 45 -41Q29 -40 10 -27" :
        "M10 -24Q35 -61 90 -75Q41 -50 50 -34Q26 -40 10 -24",ivory);
      shape("M5 11Q11 -12 30 -16Q59 -20 80 -43Q79 -15 54 -8Q83 -17 92 -38Q92 8 60 22Q27 24 26 12Z",vermilion);
      shape(index % 3 === 1 ? "M7 5Q18 -22 46 -31Q63 -33 70 -45Q67 -23 50 -20Q20 -15 7 5Z" :
        "M5 1Q14 -27 39 -27Q64 -24 80 -51Q72 -23 51 -19Q24 -18 5 1Z",dark);
      shape("M9 12Q20 -9 45 -9Q62 -9 76 -23Q68 -2 57 4Q64 8 69 7Q46 25 18 16Z",coal);
      shape("M17 9Q33 -5 55 -3Q49 12 35 13Q24 13 17 9Z","#fffce5");
      oval(35,5,8.8,9,coal); oval(32,2,2.5,2.6,"#fff8da");
      shape("M14 19Q47 28 80 1Q81 40 51 39Q34 40 41 53Q16 37 52 30Q28 36 14 19Z",vermilion);
      if (index % 3 === 0) shape("M93 -10Q90 32 62 45Q36 50 36 70Q24 52 52 43Q78 34 93 -10Z",dark);
      if (index % 3 === 1) shape("M75 23Q91 5 94 6Q85 57 39 75Q61 59 58 46Z",dark);
      if (index % 3 === 2) shape("M35 50Q77 32 88 10Q75 50 51 54Q31 55 36 72Q24 66 35 50Z",dark);
      shape("M8 -7Q6 13 16 23Q27 35 4 38L17 31Q6 28 8 -7Z",coal);
      oval(11,32,5,2.8,coal,.06);
      oval(60,23,2.7,2.7,gold);
    });
    shape(index % 2 ? "M0 -13Q-18 -46 0 -59Q18 -46 0 -13Z" : "M0 -56L12 -36L0 -14L-12 -36Z",ivory);
    shape("M0 -49L5 -37L0 -25L-5 -37Z",dark);
    shape("M-29 52Q-9 43 0 47Q9 43 29 52Q13 71 0 68Q-16 69 -29 52Z","#ac211f");
    shape("M-22 52Q0 55 22 52Q3 68 -22 52",coal);
    shape("M-16 52Q0 53 16 52Q5 59 -16 52","#fff9df");
    shape("M-21 73Q0 82 21 73Q5 94 -21 73Z",dark);
  } else {
    const older = index === 3 || index === 6;
    const hair = person.hair;
    shape(index % 2 ? "M-99 -92H99V11Q85 -54 29 -63Q10 -30 -50 -34L-39 -44Q-83 -28 -99 18Z" :
      "M-99 -97H99V12Q77 -33 63 -41L54 -27L46 -54Q4 -31 -27 -38L-22 -47Q-73 -26 -83 -33L-99 16Z",hair);
    mirror(() => {
      oval(55,31,19,8.7,"#dc765b8a",-.16);
      shape(older ? "M16 -9 Q40 -25 62 -9" : "M16 -10 Q39 -25 65 -12",null,hair,older?4:6);
      if (asleep) shape("M17 10Q33 16 53 7",null,coal,5);
      else {
        oval(35,9,15,12,"#ffefd4");
        oval(34,9,10,13.7,coal); oval(34,14,5,4.7,"#744028");
        oval(30,4,3.9,4.3,"#fff9de"); oval(38,13,1.9,2,"#ffda86");
        shape("M18 6Q34 -10 56 1",null,coal,3.8);
      }
      if (older) shape("M56 14l10 2M51 21l8 5",null,"#b56a4f",2);
      if (index === 3) {
        shape("M8 3Q8 -6 31 -6L62 -5Q72 -5 66 13Q63 34 37 33Q15 34 10 19Z","#fffdd518","#633023",4.4);
        shape("M68 1L99 -11M1 6L10 6",null,"#633023",4);
      }
      if (index === 2) shape("M0 47Q14 33 37 47Q19 54 0 47",hair);
    });
    shape("M1 15Q0 24 -5 29Q-3 34 5 32",null,"#bb6946",3.8);
    shape(older ? "M-23 51Q0 65 24 50Q10 71 -23 51" : "M-26 47Q0 59 27 46Q3 80 -26 47", "#992d2b");
    if (!older) shape("M-19 50Q-3 54 19 49Q8 60 -19 50","#fff9dd");
  }
}

export function drawMark(c, id, color = "#942e1e", ground = "#fff3cf") {
  const { oval, shape } = paint(c);
  c.save();
  if (id === 0) {
    for (let i=0;i<5;i++) {
      oval(0,-14,9.5,11,color); oval(0,-14,1.36,4,ground);
      c.rotate(Math.PI * 2/5);
    }
    oval(0,0,6.2,6.2,color); oval(0,0,3.4,3.4,ground);
  } else if (id === 1) {
    for (let i=0;i<2;i++) {
      shape("M-22 -1Q-24 -31 11 -11L21 -18L18 -7L21 1L10 -5Q-7 4 -22 -1",color);
      oval(-14,-9,2.3,2.3,ground);
      shape("M-6 -15Q-10 -8 -3 -4",null,ground,2.4);
      c.rotate(Math.PI);
    }
  } else {
    for (let i=0;i<4;i++) {
      shape("M0 -22C17 -22 13 -10 0 0C-13 -10 -17 -22 0 -22Z",null,color,5.5);
      c.rotate(Math.PI/2);
    }
  }
  c.restore();
}

// Cut-paper medallions. Each one stays readable on a narrow lantern as
// well as in the small hint in the player's basket.
export function drawLantern(c,gate,id) {
  if (!gate) return drawMark(c,id);
  const {oval,shape}=paint(c);
  const red="#962a16",paper="#ffdf9f";
  c.save();
  if (gate===1 && id===0) {
    for (const d of [-1,1]) {
      c.save();c.translate(d*9,4);c.scale(d,1);
      oval(0,0,12.4,12,red);
      shape("M0 -11 Q0 -17 12 -19 Q8 -12 0 -11Z",red);
      shape("M9 -4Q10 3 5 6",null,paper,1.6);c.restore();
    }
  } else if (gate===1 && id===1) {
    oval(0,2,15,13,red);oval(0,-11,12,3.3,red);oval(0,-15,3,3,red);
    shape("M-10 -1L-23 -10 Q-23 1 -11 6Z",red);
    shape("M9 -3C25 -15 25 11 11 8",null,red,3.6);
    shape("M-9 -7L9 -7M-12 7Q0 13 12 7",null,paper,1.6);
  } else if (gate===1) {
    shape("M0 -23C-8 -12 -24 -6 -21 6C-19 21 -3 18 0 16C5 19 19 21 21 6C24 -6 8 -12 0 -23Z",red);
    c.scale(.51,.51);c.translate(0,5);drawMark(c,0,paper,red);
  } else if (id===0) {
    for(const d of [-1,1]) {
      c.save();c.rotate(.72*d);
      shape("M-3 -25H3V23H-3Z",red);
      shape("M-3 -20H3M-3 10H3M-3 15H3",null,paper,1.7);c.restore();
    }
  } else if (id===1) {
    shape("M-19 -7 Q-22 1 -17 14Q0 22 17 14Q22 1 19 -7Z",red);
    oval(0,-6,20,10,red);oval(0,-6,16.6,6,paper);
    for(let i=-2;i<=2;i++) oval(6.9*i,9.5-i*i*.8,1.5,1.5,paper);
  } else {
    shape("M-12 -12L0 -23L12 -12",null,red,2.8);
    oval(0,2,19,19,red);oval(0,2,15.5,15.5,paper);oval(0,2,12.9,12.9,red);
    oval(0,2,5,5,paper);
  }
  c.restore();
}
