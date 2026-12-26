import * as T from "three";
import {sculpt,fish} from "./models.mjs";

const gold=0xf6b745,trim=0xffdf8a,red=0xc82f22,ink=0x542228;
const tau=Math.PI*2;
export function add(parent,child,x=0,y=0,z=0){
  child.position.set(x,y,z);
  parent.add(child);
  return child;
}
const group=()=>new T.Group();
export const circle=(r,color)=>new T.Mesh(new T.CircleGeometry(r,36),new T.MeshBasicMaterial({color}));
export function seal(symbol){
  const color=[0xbb2920,0x975023,0x0c6163][symbol];
  const medallion=group();
  add(medallion,new T.Mesh(new T.CylinderGeometry(.207,.213,.043,32),
    new T.MeshStandardMaterial({color:gold,roughness:.45}))).rotation.x=Math.PI/2;
  add(medallion,circle(.185,color),0,0,.023);
  add(medallion,sculpt(({orb,rod,block,hoop})=>{
    hoop(0xffda7a,0,0,0,.168,.168,.063);
    if(symbol===0){
      for(let i=0;i<5;i++){
        const a=i*tau/5;
        orb(trim,Math.sin(a)*.082,Math.cos(a)*.082,0,.046,.064,.025,-a);
      }
      orb(red,0,0,.023,.042,.042,.016);
      orb(0xffefb1,0,0,.043,.021,.021,.009);
    }else if(symbol===1){
      hoop(trim,0,.1,0,.033,.033,.116);
      orb(trim,0,.016,0,.081,.086,.013);
      rod(trim,0,-.026,0,.084,.058,.021);
      block(trim,0,-.06,0,.219,.027,.026);
      orb(trim,0,-.098,0,.032,.025,.017);
    }else{
      for(let i=-1;i<=1;i++)for(let j=-4;j<=4;j++){
        const x=j*.027;
        block(trim,x,.065*i+Math.sin(j*.73)*.022,0,.039,.018,.019,Math.cos(j*.73)*.53);
      }
    }
  },true),0,0,.028);
  return medallion;
}

