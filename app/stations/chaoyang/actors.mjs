import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, mix } from "./district.mjs";

import { neighbours, drawHead, drawMark } from "./paint.mjs";
import { dyes } from "./errand.mjs";
import { spacing } from "./encore.mjs";

// Stylised performers. Painted features and costume are fixed for each role.
// Nothing here reproduces a named team or lets a player edit a traditional face.
const ink=0x322631, coalHair=0x281b25, ivory=0xffdfae, red=0xbe3621, gold=0xefad48;
const edge=0xf0ae58, dark=0x242837;
const skinTones = neighbours.map(n=>parseInt(n.skin.slice(1),16));
const sash = dyes.map(value=>new T.Color(value).multiplyScalar(1.88).getHex());
const Y = new T.Vector3(0, 1, 0);

function pieces(build) {
  const parts = [];
  function add(geometry, shade, x, y, z, w, h, d, roll = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.scale(w, h, d);
    g.rotateZ(roll);
    g.translate(x, y, z);
    g.deleteAttribute("uv");
    const colour = new T.Color(shade);
    const values = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) colour.toArray(values, i);
    g.setAttribute("color", new T.BufferAttribute(values, 3));
    parts.push(g);
  }
  const ell = (...a) => add(new T.SphereGeometry(1, 10, 7), ...a);
  const tube = (c, x, y, z, radius, h, top = 1, roll = 0, depth = 1) =>
    add(new T.CylinderGeometry(top, 1, 1, 10), c, x, y, z, radius, h, radius * depth, roll);
  const block = (...a) => add(new T.BoxGeometry(1, 1, 1), ...a);
  build({ ell, tube, block });
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return merged;
}

function visitor({ coat, cap, bun, hair, skin }, index) {
  return pieces(({ tube, ell, block }) => {
    const scarf = cap || (index === 3 ? 0xf0b58a : 0xffc65e);
    tube(coat, 0, .289, 0, .253, .61, .81, 0, .737);
    ell(coat, 0, .514, 0, .26, .14, .18);
    tube(dark, 0, .019, 0, .256, .04, 1, 0, .74);
    for (const h of [.045,.079]) tube(scarf, 0,h,0,.257-h*.074,.013,1,0,.748);
    tube(skin,0,.637,0,.126,.244);
    if (index === 6 || index === 2) {
      const apron = index === 6 ? 0xf7d5a4 : 0x493451;
      block(apron,0,.192,.184,.349,.428,.026);
      block(red,0,.184,.203,.102,.102,.018,Math.PI/4);
      for (const d of [-1,1]) block(apron,d*.144,.463,.134,.049,.215,.062,-d*.15);
    } else {
      block(scarf,.089,.477,.174,.071,.24,.019,.17);
      for (let j=0;j<3;j++) {
        const z = .19-j*.006;
        block(0xfbc879,0,.173+j*.102,z,.084,.013,.017);
        for (const d of [-1,1]) ell(gold,.036*d,.173+j*.102,z,.015,.018,.014);
      }
    }
    // Exposed ears, earrings, hair behind the painted face and a cloth collar.
    for (const s of [-1,1]) {
      ell(skin, .215*s,.833,.008,.042,.062,.042);
      ell(0xd6805e,.224*s,.833,.046,.021,.033,.014);
      if (bun) ell(gold,.22*s,.764,.03,.019,.024,.019);
    }
    ell(hair,0,.894,-.072,.256,.256,.182);
    ell(hair,0,1.014,-.017,.242,.146,.217);
    tube(scarf,0,.626,0,.191,.115,.9,0,.96);
    if (bun) {
      ell(hair,.043,1.103,-.106,.145,.123,.137);
      tube(red,.043,1.081,-.107,.136,.045);
      block(0xf9ce62, .125,1.109,-.066,.285,.016,.014,.383);
      for (let i=0;i<5;i++)
        ell(index === 6 ? 0xffac78 : 0xeb4841,.19+.032*Math.cos(i*1.257),1.078+.032*Math.sin(i*1.257),.063,.028,.028,.029);
      ell(gold,.19,1.078,.092,.019,.02,.017);
    } else if (cap) {
      ell(cap,0,1.031,-.032,.258,.164,.234);
      tube(ivory,0,1.008,-.017,.26,.063,1,0,.919);
      tube(gold,0,1.046,-.017,.259,.018,1,0,.916);
      ell(cap,0,1.213,-.029,.057,.052,.057);
      block(cap,0,1.012,.224,.067,.067,.024,Math.PI/4);
      ell(gold,0,1.012,.247,.021,.021,.022);
    }
  });
}

