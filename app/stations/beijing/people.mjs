import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PI, bearing, distance, height, roomAt, clamp,turn,table,sites } from "./plan.mjs";
import { neighbours,promenades,socialPose,neighbourAt,stoolHeight,workMark } from "./neighbours.mjs";
import { free,sight,clearLine } from "./walk.mjs";
import { softSpot } from "./surface.mjs";

// Bake the pieces of each articulated part together. Feet, mittens, torso and head still move independently.
const primitives=new Map();
function shape(type) {
  if(!primitives.has(type)){
    const geo=type==="box"?new T.BoxGeometry(1,1,1):type==="coat"?new T.CylinderGeometry(.78,1,1,14):
      type==="tube"?new T.CylinderGeometry(1,1,1,10):type==="ball"?new T.SphereGeometry(1,15,10):
      new T.SphereGeometry(1,8,5);
    geo.deleteAttribute("uv");primitives.set(type,geo);
  }
  return primitives.get(type);
}

export function sculpt(material,draw) {
  const parts=[],o=new T.Object3D();
  const add=(type,tint,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0)=>{
    const g=shape(type).clone();
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
    g.applyMatrix4(o.matrix);
    const color=new T.Color(tint), n=g.attributes.position.count;
    const data=new Float32Array(3*n);
    for(let i=0;i<n;i++)color.toArray(data,i*3);
    g.setAttribute("color",new T.BufferAttribute(data,3));
    parts.push(g);
  };
  draw(add);
  const mesh=new T.Mesh(mergeGeometries(parts),material);
  parts.forEach(g=>g.dispose());
  mesh.receiveShadow=true;
  return mesh;
}

const cream=0xffedd3, gold=0xffb642, hair=0x2a1a20, coal=0x203143, blush=0xff896b;
const suits=[0xc62b21,0x386973,0x854d69,0x2f4d71,0xc98032,0x5f8057,0x803722,0x45536a];
const scarves=[0xffca53,0xe16e41,0xf7bc85,0xb6d3cc,0x86302a,0xffc992,0xffdfba,0x9cbab4];


