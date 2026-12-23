import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { distance } from "./paths.mjs";

// Batch one mesh per articulated part instead of a draw call per button,
// fold or lock of hair. All the small props share this geometry vocabulary.
export function kit() {
  const parts=[];
  function part(geometry,color,x,y,z,rx=0,ry=0,rz=0) {
    if (geometry.index) {
      const flat=geometry.toNonIndexed();
      geometry.dispose();
      geometry=flat;
    }
    geometry.deleteAttribute("uv");
    geometry.rotateX(rx); geometry.rotateY(ry); geometry.rotateZ(rz);
    geometry.translate(x,y,z);
    const ink=new T.Color(color);
    const colors=new Float32Array(geometry.getAttribute("position").count*3);
    for(let i=0;i<colors.length;i+=3) ink.toArray(colors,i);
    geometry.setAttribute("color",new T.BufferAttribute(colors,3));
    parts.push(geometry);
  }
  function oval(color,x,y,z,sx,sy=sx,sz=sx,rz=0) {
    part(new T.SphereGeometry(1,11,7).scale(sx,sy,sz),color,x,y,z,0,0,rz);
  }
  function cylinder(color,x,y,z,top,bottom,h,segments=12,rz=0) {
    part(new T.CylinderGeometry(top,bottom,h,segments),color,x,y,z,0,0,rz);
  }
  function box(color,x,y,z,w,h,d,rz=0) {
    part(new T.BoxGeometry(w,h,d),color,x,y,z,0,0,rz);
  }
  function ring(color,x,y,z,r,t,rx=0,ry=0) {
    part(new T.TorusGeometry(r,t,5,24),color,x,y,z,rx,ry);
  }
  function cord(color,pts,r) {
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    part(new T.TubeGeometry(path,Math.max(8,pts.length*2),r,5),color,0,0,0);
  }
  function join(mat) {
    const geo=mergeGeometries(parts);
    parts.forEach(p=>p.dispose());
    parts.length=0;
    const obj=new T.Mesh(geo,mat || new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
    obj.receiveShadow=true;
    return obj;
  }
  return {oval,box,cylinder,part,ring,cord,join};
}

const colors=[
  [0xc42e26,0xffdf9b,0x852431],[0x295a83,0xf84e37,0x1b2941],
  [0xe8a342,0x22696e,0x755e52],[0x287a7c,0xffe58c,0x274450],
  [0x9e4049,0xf1dfc2,0x544175],[0x4a65bd,0xff8c38,0x2a407b],
];
const brown=0x3c2330, white=0xffefd8, face=0xffc08b, boot=0x492d32;

function suit(index) {
  const {oval,box,cylinder,ring,cord,join}=kit();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  mat.userData.fill={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.hbFill=mat.userData.fill;
    shader.fragmentShader="uniform float hbFill;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=diffuseColor.rgb*vec3(1.,.68,.44)*hbFill*(.5+.5*max(0.,normal.z));\n#include <opaque_fragment>"
    );
  };
  const [coat,scarf,trim]=colors[index];
  const clothes={};
  // Fur hood, quilted coat, scarf with a fringed end, pockets and toggles.
  oval(white,0,1.15,-.122,.343,.247,.211);
  for (let i=0;i<4;i++) {
    oval(coat,0,.712+i*.115,0,.304-i*.011,.159,.251-i*.01);
  }
  oval(trim,0,.607,0,.276,.043,.21);
  box(trim,0,.829,.216,.018,.443,.019);
  for (const sign of [-1,1]) {
    box(trim,sign*.184,.754,.176,.123,.041,.045,sign*.24);
    for (let i=0;i<3;i++) oval(0xd69957,sign*.038,.73+i*.115,.248-i*.012,.018);
  }
  oval(scarf,0,1.121,.018,.312,.107,.253);
  oval(scarf,0,1.192,.023,.323,.074,.236,-.06);
  box(scarf,-.118,.992,.227,.145,.373,.042,-.18);
  box(white,-.146,.871,.252,.142,.027,.01,-.18);
  for (let i=0;i<5;i++) box(scarf,-.21+.026*i,.794,.253,.014,.071,.009,-.14);
  clothes.body=join(mat);
  oval(brown,0,.208,-.021,.324,.311,.29);
  oval(face,0,.193,.05,.306,.289,.276);
  for (const k of [-1,1]) {
    oval(face,k*.299,.164,0,.056,.068,.048);
    oval(0xe67c61,k*.158,.119,.287,.058,.03,.012);
    oval(0x281d2c,k*.114,.19,.305,.027,.042,.018);
    oval(0xfffaff,k*.119,.211,.322,.009);
    oval(brown,k*.126,.266,.292,.041,.008,.012,k*.1);
    oval(brown,k*.262,.295,.162,.049,.124,.088,k*.2);
    oval(trim,k*.311,.215,-.035,.046,.129,.127);
    oval(scarf,k*.333,.215,-.031,.04,.096,.094);
  }
  oval(0xec9a6e,0,.142,.32,.025,.02,.021);
  cord(0x9d4432,[[-.051,.086,.304],[0,.067,.308],[.051,.086,.304]],.009);
  for (let k=-3;k<4;k++) oval(brown,k*.062,.385-.055*Math.cos(k*.9),.213,.071,.087,.062,.42);
  oval(index%2===0?coat:trim,0,.446,-.014,.346,.241,.323);
  cylinder(index%2===0?coat:trim,0,.415,0,.344,.346,.103,22);
  cylinder(white,0,.402,0,.359,.357,.067,28);
  cylinder(scarf,0,.402,0,.362,.362,.032,28);
  ring(index%2===0?coat:trim,0,.366,0,.341,.018,Math.PI/2);
  if(index%2===0) {
    oval(white,0,.693,-.049,.091);
    for(let i=-3;i<=3;i++)
      oval(white,.078*i,.528,.285-.011*i*i,.013,.03,.014,i*.16);
  } else {
    box(scarf,0,.476,.338,.107,.085,.017);
    box(white,0,.476,.349,.068,.014,.008);
    box(white,0,.476,.349,.014,.06,.008);
  }
  clothes.head=join(mat);
  oval(coat,0,-.157,0,.114,.237,.128);
  oval(coat,0,-.307,0,.109,.145,.112);
  cylinder(white,0,-.396,0,.103,.096,.067);
  oval(trim,0,-.473,.001,.086,.106,.09);
  oval(trim,0,-.462,.074,.041,.057,.062);
  clothes.arm=join(mat);
  cylinder(trim,0,-.205,0,.107,.122,.42);
  oval(boot,0,-.428,.034,.133,.147,.165);
  oval(boot,0,-.501,.064,.147,.085,.204);
  cylinder(white,0,-.356,0,.138,.134,.071);
  box(0x272340,0,-.558,.068,.235,.053,.327);
  clothes.leg=join(mat);
  return clothes;
}