const jackets = [0xc52d20,0x234570,0x0a5c57,0x931f2d,0x253249,0xb13420];
const kerchiefs = [0xcb2720,0x223e66,0xa32720,0x741936,0x35324b,0xb62d20];

function dancerBody(index) {
  const coat = jackets[index], kerchief = kerchiefs[index];
  return pieces(({ tube, ell, block }) => {
    tube(coat,0,.272,0,.267,.635,.84,0,.718);
    ell(coat,0,.509,0,.281,.143,.19);
    tube(0x322331,0,.609,0,.182,.104,.93,0,.86);
    tube(edge,0,.567,0,.214,.017,1,0,.84);
    tube(0x9f2e26,0,.675,0,.133,.104);
    for (const s of [-1,1]) {
      block(edge,.101*s,.427,.161,.033,.355,.026,-.531*s);
      block(0x461b1f,.116*s,.43,.16,.013,.325,.027,-.531*s);
      for (let i=0;i<3;i++) {
        const x=(.138+i*.028)*s, y=.274+i*.034;
        ell(edge,x,y,.136-i*.021,.027,.017,.016,s*.23);
        ell(edge,x,y+.104,-.144+i*.02,.028,.017,.016,s*.23);
      }
      ell(0xedaf82,s*.218,.834,0,.047,.061,.043);
      ell(coalHair,.205*s,.875,-.053,.041,.119,.084);
      block(kerchief,.164*s,.848,-.202,.092,.446,.052,.38*s);
      block(edge,.238*s,.671,-.201,.096,.021,.052,.38*s);
      ell(gold,.228*s,.803,.029,.022,.026,.022);
    }
    for (const h of [-.017,.012,.225]) tube(edge,0,h,0,.27-h*.06,.014,1,0,.738);
    for (let i=0;i<3;i++) {
      block(edge,0,.252+i*.057,.18,.081,.011,.021);
      ell(ivory,0,.252+i*.057,.198,.011,.012,.009);
    }
    ell(coalHair,0,.904,-.056,.24,.247,.181);
    ell(kerchief,0,1.017,-.026,.251,.138,.224);
    tube(kerchief,0,1.014,0,.255,.081,1,0,.91);
    for (const h of [.973,1.053]) tube(edge,0,h,0,.256,.013,1,0,.909);
    block(gold,0,1.019,.236,.066,.066,.014,Math.PI/4);
    ell(red,0,1.019,.248,.018,.018,.014);
    for (let i=-2;i<=2;i++) {
      const y=1.173-.023*Math.abs(i)-.014*i*i;
      const col = Math.abs(i)===1 ? (index%2?0xf39738:0xffdb87) : 0xe63621;
      ell(col,.114*i,y,0,.079,.089,.076);
      for (let k=0;k<6;k++) ell(col,.114*i+.054*Math.sin(1.047*k),y+.063*Math.cos(1.047*k),
        .041,.033,.031,.034);
      ell(gold,.114*i,y,.074,.017,.017,.013);
    }
    block(edge,0,.374,-.18,.134,.134,.016,.785);
    block(coat,0,.374,-.189,.088,.088,.016,.785);
  });
}

// Crooked fingers wrap the staves. A strong rim on the basket, a bent
// handle and a little weave keep the year gift legible even from the stands.
function grip(side) {
  return pieces(({ell})=>{
    ell(0xe39763,0,0,0,.077,.079,.069);
    for (let i=0;i<4;i++) ell(0xf1ad78,-.004*side,.046-i*.031,.039,.059,.022,.044,side*.109);
    ell(0xffbf87,-.048*side,.021,.051,.033,.044,.039,-.43*side);
  });
}

// A spread palm is visible over the counter. Rotate at the wrist while the
// elbow follows the rest of the arm, so the wave reads at street scale.
function openPalm() {
  return pieces(({ell})=>{
    ell(0xffeee1,0,.022,0,.067,.074,.04);
    for (let i=0;i<4;i++) {
      const dx=i-1.5;
      ell(0xfff5e9,dx*.034,.104-Math.abs(dx+.5)*.01,.004,.017,.052,.017,-dx*.122);
    }
    ell(0xfff5e9,-.07,.044,.018,.025,.049,.024,.69);
  });
}

