// Shared originals for the paper pieces, the two lanterns and the printed souvenir.
// No font or image request on the first frame. Work in a 256-unit cutting square.
const paper="#fff5cd", gold="#ffca4b", orange="#ff7737", cinnabar="#c33525";
const teal="#097677", light="#66dfca", plum="#632337", dark="#252034";
const cache=new Map();

export function printArt(index) {
  if(cache.has(index))return cache.get(index);
  const c=document.createElement("canvas");
  c.width=c.height=512;
  const g=c.getContext("2d");
  g.scale(2,2);
  g.lineCap=g.lineJoin="round";
  const paint=(path,fill,stroke,width)=>{
    if(fill){g.fillStyle=fill;g.fill(path);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(path);}
  };
  const line=(d,color,width=4)=>paint(new Path2D(d),null,color,width);
  const shape=(d,color,edge=plum,w=4)=>paint(new Path2D(d),color,edge,w);
  const circle=(x,y,r,fill,stroke,width=3)=>{
    const path=new Path2D();
    path.arc(x,y,r,0,Math.PI*2);
    paint(path,fill,stroke,width);
  };
  function flower(x,y,r) {
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      circle(x+Math.sin(a)*r*.53,y-Math.cos(a)*r*.53,r*.44,cinnabar);
    }
    circle(x,y,r*.27,gold);
  }
  function spark(x,y,r) {
    g.save();g.translate(x,y);g.scale(r,r);
    shape("M0 -1 Q.15 -.12 1 0 Q.15 .12 0 1 Q-.13 .12 -1 0 Q-.15 -.12 0 -1",gold,paper,.17);
    g.restore();
  }
  function eye(x,y,r) {
    circle(x,y,r,paper,plum,4);
    circle(x-r*.13,y,r*.72,dark);
    circle(x-r*.33,y-r*.32,r*.24,"white");
  }
  function border(d) {
    shape(d,paper,plum,17);
    shape(d,paper,paper,13);
  }
  if(index===0) {
    // A leaping koi, double tail and a bank of curled waves.
    const outline="M23 101 Q14 88 34 82 Q55 55 98 59 Q119 25 166 31 Q147 48 174 77 L198 115 Q207 75 239 71 Q242 116 222 137 Q244 146 241 181 Q214 182 199 171 Q192 224 129 214 Q75 239 23 194 Q58 202 67 166 Q35 155 27 124 Q9 120 23 101Z";
    border(outline);
    shape("M80 86 Q110 24 166 31 Q144 50 175 80L175 98Z",cinnabar);
    line("M100 73 Q120 45 141 42M120 71 Q129 56 139 53M143 77 L151 64",gold);
    shape("M182 124 Q208 118 204 98 Q216 79 239 71 Q240 114 214 136 Q238 141 241 181 Q202 182 182 158Z",orange);
    line("M203 134 Q225 118 228 91 M198 144 Q217 146 229 167",gold,5);
    shape("M24 100 Q16 88 34 82 C81 32 168 65 193 112 Q199 126 203 150 C173 147 139 188 77 169 Q37 157 27 121 Q12 120 24 100Z",orange);
    shape("M32 122 Q82 145 125 118 Q155 104 186 124 Q149 170 88 166 Q42 160 32 122",gold,null);
    shape("M39 137 Q80 166 137 140 L164 147 Q81 190 39 137",paper,null);
    line("M87 60 Q121 110 82 151",cinnabar,6);
    line("M94 65 Q123 102 97 137",paper,4);
    for(const [x,y] of [[115,74],[137,82],[113,102],[138,111],[161,101],[157,129]]){
      line("M"+x+" "+y+" q16 12 0 24",cinnabar,5);
      line("M"+(x+7)+" "+(y+4)+" q9 8 0 15",paper,3);
    }
    shape("M94 132 Q122 120 139 168 Q97 169 94 132Z",cinnabar);
    line("M104 138 L126 160",gold);
    eye(64,99,19);
    line("M24 111 Q32 116 40 110",plum);
    circle(70,128,7,cinnabar);
    shape("M24 194 Q57 201 69 167 Q73 199 117 186 C183 163 192 199 166 201 Q145 200 157 188 C139 191 143 216 174 210 Q136 228 115 212 Q57 230 24 194Z",teal);
    line("M49 202 Q74 193 92 205 Q111 214 129 200",light,5);
    circle(43,46,11,light,paper,5);circle(73,28,6,gold,paper);
    spark(191,54,16);spark(206,200,10);
  } else if(index===1) {
    // Ram with spiral horns, a plum blossom and a silk knot.
    border("M44 142 Q0 126 20 76 Q30 51 71 62 Q79 28 106 38 Q132 9 158 39 Q185 31 193 62 Q238 57 240 98 Q246 128 210 146 Q209 172 180 179 Q214 186 228 216 Q197 224 167 210 Q129 236 61 206 L76 171 Q50 170 44 142Z");
    shape("M154 189 Q205 163 228 216 Q191 220 154 204Z",cinnabar);
    line("M205 195 L194 214",gold,5);
    for(const mirror of [false,true]) {
      g.save();
      if(mirror){g.translate(256,0);g.scale(-1,1);}
      shape("M79 145 C15 147 2 81 41 65 Q75 51 99 89Z",gold);
      line("M82 113 C50 157 12 89 52 81 C82 77 76 115 54 108 Q47 104 54 96",cinnabar,9);
      line("M28 85 L37 89 M41 68 L46 79 M64 65 L60 74",paper,4);
      shape("M80 127 Q59 116 33 135 Q49 163 78 143Z",orange);
      g.restore();
    }
    shape("M60 119 C58 66 188 56 196 123 Q209 181 128 190 Q56 187 60 119Z","#ffd397");
    shape("M68 110 Q44 95 69 76 Q66 29 105 38 Q133 9 157 39 Q187 31 191 65 Q221 89 193 111 Q175 126 158 102 Q135 120 117 100 Q101 124 86 109 Q81 117 68 110Z",paper);
    line("M92 82 Q75 69 94 57 M115 73 C99 44 159 40 148 73 Q139 91 124 77 Q118 68 130 65","#e5a64b",5);
    for(const x of [93,163]){
      circle(x,135,8,dark);circle(x-2,132,2.8,"white");circle(x+(x<100?-12:12),152,8,"#f47952");
    }
    line("M115 155 Q122 164 128 154 Q135 164 141 155",plum,4);
    shape("M122 146 L134 146 Q128 156 122 146",plum);
    shape("M70 171 Q124 195 184 172 L193 198 Q122 234 62 205Z",teal);
    line("M71 194 Q118 215 181 191",light,4);
    flower(178,83,21);flower(164,189,20);
    circle(129,209,17,gold,plum,4);
    line("M129 216 V223 M117 211 H141",plum,4);
    spark(36,181,14);spark(215,36,13);
  } else if(index===2) {
    const d="M128 12 L244 128 128 244 12 128Z";
    border(d);shape(d,cinnabar);line("M128 28 L228 128 128 228 28 128Z",gold,5);
    g.fillStyle=paper;g.font='bold 119px "Kaiti SC",STKaiti,serif';g.textAlign="center";g.textBaseline="middle";
    g.fillText("福",128,135);
    flower(130,43,10);flower(130,214,10);
  } else {
    // The lost chime in the park.
    border("M115 55 C77 56 66 88 62 121 L39 163 Q42 181 101 179 Q104 217 131 217 Q157 217 158 179 Q206 182 217 161 L194 126 Q195 75 146 57 Q170 17 130 19 Q93 19 115 55Z");
    circle(130,42,20,teal,plum,4);circle(130,42,9,paper);
    circle(130,183,29,cinnabar,plum);circle(130,183,18,gold);
    shape("M39 164 Q59 148 64 112 C68 36 183 35 192 113 Q193 138 217 162 Q141 198 39 164Z",gold);
    line("M63 147 Q125 169 193 147",cinnabar,10);
    line("M94 84 Q80 96 80 124",paper,8);
    flower(134,112,27);spark(214,73,18);spark(40,58,14);
  }
  cache.set(index,c);
  return c;
}