function folds(points,faces){
  const a=[],c=[];
  for(const [color,...indices] of faces){
    for(const i of indices){a.push(...points[i]);c.push(...new T.Color(color).toArray());}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(a,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(c,3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
}
export function skiff(symbol){
  const boat=group();
  // A folded keel with alternating faces on the peaks of the paper.
  add(boat,folds([[-.59,.12,0],[.59,.12,0],[-.35,-.18,.12],[.35,-.18,.12],
    [0,.05,.23],[-.35,-.18,-.12],[.35,-.18,-.12],[0,.05,-.23],[0,.35,0],[0,-.15,0]],[
    [0xfdce84,0,2,4],[0xffe4b2,4,2,3],[0xffefc8,1,4,3],[0xe6a668,0,7,5],
    [0xffca78,7,6,5],[0xfff1cf,7,1,6],[0xffe5ab,0,8,4],[0xffb453,1,8,4],
    [0xffe4ad,7,8,1],[0xf0bd81,0,7,8],[0xffdda6,2,3,9,6,5,9],
  ]));
  add(boat,sculpt(({block})=>{
    for(const sign of [-1,1]){
      block(red,sign*.29,.062,.111,.628,.018,.016,sign*.119,sign*.36);
      block(gold,sign*.275,.022,.115,.58,.014,.014,sign*.121,sign*.34);
    }
  }));
  const stamp=add(boat,seal(symbol),0,.062,.236);
  stamp.scale.setScalar(.85);
  return boat;
}
export function ripple(){
  const g=group();
  for(let i=0;i<3;i++){
    const band=new T.RingGeometry(.55+i*.135,.558+i*.135,56,1,i*.82,5.6);
    const ring=add(g,new T.Mesh(band,new T.MeshBasicMaterial({
      color:0xffdf94,opacity:.82-i*.19,transparent:true,side:T.DoubleSide,depthWrite:false,
    })));
    ring.rotation.x=-1.24;
  }
  return g;
}

function turned(profile,color,metalness=.34){
  const shape=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),44);
  return new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.36,metalness,side:T.DoubleSide}));
}
export function windBell(index){
  const root=group(),colors=[0x188878,0xdf4736,0xf4ae2b],shade=colors[index];
  // Origin is the knot, so the whole suspended weight swings as a pendulum.
  const bell=add(root,group(),0,-.92,0);
  add(bell,turned([[.024,.316],[.16,.299],[.25,.22],[.285,.08],[.322,-.14],
    [.352,-.204],[.381,-.23],[.38,-.251],[.337,-.248],[.302,-.18],[.25,.076],[.14,.218],[.023,.24]],shade));
  add(bell,sculpt(({rod,orb,block,hoop})=>{
    rod(0xc7391f,0,1.4,0,.014,1.936,.014);
    hoop(trim,0,.354,0,.091,.095,.24);
    orb(shade,0,.492,0,.063,.072,.063);
    rod(gold,0,.556,0,.04,.039,.04);
    for(const [y,r,h] of [[.239,.241,.04],[.154,.281,.018],[-.118,.329,.02],[-.164,.336,.015],[-.227,.385,.05]]){
      rod(gold,0,y,0,r,h,r);
    }
    for(let k=0;k<12;k++){
      const a=tau*k/12;
      orb(trim,Math.sin(a)*.314,-.069,Math.cos(a)*.314,.016,.019,.017);
    }
    rod(ink,0,-.255,0,.026,.24,.026);
    orb(trim,0,-.318,0,.068,.075,.068);
    rod(red,0,-.422,0,.016,.103,.016);
    block(shade,0,-.509,0,.124,.124,.035,.785);
    block(gold,0,-.509,.018,.06,.06,.024,.785);
    for(let j=-3;j<4;j++)rod(j===0?gold:j%2?red:0xe94029,j*.014,-.665,0,.011,.184-.009*Math.abs(j),.01,j*.041);
  }));
  add(bell,seal([2,0,1][index]),0,.019,.312).scale.setScalar(.75);
  return root;
}

export function tub(index){
  const root=group(),r=[.502,.424,.356][index],h=[.76,.65,.54][index];
  const a=tau/18;
  const staves=sculpt(({block,hoop,orb})=>{
    for(let k=0;k<18;k++){
      const angle=k*a;
      const x=Math.sin(angle),z=Math.cos(angle);
      block([0x965027,0xb76a36,0x9d5528,0x85411d][k%4],r*x,0,r*z,r*a*1.023,h,.027,0,angle);
      for(const side of [-1,1])orb(trim,(r+.031)*x,h*side*.319,(r+.031)*z,.011,.013,.016);
      block(0xffcd80,r*x,h*.502,r*z,r*a*1.028,.02,.039,0,angle);
    }
    for(const sign of [-1,1])hoop(0x492621,sign*(r+.017),.095,0,.068,.096,.195,0,Math.PI/2);
    for(let k=0;k<8-index*2;k++)block(trim,0,-h*.34+k*.081,r+.015,k%2?.058:.096,.013,.019);
  });
  add(root,staves);
  const pad=add(root,circle(r,0x552912),0,-h*.49);
  pad.rotation.x=-Math.PI/2;
  for(const y of [-.319,.319]){
    add(root,turned([[r+.014,-.043],[r+.026,-.034],[r+.026,.034],[r+.014,.043]],0x97571f),0,y*h);
  }
  const water=add(root,circle(r*.985,0x39c4d2));
  water.rotation.x=-Math.PI/2;
  const wave=add(water,sculpt(({orb,hoop})=>{
    hoop(0x93f5ef,0,0,.006,r*.79,r*.79,r*.38);
    orb(0xf1fff4,-.087,.079,.011,.078,.017,.005,.42);
    orb(0xa3fdf9,.147,.104,.011,.037,.011,.005,.16);
  },true));
  return {root,water,wave,h,r};
}