// Two forked, gold-edged silk streamers share one small dynamic surface.
// The knots follow the actual sticks. The loose ends lag behind each swing.
function prizeSilk(scene) {
  const segments=9;
  const position=new T.BufferAttribute(new Float32Array(4*(segments+1)*2*3),3);
  position.setUsage(T.DynamicDrawUsage);
  const colours=[],indices=[];
  for (let ribbon=0;ribbon<4;ribbon++) {
    for (let i=0;i<=segments;i++) {
      const v=colours.length/3;
      colours.push(...new T.Color(i===segments ? 0xffb34f : 0xfa3423).toArray(),
        ...new T.Color(i===segments ? 0xffdf71 : i%4===1 ? 0xff8058 : 0xa60d0b).toArray());
      if (i) indices.push(v-2,v-1,v,v,v-1,v+1);
    }
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute("position",position);
  surface.setAttribute("color",new T.Float32BufferAttribute(colours,3));
  surface.setIndex(indices);
  const mesh=new T.Mesh(surface,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  mesh.visible=false;
  scene.add(mesh);
  const p=new T.Vector3();
  return {
    clear() { mesh.visible=false; },
    tie(knot,side,phase,angle) {
      mesh.visible=true;
      let k=side<0 ? 0 : (segments+1)*4;
      for (const end of [-1,1]) {
        for(let i=0;i<=segments;i++) {
          const t=i/segments;
          const delay=phase-3.5*t+end*.36;
          const flutter=Math.sin(delay);
          const x=side*t*(.14+end*.113+.117*flutter);
          const y=-t*(.415-end*.066-.067*Math.cos(delay));
          const z=t*(.106+.063*Math.sin(2*delay));
          for (const edge of [-1,1]) {
            p.set(x+edge*.032,y+edge*side*.012,z+edge*.021*flutter).applyQuaternion(angle).add(knot);
            position.setXYZ(k++,p.x,p.y,p.z);
          }
        }
      }
      position.needsUpdate=true;
    },
  };
}

function hamper() {
  return pieces(({ell,tube,block})=>{
    tube(0x982718,0,.216,.5,.176,.186,1.18);
    for(let j=0;j<6;j++) tube(j%2?0xb43625:0xf7a33b,0,.143+j*.032,.5,.183+j*.005,.01,1);
    for (let j=0;j<18;j++){
      const a=j*Math.PI/9;
      tube(0xef8a36,.194*Math.sin(a),.226,.5+.194*Math.cos(a),.006,.198);
    }
    tube(gold,0,.324,.5,.21,.033,1);
    tube(0x69211a,0,.345,.5,.193,.011,1);
    for(const d of [-1,1]) {
      ell(0xff8719,d*.081,.398,.52,.088,.078,.089);
      ell(0x3b783c,d*.105,.473,.518,.046,.014,.031,d*.26);
    }
    for(let i=0;i<=18;i++){
      const a=Math.PI*i/18;
      block(i%2?0xffc459:0xb72c1e,.18*Math.cos(a),.344+.18*Math.sin(a),.473,.026,.036,.033,a);
    }
    block(gold,0,.235,.699,.108,.108,.012,.785);
    block(0xb81f11,0,.235,.712,.089,.089,.012,.785);
    for(let j=0;j<5;j++) ell(gold,.023*Math.sin(j*1.257),.235+.023*Math.cos(j*1.257),.72,.013,.013,.008);
  });
}

// Project ink onto a rounded head. Front-facing UVs keep the brush strokes
// crisp over both cheekbones; the back is hidden by the sculpted hair.
function paintedMesh(scene,index,dancer) {
  const canvas = document.createElement("canvas");
  canvas.width = dancer ? 384 : 256;
  canvas.height = dancer ? 384 : 512;
  const ctx = canvas.getContext("2d");
  for (const asleep of (dancer?[false]:[false,true])) {
    ctx.save();
    ctx.translate(canvas.width/2,canvas.width*(asleep ? .5 : 1.5-Number(dancer)));
    ctx.scale(canvas.width/200,canvas.width/200);
    drawHead(ctx,index,dancer,asleep);
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.SphereGeometry(1,24,18);
  const { position,uv } = geo.attributes;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    uv.setXY(i,(1+x)/2,(1+y)/(dancer ? 2 : 4));
    const bridge = Math.exp(-x*x*95 - (y+.19)**2*30);
    position.setXYZ(i,x*(1+.091*Math.min(y+.07,0)),y,z>0?z+bridge*.14:z);
  }
  geo.computeVertexNormals();
  const m = new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xfff7e6,emissiveIntensity:.435});
  return batch(scene,geo,dancer?16:64,m);
}