export function character(model) {
  const group=new T.Group(), body=model.body.clone(), head=model.head.clone();
  body.add(head);
  head.position.y=1.205;
  group.add(body);
  const arms=[], legs=[];
  for(const k of [-1,1]) {
    const arm=model.arm.clone(), leg=model.leg.clone();
    arm.position.set(k*.242,1.025,0);
    leg.position.set(k*.125,.591,0);
    body.add(arm,leg);
    arms.push(arm);legs.push(leg);
  }
  function pose(time,move=0,wave=0,mode="stand") {
    const stride=Math.sin(time*6.88)*move;
    head.rotation.y=.12*Math.sin(time*1.35);
    head.rotation.z=.035*Math.cos(time*2.2);
    body.position.y=Math.abs(stride)*.039+.007*Math.sin(time*2.4);
    body.rotation.x=mode==="sled" ? -.13 : mode==="pull" ? -.32 : move*.057;
    for (let i=0;i<2;i++) {
      const s=i===0?-1:1;
      const a=arms[i], b=legs[i];
      a.rotation.z=s*(.22+((i===1&&wave)?wave*(1.99+.38*Math.sin(time*5)):0));
      a.rotation.x=stride*s*.55;
      b.rotation.x=-stride*s*.49;
      b.rotation.z=0;
      if (mode==="skate") {
        a.rotation.z=s*(1.32+.24*Math.cos(time*3));
        b.rotation.z=s*.29;
        b.rotation.x=.47+.28*s*Math.sin(time*3.5);
      }
      if (mode==="sled") {
        b.rotation.x=-1.36;
        a.rotation.z=s*.63;
        a.rotation.x=-.73;
        body.position.y=-.348;
      }
      if (mode==="pull") {
        a.rotation.x=-1.69+.22*Math.sin(time*4);
        b.rotation.x=s*.29;
      }
      if (mode==="music") a.rotation.x=-1.2+s*.78*Math.sin(time*8);
    }
  }
  return {group,pose,arms,head};
}