function outfit(index,mat) {
  const color=suits[index],scarf=scarves[index],skin=index%3===2?0xe7a27c:0xffc08d;
  const hero=!index, elder=[2,3].includes(index);
  const head=sculpt(mat,a=>{
    a("ball",skin,0,0,.016,.265,.262,.247);
    a("ball",elder?0x635455:hair,0,.076,-.034,.284,.275,.248);
    for(const side of [-1,1]) {
      a("ball",skin,side*.251,-.038,.014,.046,.059,.054);
      a("ball",hair,side*.109,-.016,.245,.026,.043,.018);
      a("bud",0xffffff,side*.107-.008,-.003,.26,.008);
      a("bud",blush,side*.162,-.071,.21,.052,.022,.013,0,0,side*.51);
      a("bud",hair,side*.11,.056,.236,.046,.011,.012,side*.09);
      if(elder) {
        a("bud",0xede5da,side*.241,.043,.075,.05,.104,.076);
        a("bud",hair,side*.103,-.02,.253,.078,.067,.014);
        a("bud",0xffddb6,side*.103,-.02,.26,.068,.054,.013);
        a("bud",hair,side*.11,-.012,.274,.023,.037,.009);
        a("box",hair,0,-.016,.265,.063,.014,.018);
      }
    }
    a("bud",0xed9369,0,-.065,.253,.025,.02,.017);
    a("bud",0x942f29,0,-.128,.232,.044,.017,.009);
    if(hero) {
      a("ball",color,0,.192,-.01,.321,.22,.301);
      a("ball",cream,0,.131,.003,.324,.081,.305);
      for(const s of [-1,1]) {
        a("ball",color,s*.207,.344,.004,.106,.12,.1);
        a("bud",gold,s*.207,.36,.085,.066,.07,.041);
        a("bud",cream,s*.112,.271,.254,.067,.066,.042);
        a("bud",coal,s*.112,.274,.289,.039,.042,.016);
        a("bud",cream,s*.12,.29,.299,.014);
        a("bud",color,s*.27,.024,.01,.067,.137,.093);
        a("bud",gold,s*.284,-.108,.023,.039,.079,.041);
        a("bud",gold,s*.13,.231,-.267,.029,.081,.019,s*.69);
      }
      a("bud",gold,0,.209,.289,.064,.041,.035);
      a("bud",gold,0,.238,-.294,.033,.095,.019);
    } else if(index===2 || index===5) {
      a("ball",index===2?0x625454:hair,0,.272,-.16,.134,.14,.145);
      a("bud",redHat,.103,.279,-.09,.065,.07,.064);
    } else {
      a("ball",index%2===1?coal:color,0,.186,-.016,.306,.21,.285);
      a("ball",index%2===1?scarf:cream,0,.134,0,.312,.061,.298);
      if(!elder)a("ball",cream,0,.391,-.016,.082);
    }
  });
  const body=sculpt(mat,a=>{
    a("coat",color,0,.84,0,.299,.577,.218);
    a("ball",color,0,1.075,0,.257,.149,.192);
    a("ball",color,0,.58,0,.303,.083,.218);
    a("tube",hero?cream:scarf,0,.592,0,.304,.081,.217);
    for(const y of [.734,.862,.974]){
      a("bud",gold,0,y,.21,.073,.013,.015);
      a("bud",gold,.054,y,.211,.022);
    }
    a("ball",scarf,0,1.149,.011,.268,.105,.235);
    a("box",scarf,-.107,1.025,.212,.114,.24,.049,.12,.05);
    if(hero) {
      a("box",scarf,.164,1.043,-.203,.133,.332,.056,.34,.2);
      a("box",0x764027,0,.904,-.213,.041,.535,.028,-.978);
      a("ball",0xdb8b3e,-.054,.761,-.243,.182,.156,.081);
      a("ball",0x813421,-.054,.816,-.293,.163,.085,.045);
      a("bud",gold,-.054,.773,-.339,.036);
      a("bud",0xfa5142,-.185,.711,-.287,.027,.078,.025,-.15);
    } else if(index%2===0) {
      a("box",0xdac89e,0,.765,.21,.349,.384,.036,0,-.045);
      a("box",0x9e5040,0,.759,.235,.204,.122,.017);
    }
  });
  const legs=[],upper=[],lower=[];
  for(const s of [-1,1]){
    legs.push(sculpt(mat,a=>{
      a("tube",coal,0,-.209,0,.107,.423,.112);
      a("ball",hair,0,-.435,.036,.12,.115,.176);
      a("tube",hero?cream:0x535866,0,-.346,0,.122,.053,.126);
      a("ball",0x2d2730,0,-.503,.045,.119,.039,.178);
    }));
    upper.push(sculpt(mat,a=>{
      a("tube",color,0,-.119,0,.101,.239,.104);
      a("ball",color,0,-.02,0,.105,.106,.104);
      a("ball",color,0,-.232,0,.1,.085,.102);
    }));
    lower.push(sculpt(mat,a=>{
      a("tube",color,0,-.085,0,.101,.17,.103);
      a("tube",hero?cream:scarf,0,-.15,0,.108,.062,.11);
      a("ball",hero?0x8c2d23:skin,0,-.232,.006,.086,.1,.092);
      a("bud",hero?0x8c2d23:skin,-s*.063,-.222,.052,.047,.052,.043);
    }));
  }
  return [body,head,...legs,...upper,...lower];
}
const redHat=0xc83626;