function crest(scene,id) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 144;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle="#f7ca67"; ctx.fillRect(0,0,144,144);
  ctx.translate(72,72); ctx.scale(2.44,2.44);
  drawMark(ctx,id,"#812314","#f7ca67");
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
  return batch(scene,new T.CircleGeometry(1,24),16,new T.MeshBasicMaterial({map}));
}

function batch(scene, geo, capacity, material) {
  const mesh = new T.InstancedMesh(geo, material, capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}

export const hosts = {
  square: [7.69, -10.36, 0], turn: [-6.38, -39.86, 0],
  drum: [-16.68, -15.32, 2], card: [57.7, -27.9, 3],
  kueh: [-10.12, 16.84, 6], tea: [-18.17, -3.22, 3], gong: [-16.11, -31.87, 2],
  terrace: [21.91, -18.03, 1], finale: [96.3, -59.74, 1],
};

function shadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#391d1acd"); g.addColorStop(.53, "#32181a66");
  g.addColorStop(1, "#231a1700");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

export function troupe(scene, route) {
  const fabric = new T.MeshLambertMaterial({ vertexColors: true });
  const colour = new T.MeshLambertMaterial();
  const brocade = new T.MeshLambertMaterial({ vertexColors:true, emissive:0x441701, emissiveIntensity:.34 });
  const people = neighbours.map((p,i) => batch(scene,visitor(p,i),64,fabric));
  const skinFaces = neighbours.map((p,i) => paintedMesh(scene,i,false));
  const heroes = jackets.map((p,i) => batch(scene,dancerBody(i),16,brocade));
  const faces = jackets.map((p,i) => paintedMesh(scene,i,true));
  const crests = [0,1,2].map(id => crest(scene,id));
  const hands=[-1,1].map(side=>batch(scene,grip(side),20,fabric));
  const gift=batch(scene,hamper(),1,brocade);
  const palm=batch(scene,openPalm(),32,fabric);
  const silk=prizeSilk(scene);
  const joint = batch(scene, new T.SphereGeometry(1, 7, 5), 660, colour);
  const part = batch(scene, new T.CylinderGeometry(.88, 1, 1, 8), 1270, colour);
  const shade = batch(scene, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 106,
    new T.MeshBasicMaterial({ map: shadeTexture(), transparent: true, opacity: .64, depthWrite: false }));
  const batches = [...people, ...heroes, ...faces, ...skinFaces, ...crests, ...hands, palm, gift, joint, part, shade];
  const tint = new T.Color(), v = new T.Vector3(), q = new T.Quaternion(), matrix = new T.Matrix4();
  const mid = new T.Vector3(), size = new T.Vector3(), up = new T.Vector3();
  const rot = new T.Quaternion(), facing = new T.Quaternion();
  const identity = new T.Quaternion();
  function place(mesh, centre, orientation, sx, sy, sz, c) {
    matrix.compose(centre, orientation, size.set(sx, sy, sz));
    mesh.setMatrixAt(mesh.count, matrix);
    if (c !== undefined) mesh.setColorAt(mesh.count, tint.setHex(c));
    mesh.count++;
  }
  function rod(a, b, r, c) {
    v.subVectors(b, a);
    const length = v.length();
    q.setFromUnitVectors(Y, v.normalize());
    mid.addVectors(a, b).multiplyScalar(.5);
    place(part, mid, q, r, length + .018, r, c);
  }
  const pointPool = Array.from({ length: 74 }, () => new T.Vector3());
  let cursor, cameraX, cameraY;
  function person(x, y, yaw, who, t, scale, pose = "rest", stride = 0, regalia) {
    cursor = 0;
    const dancer = who < 0, role = -who-1;
    const figure = regalia?.cue;
    const moving = dancer && (pose === "dance" || !!figure);
    const signal = figure?.move ?? 1;
    const reach = figure?.reach ?? 0;
    const thread = regalia?.band ?? (role+1)%3;
    const badge = regalia?.mark ?? (role+2)%3;
    const skin = dancer ? 0xf3ac78 : skinTones[who];
    const wave = pose === "wave", beat = pose === "beat", stroll = pose === "walk";
    facing.setFromAxisAngle(Y, Math.PI - yaw);
    const height = scale * (dancer ? 1.024 : .95);
    const base = moving ? .804 + .068 * Math.abs(Math.sin(t)) : .803 + Math.sin(t) * .009;
    const jacket = dancer ? jackets[role] : neighbours[who].coat;
    const pants = dancer ? 0x292434 : dark;
    function pt(dx, h, dz) {
      const p = pointPool[cursor++].set(dx, h, dz).multiplyScalar(height).applyQuaternion(facing);
      p.x += x; p.y += .086; p.z -= y;
      return p;
    }
    place(shade, pt(0, -.007, 0), identity, 1.36 * height, 1, .86 * height);
    const lean = figure ? (1-signal)*.118*reach : (moving ? .086 : .016) * Math.sin(t);
    const bow=regalia?.nod || 0;
    rot.copy(facing).multiply(q.setFromAxisAngle(up.set(0,0,1),lean));
    if (bow) rot.multiply(q.setFromAxisAngle(up.set(1,0,0),bow));
    place(dancer ? heroes[role] : people[who], pt(0,base,0), rot, height,height,height);
    const head = pointPool[cursor++].set(0,.843,.048).multiplyScalar(height).applyQuaternion(rot);
    head.x+=x; head.y+=.086+base*height; head.z-=y;
    place(dancer ? faces[role] : skinFaces[who],head,rot,.22*height,.236*height,.19*height);
    if (dancer) {
      const color = sash[thread];
      rod(pt(0,base+.045,0),pt(0,base+.18,0),.274*height,color);
      for (const h of [.04,.184]) rod(pt(0,base+h,0),pt(0,base+h+.003,0),.276*height,gold);
      const sway = moving ? .095*Math.sin(t+.7) : .011*Math.cos(t);
      for (const sign of [-1,1]) {
        const end = pt(-.32 - sign*.06 + sway,base-.25+sign*.065,-.065);
        rod(pt(-.17,base+.138,.16),end,.048*height,color);
        rod(end,pt(-.338-sign*.06+sway,base-.292+sign*.065,-.075),.048*height,gold);
      }
      place(joint,pt(0,base+.117,.238),facing,.108*height,.108*height,.049*height,0x642719);
      place(crests[badge],pt(0,base+.117,.292),facing,.095*height,.095*height,.095*height);
    }
    for (const sign of [-1, 1]) {
      const f = t + (sign < 0 ? Math.PI : 0);
      const lift = Math.max(0, Math.sin(f)) * (stroll ? .24 : 1);
      const foot = pt(sign * (dancer ? .278 : .151), .073 + .279 * lift * stride,
        .047 + stride * .278 * Math.cos(f));
      const knee = pt(sign * (dancer ? .269 : .142), base * .53 + .155 * lift * stride,
        dancer ? .15 + .19 * lift * stride : stroll ? .118 + .133 * Math.cos(f) : .061);
      rod(pt(sign * .136, base + .04, 0), knee, (dancer ? .142 : .113) * height, pants);
      rod(knee, foot, .084 * height, dancer ? 0xeed2a0 : pants);
      place(joint, knee, facing, .112 * height, .111 * height, .112 * height, pants);
      if (dancer) {
        for (const r of [.22,.41,.6,.79]) {
          rod(pointPool[cursor++].lerpVectors(knee,foot,r),
            pointPool[cursor++].lerpVectors(knee,foot,r+.059),.087*height,r===.22 ? gold : jacket);
        }
        place(joint,pt(sign*.278,.027+.279*lift*stride,.047+stride*.278*Math.cos(f)),
          facing,.108*height,.028*height,.19*height,ivory);
      }
      place(joint, foot, facing, .107 * height, .074 * height, .187 * height, ink);
      const shoulder = pt(sign * .204-lean*.49, base + .492, 0);
      let elbow, hand, knot;
      if (figure) {
        const side = signal-1;
        const cross = side===0;
        const lift = side===sign ? reach : 0;
        const xx = sign*mix(.32,cross ? .188 : sign===side ? .456 : .343,reach);
        const yy = base+mix(.145,cross ? .285 : sign===side ? .798 : .103,reach);
        const z = .29+.104*(cross ? reach : lift);
        elbow=pt(sign*(.361+.115*lift),base+.237+.344*lift,.162);
        hand=pt(xx,yy,z);
        const tip = pt(mix(sign*.494,cross ? -sign*.226 : sign*.721,reach),
          yy + mix(.493,cross ? .347 : .438,reach),z+.068+sign*.041);
        knot=pointPool[cursor++].lerpVectors(hand,tip,-.246);
        rod(knot,tip,.035*height,0xf3ad56);
        rod(hand,pointPool[cursor++].lerpVectors(hand,tip,.242),.038*height,red);
        rod(tip,pointPool[cursor++].lerpVectors(hand,tip,.9),.039*height,red);
      } else if (moving) {
        const strike = Math.pow(.5 + .5 * Math.cos(t * 2), 2);
        const reach = .535 - .432 * strike;
        // Clack below the chin. The lacquer tips separate before the arms
        // lift so the faces stay readable at the front of the file.
        const swing = .405 - .242 * Math.sin(t) + .039 * sign - .242 * strike;
        elbow = pt(sign * (.473 - .113 * strike), base + .255, .181);
        hand = pt(sign * reach, base + swing, .445);
        const tip = pt(sign * (reach-.048-.03*strike),base+swing+.411,.58);
        knot=pt(sign * (reach+.023),base+swing-.112,.406);
        rod(knot,tip,.035*height,0xe7ae60);
        rod(hand,pointPool[cursor++].lerpVectors(hand,tip,.19),.037*height,0xa52221);
        rod(tip,pointPool[cursor++].lerpVectors(hand,tip,.91),.037*height,0x9b361d);
      } else if (dancer && pose === "offer") {
        elbow=pt(sign*.344,base+.21,.196); hand=pt(sign*.201,base+.21,.485);
      } else if (dancer) {
        elbow=pt(sign*.383,base+.22,.116); hand=pt(sign*.334,base+.114,.363);
        rod(pt(sign*.295,base+.037,.366),pt(sign*(.521+.028*Math.sin(t)),base+.64,.345),.035*height,0xe6af6b);
        rod(hand,pt(sign*.368,base+.21,.353),.038*height,red);
      } else if (wave && sign > 0) {
        const lift=regalia?.lift ?? 1;
        const bend=Math.sin(lift*Math.PI);
        elbow=pt(.294+.178*lift+.11*bend,base+.164+.492*lift,.047+.022*lift);
        hand=pt(.249+(.257+.133*Math.sin(t*3))*lift+.154*bend,
          base-.071+1.092*lift,.174-.037*lift+.193*bend);
      } else if (beat) {
        elbow = pt(sign * .34, base + .257, .191);
        hand = pt(sign * .233, base + .31 + .218 * Math.sin(f), .493);
        rod(hand, pt(sign * .14, base + .49 + .399 * Math.sin(f), .84), .027, 0x94321d);
      } else if (stroll) {
        elbow = pt(sign * .262, base + .19, -.082 * Math.cos(f));
        hand = pt(sign * .233, base - .027, .07 - .16 * Math.cos(f));
      } else {
        elbow = pt(sign * .294, base + .164, .047);
        hand = pt(sign * .249, base - .071, .174);
      }
      if (regalia?.ribbons && knot) {
        place(joint,knot,facing,.053,.052,.052,0xffb446);
        silk.tie(knot,sign,t,facing);
      }
      rod(shoulder, elbow, .112 * height, jacket);
      rod(elbow, hand, .091 * height, dancer ? ivory : jacket);
      rod(pointPool[cursor++].lerpVectors(elbow,hand,.64),
        pointPool[cursor++].lerpVectors(elbow,hand,.834),.095*height,dancer ? jacket : 0xf3b95d);
      place(joint, elbow, facing, .108 * height, .102 * height, .105 * height, jacket);
      if (wave && sign>0 && Math.hypot(x-cameraX,y-cameraY)<10) {
        rot.copy(facing).multiply(q.setFromAxisAngle(up.set(0,0,1),-.14+.31*Math.sin(t*3)));
        place(palm,hand,rot,height,height,height,skin);
      } else if (dancer && Math.hypot(x-cameraX,y-cameraY)<9)
        place(hands[Number(sign>0)],hand,facing,height,height,height);
      else place(joint, hand, facing, .078 * height, .089 * height, .078 * height, skin);
    }
    if (pose === "offer") place(gift,pt(0,base,0),facing,height,height,height);
  }

  const audience = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const y = -1.3 - j * 3.6;
      if (j !== 3 && j !== 5 && j !== 7 && !(side > 0 && j === 4))
        audience.push([side * 4.89, y, -side * Math.PI / 2]);
    }
    for (let j = 0; j < 18; j++)
      audience.push([4 + j * 4.87, -45 + side * 4.8, side > 0 ? Math.PI : 0]);
    for (let j = 0; j < 8; j++) audience.push([93 + 8.07 * side, -62 - 2.29 * j, -side * Math.PI / 2]);
  }
  return function animate({ camera, time, lead, motion, playing, pose, photo, guest, show }) {
    const ex = cameraX = camera.position.x, ey = cameraY = -camera.position.z;
    const max = motion ? 44 : 37;
    const dir = -camera.rotation.y;
    const right = Math.sin(dir), ahead = Math.cos(dir);
    const cone = Math.cos(Math.atan(Math.tan(camera.fov * Math.PI / 360)*camera.aspect) + .24 + Math.abs(camera.rotation.x) * .37);
    const outside = (x, y, d) => d < .85 || d > max ||
      ((x-ex)*right + (y-ey)*ahead < d*cone - 1.2);
    const timeScale = motion ? time : 0;
    silk.clear();
    batches.forEach(b => { b.count = 0; });
    skinFaces.forEach((m,i)=>{
      const cycle=(timeScale+i*.91)%(3.2+.119*i);
      m.material.map.offset.y=motion && cycle>1.71 && cycle<1.858 ? .5 : 0;
    });
    for (const [id, [x, y, who]] of Object.entries(hosts)) {
      const d = Math.hypot(ex - x, ey - y);
      if (outside(x, y, d) || photo || show?.trio || (show?.shop && show.shop!==id)) continue;
      const host=show?.shop===id;
      let greeting=!host && d<6, reaction;
      if (host && motion) {
        if (show.welcome) {
          show.hail=time;
          show.welcome=false;
        }
        if (show.respond) {
          if (time-(show.nod ?? -1)>.64) show.nod=time;
          show.respond=false;
        }
        const elapsed=time-show.hail;
        const lift=ease(clamp(Math.min(elapsed,1.72-elapsed)*2.95,0,1));
        const nod=.136*Math.sin(Math.PI*clamp((time-(show.nod ?? -1))/.56,0,1))**2;
        greeting=lift>.026;
        reaction={lift,nod};
      }
      // Leave daylight between Sheng and the rim of the largest gong.
      const posY=show?.id==="echo" ? -31.23 : y;
      person(x, posY, Math.atan2(ex - x, ey - posY), who, timeScale * (host ? 1.64 : 2.2),
        1, playing === id ? "beat" : greeting ? "wave" : "rest",0,reaction);
    }
    if (!show?.shop) audience.forEach(([x, y, yaw], i) => {
      const d = Math.hypot(x - ex, y - ey);
      if (outside(x, y, d) || (photo && d < 10) || (lead !== null && d < 2.6) ||
          (lead === null && i % 3 === 1)) return;
      person(x, y, yaw + .17 * Math.sin(i), i % 6, timeScale * 1.94 + i,
        .89 + .12 * (i * 1.618 % 1), i % 4 === 1 ? "wave" : "rest");
    });
    if (lead === null && !photo && !show?.trio && !show?.shop) {
      // A pair of neighbours and a child-sized visitor stroll between
      // the shops. They leave the centre of the parade lane free.
      for (let i = 0; i < 3; i++) {
        const walk = (timeScale * (i ? 1.18 : 1.03) + (i ? 47 : 0)) % (i ? 95 : 41);
        const along = i ? 47.5 - Math.abs(walk - 47.5) : 20.5 - Math.abs(walk - 20.5);
        const x = i ? 38.9 + along : -3.25;
        const y = i ? -42.08 - .83 * (i-1) : -34.04 + along;
        const d = Math.hypot(x-ex, y-ey);
        if (outside(x,y,d)) continue;
        const heading = i ? (walk < 47.5 ? Math.PI/2 : -Math.PI/2) : (walk < 20.5 ? 0 : Math.PI);
        person(x, y, heading, [4,5,0][i], timeScale * 6.16 + i, i === 2 ? .71 : .95, "walk", .93);
      }
    }
    if (show?.id === "encore") {
      const cue=show.cue;
      const shape=show.shape ?? 0;
      const front=show.trio[show.pick];
      const teaching=cue?.playing;
      const figure=teaching ? cue : null;
      const stretch=(figure?.reach || 0)*((figure?.move ?? 1)-1);
      const time=teaching ? timeScale*4.22 : pose;
      person(93-stretch*.133,-59.7,0,-1-show.pick,time,1,"dance",.81,{...front,cue:figure,ribbons:cue?.ribbons});
      for (let row=0;row<3;row++) {
        const [spread,depth]=spacing(row,shape);
        for (const side of [-1,1]) {
          const phase=time - .092*(row+1);
          const step=figure && {...figure,reach:motion?clamp(figure.reach*1.29-.09*row,0,1):1};
          const x=93+side*spread-stretch*.117;
          person(x,-59.7-depth,-side*.117,-(2*row+Number(side<0))-1,phase,1,"dance",.81,{cue:step});
        }
      }
    } else if (show?.trio) {
      const finale = show.id === "homecoming";
      show.trio.forEach((badge,i) => {
        const received = finale && i === show.pick;
        const x = 93 + (1 - i) * 1.74;
        const expression = received ? "offer" : finale ? "dance" : "rest";
        person(x,-59.7,0,-1-i, finale ? pose : timeScale * 1.65 + i, 1,
          expression, finale && !received ? .82 : 0, badge);
      });
    }
    if (!show || show.id === "camera") {
      for (const [x,y,yaw,role] of [[1.8,-15,Math.PI,-1],[-.16,-14.2,Math.PI,-2],
        [-3.68,-40.36,-2.58,-3],[91.19,-62.66,.22,-4],[94.89,-62.66,-.22,-5]]) {
        const d = Math.hypot(x-ex,y-ey);
        if (outside(x,y,d)) continue;
        person(x,y,d < 3 ? Math.atan2(ex-x,ey-y) : yaw, role,
          motion ? time * 3.17 : 1, 1, d < 2.3 ? "rest" : "dance", .76);
      }
    }
    if (lead !== null) {
      const turn = route.lengths[3];
      // The two files turn outwards and flank the visitors for the portrait.
      const finish = ease(clamp((lead - route.total + 5) / 5, 0, 1));
      for (let row = 0; row < 6; row++) {
        const m = lead - row * 2.19;
        if (m < 0) continue;
        const [x, y] = route.at(m);
        if (Math.hypot(ex - x, ey - y) > 58) continue;
        const yaw = route.heading(m);
        for (const side of [-1, 1]) {
          const distance = Math.abs(m - turn);
          const open = clamp(1 - distance / 8, 0, 1);
          const spread = mix(mix(1.13, 1.73, open), 4.98 - row * .12, finish) + .19 * Math.sin(row + pose);
          const xx = x + side * Math.cos(yaw) * spread, yy = y - side * Math.sin(yaw) * spread;
          if (Math.hypot(ex - xx, ey - yy) < .81) continue;
          person(xx, yy, yaw - side * open * .49 + finish * (Math.PI + side * .28), -(2 * row + Number(side > 0))%6 - 1,
            pose + .053 * row, 1, "dance", .94);
        }
      }
    }
    if (photo) {
      const [x, y, yaw] = photo;
      for (const s of [-1, 1]) person(x + .462 * s * Math.cos(yaw), y - .462 * s * Math.sin(yaw),
        yaw, s > 0 ? 0 : guest ? 4 : 1, timeScale + s, 1, "wave");
    }
    if (guest && !photo && !show?.trio && !show?.shop && show?.id !== "call") {
      const [x, y, yaw] = guest;
      const d = Math.hypot(ex - x, ey - y);
      if (!outside(x, y, d)) person(x, y, d < 4 ? Math.atan2(ex - x, ey - y) : yaw,
        4, timeScale * 1.9, .98, d < 6 ? "wave" : "rest");
    }
    batches.forEach(b => {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    });
  };
}