const guides = {
  gate:[49,-2.27,0],tree:[16.5,-2.61,1],fish:[31.22,12.67,2],
  bells:[-25,13.13,3],wheel:[-42.2,9.21,4],slide:[-11.73,32.51,5],
  stage:[-85.51,22.46,0],house:[-70.76,27.42,4],
  waltz:[-70.83,-2.65,5],top:[-50.64,-16.18,3],river:[-29.89,-23.61,1],
};
const walkers=[
  [35,2.6,18,2.6], [40,-1.5,21,-1.5],[15.5,4.4,15.5,14.1],
  [-12,-2.1,-32,-2.1],[-14,-3,-34,-3],[-19,3,-19,20],[-22,8,-35,8],
  [-60,-1,-39,-1],[-72,15,-81,15],[-47,-9,-30,-9], [11,19,0,19],
  [28,-5,28,-18],[-70,-25,-61,-25],[-79,4,-87,4],[-37,-12,-37,-20],
];

export function people(scene,plan) {
  const suits=colors.map((_,i)=>suit(i));
  const people=Object.entries(guides).map(([id,[x,y,style]])=>{
    const c=character(suits[style]);
    c.group.position.set(x,id==="house"?.082:0,-y);
    scene.add(c.group);
    return {...c,id,x,y};
  });
  const crowd=walkers.map(([x,y,b,c],i)=>{
    const man=character(suits[(i+2)%suits.length]);
    scene.add(man.group);
    man.group.scale.setScalar(.75+i%3*.114);
    return {...man,x,y,b,c};
  });
  const shadow=new T.InstancedMesh(new T.CircleGeometry(.46,16).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x1a2141,transparent:true,opacity:.18,depthWrite:false}),
    people.length+crowd.length);
  shadow.frustumCulled=false;
  scene.add(shadow);
  const mat=new T.Matrix4();
  function paint(t,eye,round,still,low,day,aspect) {
    for (const suit of suits) suit.head.material.userData.fill.value=.06+.53*(1-day);
    let count=0;
    const time=still ? 0 : t;
    const shade=c=>{
      const {x,y,z}=c.group.position;
      shadow.setMatrixAt(count++,mat.makeTranslation(x,y+.081,z));
    };
    for (const [i,c] of people.entries()) {
      const yPos=c.id==="gate" && aspect<.87 ? -.65 : c.y;
      c.group.position.z=-yPos;
      const d=distance(eye,[c.x,yPos]);
      c.group.visible=d>.72 && d<(low?32:65) && !(round?.id==="tree" && c.id==="tree");
      if (!c.group.visible) continue;
      const [x,y]=d<9 ? eye : plan.stops[c.id][0];
      c.group.rotation.y=Math.atan2(x-c.x,yPos-y);
      c.pose(time+i,0,d<11?1:0,c.id==="stage"&&round?.id==="stage"?"music":"stand");
      shade(c);
    }
    for (const [i,c] of crowd.entries()) {
      const p=time/(12+i%4)+i*2.1,v=.5+Math.cos(p)*.5;
      const x=c.x+(c.b-c.x)*v,y=c.y+(c.c-c.y)*v;
      const d=distance(eye,[x,y]);
      c.group.visible=d>1.2 && d<(low?24:58);
      if (!c.group.visible) continue;
      c.group.position.set(x,.016,-y);
      c.group.rotation.y=Math.atan2(c.x-c.b,c.c-c.y)+(Math.sin(p)<0?Math.PI:0);
      c.pose(time+i*.237,still?0:.95);
      shade(c);
    }
    shadow.count=count;
    shadow.instanceMatrix.needsUpdate=true;
  }
  function tapped(ray,id) {
    const guide=people.find(person=>person.id===id);
    return !!guide?.group.visible && ray.intersectObject(guide.group,true).length>0;
  }
  return {paint,tapped,cast:i=>character(suits[i])};
}