// Solve a two-link sleeve against a mitten target. The elbow bends out from the coat.
const down=new T.Vector3(0,-1,0),delta=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3();
function bend(arm,forearm,palm,side){
  delta.subVectors(palm.position,arm.position);
  const d=clamp(delta.length(),.08,.477);
  delta.normalize();
  palm.position.copy(arm.position).addScaledVector(delta,d);
  pole.set(.55*side,-.9,-.59);
  pole.addScaledVector(delta,-delta.dot(pole)).normalize();
  joint.copy(delta).multiplyScalar(d*.5).addScaledVector(pole,Math.sqrt(.24**2-d*d*.25));
  forearm.position.copy(arm.position).add(joint);
  arm.quaternion.setFromUnitVectors(down,joint.normalize());
  forearm.quaternion.setFromUnitVectors(down,delta.subVectors(palm.position,forearm.position).normalize());
}

function person(parts,size,spot) {
  const model=new T.Group(),waist=new T.Group(),torso=new T.Group();
  const [body,head,l,r,a,b,c,d]=parts.map(o=>o.clone());
  const palms=[new T.Group(),new T.Group()],arms=[a,b],sleeves=[c,d];
  waist.position.y=.605;torso.position.y=-.605;
  for(const [i,leg] of [l,r].entries())leg.position.set(i?.129:-.129,.54,0);
  for(const [i,arm] of arms.entries())arm.position.set(i?.223:-.223,1.08,0);
  torso.add(body,head,...arms,...sleeves,...palms);
  waist.add(torso);model.add(waist,l,r);
  const patch=new T.Mesh(new T.PlaneGeometry(1.24,.93),new T.MeshBasicMaterial({map:spot,color:0x291d25,
    opacity:.76,transparent:true,depthWrite:false}));
  patch.rotation.x=-PI/2;patch.position.y=.018;model.add(patch);
  model.scale.setScalar(size);
  function reach(i,world,weight) {
    // Resolve in the rotated waist frame, with the same limb lengths used when walking.
    palms[i].position.lerp(torso.worldToLocal(world),weight);
    bend(arms[i],sleeves[i],palms[i],i?1:-1);
  }
  return {model,head,body,palms,waist,reach,pose(t,pace,heading,walk,look,seated=false,motion){
    model.rotation.y=PI-heading;
    const stride=Math.sin(pace)*.64*walk;
    const kind=motion?.action||"", p=clamp(motion?.phase||0,0,1);
    const lift=motion?.weight??Math.sin(PI*p)**.72;
    const bob=.032*Math.abs(stride)+Math.sin(t*2)*.008;
    const bow=kind==="bow"?lift:0;
    const space=motion?.space??1;
    const clearance=clamp((space-.357)/.356,.05,1);
    const roll=kind==="roll"?lift:0;
    const work=["offer","take","drum","stir","pull","paint","hammer","catch","throw","cut"].includes(kind)?lift:0;
    head.rotation.set(Math.sin(t*1.4)*.031+bow*(.18+.127*(1-clearance))+(kind==="nod"?lift*.29:work*.095)+bow*(motion?.counter?.12:0),look,Math.sin(t*1.21)*.038);
    waist.position.y=.605+bob-.099*roll;
    waist.rotation.set(bow*(motion?.counter?.138:.39)*clearance+work*(motion?.lean??.21)+roll*.81-(kind==="kick"?lift*.19:0),kind==="wave"?-.094*lift:0,kind==="kick"?lift*.087:0);
    head.position.set(0,1.431,0);
    l.rotation.x=seated?-1.04:stride-(kind==="kick"?lift*1.2:0);
    r.rotation.x=seated?-1.04:-stride;
    for(let i=0;i<2;i++){
      const s=i?1:-1, palm=palms[i].position;
      const swing=seated?.95+s*stride*.45:s*stride*.86;
      palm.set(s*.308,1.086-.445*Math.cos(swing),.068+.438*Math.sin(swing));
      if(motion?.counter && !motion.rest)palm.set(s*.181,1.245,.395);
      if(motion?.plate)palm.set(s*.152,1.05,.45);
      let x=palm.x,y=palm.y,z=palm.z;
      if(kind==="roll"){
        x=s*.167;y=.902;z=.448;
      } else if(kind==="wave" && i===1){
        x=.452+.128*Math.cos(5*PI*p);y=1.412+.048*Math.sin(PI*4*p);z=.184;
      } else if(kind==="bow"){
        x=s*.072;y=1.104+.036*Math.sin(PI*3*p);z=motion?.counter?.418+(i?.016:-.016):.282+.114*clearance+(i?.035:-.035);
      } else if(kind==="clap"){
        x=s*(.083+.16*Math.abs(Math.cos(p*PI*3)));y=1.095;z=.376;
      } else if(kind==="pull"){
        x=s*(.144+.227*Math.sin(PI*p));y=1.314;z=.432;
      } else if(kind==="drum"||kind==="hammer"){
        if(i===(motion?.side??1)){x=s*.167;y=1.44-.36*Math.sin(p*PI);z=.46;}
      } else if(kind==="throw"&&i===1){
        x=.266;y=1.387+.086*Math.sin(PI*p);z=clamp(p*1.53-.22,-.23,.48);
      } else if(kind==="cut"||kind==="paint"||kind==="stir"){
        x=s*.134+(i?.152*Math.sin(5*PI*p):0);y=1.094+(i?.056*Math.cos(4*PI*p):0);z=i?.44:.36;
      } else if(kind==="catch"||kind==="take"||kind==="offer"){
        x=s*.143;y=1.115+(kind==="catch"?.16:0);z=.463;
      }
      if(motion?.counter&&!motion.plate&&!motion.rest)y=Math.max(1.254,y);
      if(motion?.holding && i===0){
        palm.set(-.287,1.085,.317);
        bend(arms[i],sleeves[i],palms[i],s);
        continue;
      }
      palm.x+=(x-palm.x)*lift;palm.y+=(y-palm.y)*lift;palm.z+=(z-palm.z)*lift;
      if(motion?.counter&&motion.rest){
        // Raise the hands before they pass over the counter during a bow.
        const pitch=waist.rotation.x,ct=Math.cos(pitch),st=Math.sin(pitch);
        const depth=palm.z*ct+(palm.y-waist.position.y)*st;
        const level=motion.plate?1.168:model.position.y<.1?1.187:1.257;
        const limit=waist.position.y+((level-model.position.y)/size-waist.position.y+palm.z*st)/ct;
        const rising=(kind==="bow"||kind==="wave"&&i===1)?clamp(lift*4.92,0,1):0;
        palm.y+=Math.max(0,limit-palm.y)*Math.max(rising,clamp((depth-.102)/.148,0,1));
      }
      bend(arms[i],sleeves[i],palms[i],s);
    }
    patch.visible=!seated;
  }};
}

