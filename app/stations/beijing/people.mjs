import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PI, bearing, distance, height, lane, local, places, rad, turn, clamp } from "./plan.mjs";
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
  const legs=[],arms=[];
  for(const s of [-1,1]){
    legs.push(sculpt(mat,a=>{
      a("tube",coal,0,-.209,0,.107,.423,.112);
      a("ball",hair,0,-.435,.036,.12,.115,.176);
      a("tube",hero?cream:0x535866,0,-.346,0,.122,.053,.126);
      a("ball",0x2d2730,0,-.503,.045,.119,.039,.178);
    }));
    arms.push(sculpt(mat,a=>{
      a("ball",color,s*.048,-.153,0,.111,.247,.112,s*.21);
      a("ball",hero?cream:scarf,s*.09,-.322,.017,.112,.062,.119,s*.19);
      a("ball",hero?0x8c2d23:skin,s*.096,-.386,.032,.089,.096,.099);
      a("bud",hero?0x8c2d23:skin,s*.05,-.386,.105,.038,.046,.04);
    }));
  }
  return [body,head,...legs,...arms];
}
const redHat=0xc83626;

function person(parts,size,spot) {
  const model=new T.Group();
  const [body,head,l,r,a,b]=parts.map(o=>o.clone());
  head.position.set(0,1.431,0);
  for(const [i,leg] of [l,r].entries())leg.position.set(i?.129:-.129,.54,0);
  for(const [i,arm] of [a,b].entries())arm.position.set(i?.22:-.22,1.085,0);
  model.add(body,head,l,r,a,b);
  const patch=new T.Mesh(new T.PlaneGeometry(1.24,.93),new T.MeshBasicMaterial({map:spot,color:0x291d25,
    opacity:.76,transparent:true,depthWrite:false}));
  patch.rotation.x=-PI/2;patch.position.y=.018;model.add(patch);
  model.scale.setScalar(size);
  return {model,left:a,pose(t,pace,heading,walk,look,seated=false){
    model.rotation.y=PI-heading;
    const stride=Math.sin(pace)*.63*walk;
    head.rotation.y=look;
    head.rotation.z=Math.sin(t*1.21)*.038;
    head.rotation.x=Math.sin(t*1.4)*.031;
    l.rotation.x=seated?-1.04:stride;
    r.rotation.x=seated?-1.04:-stride;
    a.rotation.x=seated?-.98+stride*.45:-stride*.86;
    b.rotation.x=seated?-.98+stride*.45:stride*.86;
    body.position.y=.033*Math.abs(stride)+Math.sin(t*2)*.009;
    head.position.y=1.431+body.position.y;
    patch.visible=!seated;
  }};
}

export function people(scene) {
  const mat=new T.MeshLambertMaterial({vertexColors:true}),spot=softSpot();
  const clothes=suits.map((_,i)=>outfit(i,mat));
  const player=person(clothes[0],.95,spot);
  scene.add(player.model);
  const locals=[];
  function add(id,style,at,yaw,scale=1,route=null) {
    const actor=person(clothes[style],scale,spot);
    actor.model.position.set(at[0],height(at)+.035,at[1]);
    scene.add(actor.model);
    locals.push({actor,id,at,base:at,heading:yaw*rad,route});
  }
  add("drum",3,[43.6,-28.1],-122);
  add("lane",4,lane(54,-2.2),124,.77);
  for(const [id,style] of [["rabbit",3],["sweet",4],["ink",5]]) {
    const b=places[id];
    add(id,style,local(b.at,30,.91,-2.64),150,.99);
  }
  add("bridge",1,[-15.85,10.04],-143,.95);
  add("sound",3,[-27,21.85],166,1);
  add("tea",3,[-.54,4.11],73,.97);
  add("stage",5,[30.37,-10.3],-151,.95);
  add("ice",6,[16.72,18.02],-74);
  add("stone",4,[51.65,6.4],-90,.75);
  add("home",2,[20.98,7.49],90,.96);
  add("paper",5,[43,9.23],-90,.96);
  add("dinner",7,[33.04,-1.86],180,1);
  add("qiao",2,[53.82,12.24],-160,.98);
  add("lu",3,[53.82,-.76],-160);
  add("yan",4,[53.82,-13.76],-160,.72);
  for(const [i,a,b] of [[1,lane(2,.74),lane(51,.74)],[2,lane(53,-.94),lane(4,-.94)],
    [3,[51,-27],[51,17]],[4,[36,-42],[48,-42]],[5,[-19.34,-2],[-19.34,22]],
    [6,[21,-4],[42,-4]],[7,[34,-34],[48,-34]]])add("",i,a,0,i===4?.77:1,[a,b]);
  return {player,locals,mat,spot,guest:(style,size)=>person(clothes[style],size,spot),
    update(pos,t,still,portrait){
      locals.forEach((p,i)=>{
        const {actor,route}=p;
        const u=still?10:t+i*6.3;
        if(route) {
          const [a,b]=route,len=distance(a,b),v=(u*1.34/len)%2;
          const k=1-Math.abs(v-1);
          p.at=[a[0]*(1-k)+b[0]*k,a[1]*(1-k)+b[1]*k];
          actor.model.position.set(p.at[0],height(p.at)+.03,p.at[1]);
          p.heading=bearing(a,b)+(v>1?PI:0);
        }
        const dist=distance(p.at,pos);
        actor.model.visible=dist<36 && !(portrait && dist<5);
        if(dist>=36)return;
        const face=dist<5 && !route?turn(bearing(p.at,pos)-p.heading):0;
        actor.pose(still?0:u,u*4.84,p.heading+face*.65,route && !still?.73:0,clamp(face*.33,-.6,.6));
      });
    }
  };
}