export function carp(lamp){
  const root=fish(lamp);
  const pupil=add(root,circle(.087,0xffe8a7),.448,.057,.296);
  const set=[0,1,2].map(i=>{
    const gem=add(root,seal(i),-.31+.209*i,.054,.26);
    gem.scale.setScalar(.425);
    return gem;
  });
  return {root,pupil,set,tail:root.getObjectByName("tail")};
}

// The first-person sleeve and thumb use the same palette as the red-coated
// lead walker. The wrist pivots about the cuff when reaching for a prop.
export function hand(brush=false,shortSleeve=true){
  const fist=group();
  add(fist,sculpt(({rod,block,orb})=>{
    if(shortSleeve)rod(0xb53122,.015,-.64,0,.158,1.01,.153,.043);
    rod(0xffeac1,0,-.159,0,.162,.085,.169);
    rod(gold,0,-.235,0,.156,.044,.16);
    block(0xf8c767,0,-.321,.176,.078,.078,.022,.78);
    orb(0xf6b88f,0,0,0,.121,.158,.13);
    orb(0xffc39c,-.094,.046,.05,.078,.107,.079,.43);
    if(brush){
      rod(0x71411b,.19,-.172,.022,.027,.786,.027,.83);
      rod(gold,.445,-.406,.022,.032,.064,.032,.83);
      rod(ink,-.095,.088,.022,.036,.102,.033,.83);
      orb(0x2c1716,-.16,.144,.02,.034,.123,.032,.83);
    }
  }));
  return fist;
}

// Paired drums beside the pond. Scales and the boss on each red barrel
// share a mesh. The lantern and beater move separately.
export function lanternDrum(){
  const base=group();
  add(base,turned([[.54,.09],[.56,0],[.554,-.28],[.46,-.55],[.4,-.57]],0xb2291b));
  const skin=add(base,circle(.534,0xffd799),0,.099);
  skin.rotation.x=-Math.PI/2;
  add(base,sculpt(({orb,rod,hoop,block})=>{
    rod(0x662018,0,-.01,0,.569,.116,.569);
    rod(gold,0,.051,0,.568,.029,.568);
    rod(gold,0,-.42,0,.52,.042,.52);
    for(let i=0;i<20;i++){
      const a=tau*i/20,x=Math.sin(a),z=Math.cos(a);
      orb(trim,.56*x,-.016,.56*z,.026,.026,.026);
      if(i%2===0)block(gold,.562*x,-.24,.562*z,.116,.116,.018,Math.PI/4,a);
    }
    for(let i=0;i<4;i++){
      const a=tau*i/4+Math.PI/4;
      rod(0x50291d,.42*Math.sin(a),-.66,.42*Math.cos(a),.044,.38,.044);
    }
    hoop(red,0,.102,0,.46,.46,.03,0,0,Math.PI/2);
    hoop(red,0,.102,0,.41,.41,.05,0,0,Math.PI/2);
  }));
  const badge=add(base,seal(0),0,.113,0);
  badge.rotation.x=-Math.PI/2;
  const lamp=sculpt(({orb,rod,hoop})=>{
    orb(0xeb381d,0,0,0,.228,.186,.228);
    for(let i=0;i<8;i++)hoop(0xff9841,0,0,0,.229,.185,.062,0,Math.PI*i/8);
    for(const sign of [-1,1])rod(trim,0,.167*sign,0,.108,.051,.108);
    rod(0x64251d,0,.796,0,.009,1.25,.009);
  },true);
  const fringe=sculpt(({rod,orb})=>{
    rod(trim,0,-.04,0,.012,.097,.012);
    orb(red,0,-.084,0,.033,.033,.033);
    for(let j=-3;j<=3;j++)rod(j===0?gold:red,j*.012,-.167,0,.009,.146,.01,j*.052);
  },true);
  const stick=sculpt(({rod,orb})=>{
    rod(0xa25b2e,0,-.29,0,.026,.62,.026);
    rod(trim,0,-.077,0,.033,.055,.033);
    orb(red,0,0,0,.082,.066,.076);
    rod(gold,0,.005,0,.084,.018,.084);
  });
  add(stick,hand(),0,-.476,0).scale.setScalar(.8);
  return {base,lamp,fringe,stick};
}