// Keep a free shoulder on guided walks too. A direct map arrival can land
// next to a stationary stroller, including in reduced motion.
export function yieldPoint(p,pos,movers,next){
  const at=p.at,d=distance(at,pos);
  if(d>=.807)return at;
  const angle=next?bearing(pos,next):d>.01?bearing(pos,at):p.heading;
  const ahead=next?1.27:0;
  for(const radius of [.84,1.06,1.36]){
    for(const turnBy of [ahead,-ahead,0,.68,-.68,1.57,-1.57,2.11,-2.11,2.68,-2.68,PI]){
      const a=angle+turnBy;
      const pt=[pos[0]+radius*Math.sin(a),pos[1]-radius*Math.cos(a)];
      if(free(pt) && clearLine(at,pt) && movers.every(q=>q===p||distance(q.at,pt)>.827))return pt;
    }
  }
  return at;
}

// The gate greeter and the host share a map pin, but not a meeting place.
export function meetingPoint(pos,who) {
  if(who.role==="gate"||who.role==="play")return sites[who.id].at;
  if(who.atTable)return [who.at[0],workMark("dinner")[1]];
  if(!who.route)return workMark(who.id);
  const back=bearing(who.at,pos);
  for(const offset of [0,.53,-.53,1,-1,1.57,-1.57,PI]){
    const x=back+offset,mark=[who.at[0]+1.65*Math.sin(x),who.at[1]-1.65*Math.cos(x)];
    if(free(mark)&&sight(mark,who.at))return mark;
  }
}

// A treat is passed by hand. Do not reach through a hedge, a counter, or across the water.
export function offerPoint(pos,who) {
  if(!who||who.treat||roomAt(pos)||roomAt(who.at))return null;
  const d=distance(pos,who.at);
  if(d>3.72||d<.05||!sight(pos,who.at))return null;
  const gap=.595*(.95+who.scale);
  const mark=pos.map((x,i)=>who.at[i]+(x-who.at[i])*gap/d);
  return !roomAt(mark)&&clearLine(pos,mark)&&Math.abs(height(mark)-height(who.at))<.29?mark:null;
}

export function practiceKick(t){
  const cycle=(t/1.36)%1;
  return {action:"kick",phase:clamp((cycle-.5)*3.46+.5,0,1),
    flight:4*cycle*(1-cycle)};
}
function stroll(p,pos,dt,movers,next){
  const giveWay=yieldPoint(p,pos,movers,next);
  if(giveWay!==p.at){
    p.heading=bearing(p.at,giveWay);p.at=giveWay;
    p.actor.model.position.set(giveWay[0],height(giveWay)+.03,giveWay[1]);
    return dt?.64:0;
  }
  if(!dt)return 0;
  const [a,b]=p.route, len=distance(a,b);
  const advance=dt*1.27/len;
  const k=clamp(p.step+p.dir*advance,0,1);
  const x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k;
  let [nx,nz]=[x,z];
  if(next&&distance(pos,next)>.18){
    // Anticipate where the walker will be in a quarter second instead of dodging at contact.
    const s=Math.min(1,1.48/distance(pos,next));
    const lateral=bearing(pos,next)+PI*.5;
    const offset=(x-pos[0])*Math.sin(lateral)-(z-pos[1])*Math.cos(lateral);
    const gap=distance(p.at,[pos[0]+s*(next[0]-pos[0]),pos[1]+s*(next[1]-pos[1])]);
    if(gap<1.79&&Math.abs(offset)<1.04){
      const shift=(offset>=0?1:-1)*(1.04-Math.abs(offset));
      nx+=shift*Math.sin(lateral);nz-=shift*Math.cos(lateral);
    }
  }
  const dx=nx-pos[0],dz=nz-pos[1];
  if(Math.hypot(dx,dz)<1.67){
    // Step into a free shoulder of the lane, never through a pillar.
    const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len;
    const side=(dx*v-dz*u>=0?1:-1);
    const bias=Math.min(1,Math.max(0,(1.68-Math.hypot(dx,dz))*1.43));
    if(!next){nx+=side*v*bias;nz-=side*u*bias;}
  }
  const dist=Math.hypot(nx-p.at[0],nz-p.at[1])||1;
  const f=Math.min(1,dt*2.28/dist);
  const point=[p.at[0]+(nx-p.at[0])*f,p.at[1]+(nz-p.at[1])*f];
  if(!free(point) || distance(point,pos)<.81 || movers.some(q=>q!==p&&distance(q.at,point)<.79)) {
    p.heading=bearing(p.at,pos);return 0;
  }
  if(dist<.2)p.step=k;
  if(p.step===1||p.step===0)p.dir=p.step? -1:1;
  p.heading+=turn(bearing(p.at,point)-p.heading)*Math.min(1,dt*8);
  p.at=point;p.actor.model.position.set(point[0],height(point)+.03,point[1]);
  return .71;
}

export function people(scene) {
  const mat=new T.MeshLambertMaterial({vertexColors:true}),spot=softSpot();
  const clothes=suits.map((_,i)=>outfit(i,mat));
  const player=person(clothes[0],.95,spot);
  scene.add(player.model);
  const locals=[],movers=[];
  function add(info){
    const {style,scale,at}=info;
    const actor=person(clothes[style],scale,spot);
    actor.model.position.set(at[0],height(at)+(roomAt(at)?.056+stoolHeight(info.id):.019),at[1]);
    scene.add(actor.model);
    const seat=info.role==="host"?table.findIndex(s=>s.id===info.id):-1;
    const resident={...info,actor,look:0,met:false,index:locals.length,seat,home:at,homeHeading:info.heading,atTable:false};
    locals.push(resident);
    if(info.route)movers.push(resident);
  }
  neighbours.forEach(add);
  const names=["文叔|Wen","钱姨|Qian","二哥|Erge","虎子|Hu","兰姐|Lan","乐乐|Lele","老丁|Ding"];
  promenades.forEach(([style,a,b],i)=>{
    const step=.18+(i*.31)% .62;
    add({id:"",name:names[i],style,scale:style===4?.77:.96,heading:bearing(a,b),route:[a,b],dir:1,step,
      at:a.map((x,j)=>x+(b[j]-x)*step)});
  });
  const nearest=pos=>neighbourAt(locals,pos,sight);
  return {player,locals,mat,spot,nearest,
    clear:pos=>movers.every(p=>distance(p.at,pos)>.777),
    guest:(style,size)=>person(clothes[style],size,spot),
    update(pos,t,still,portrait,dt=.016,exchange,working,next,meeting){
      const together=working?.id==="dinner"||Math.abs(pos[0]-32)<5.9 && pos[1]<5.4 && pos[1]>-2.68;
      for(const p of locals){
        const {actor,route}=p;
        // The same actors appear here and in the workshops. Never move a gate greeter.
        if(p.seat>=0 && p.atTable!==together){
          p.atTable=together;p.at=together?table[p.seat].at:p.home;
          p.heading=together?PI:p.homeHeading;p.look=0;p.met=false;p.waveUntil=0;
          actor.model.position.set(p.at[0],height(p.at)+.056+stoolHeight(p.id),p.at[1]);
        }
        const u=still?10:t+p.index*6.3;
        const replying=exchange?.who===p;
        const supper=p.atTable&&working?.family?.[p.seat];
        const busy=!!supper || working?.id===p.id&&p.role!=="gate";
        const waiting=meeting===p;
        const walk=route&&!replying?stroll(p,pos,still||waiting?0:dt,movers,next):0;
        const dist=distance(p.at,pos);
        actor.model.visible=dist<32 && !(portrait && dist<5);
        if(!actor.model.visible)continue;
        const close=dist<4.15 && sight(p.at,pos);
        const mood=socialPose(p,pos,t,dt,close,still);
        const idle=!still && p.id==="jian"?practiceKick(t):!still && !walk && (u%5.5)<1.57?
          {action:p.role==="play"?"clap":p.role==="gate"?"wave":roomAt(p.at)?"stir":"nod",phase:(u%5.5)/1.57}:null;
        let motion=replying?exchange.reply:supper||(busy?working.reply:mood.action?mood:idle);
        if(motion&&!replying&&!busy&&p.role==="host"&&roomAt(p.at))motion={...motion,counter:true,rest:true};
        if(p.treat && !busy && (!replying||!exchange.reply))motion={...motion,holding:true};
        if(p.id==="jian")p.practice=motion?.holding?null:motion?.flight;
        const facing=supper?PI+clamp(turn(bearing(p.at,pos)-PI),-.24,.24):replying||busy||waiting?bearing(p.at,pos):mood.heading;
        actor.pose(still?0:u,u*4.84,facing,walk,replying||busy?0:mood.look,false,motion);
      }
    }
  };
}
