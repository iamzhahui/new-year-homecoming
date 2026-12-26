import * as T from "three";
import { threads, moonPaths, objective } from "./quest.mjs";
import { printArt } from "./prints.mjs";
import { clamp } from "./paths.mjs";

const full=2*Math.PI;
const material=color=>new T.MeshBasicMaterial({color,fog:false});
function add(parent,geo,mat,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,mat);
  o.position.set(x,y,z);
  parent.add(o);
  return o;
}
function token(parent,index,r) {
  const map=new T.CanvasTexture(printArt(index));
  map.colorSpace=T.SRGBColorSpace;
  return add(parent,new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({
    map,alphaTest:.2,transparent:true,fog:false,side:T.DoubleSide
  }));
}
function halo(parent,color,r) {
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{tint:{value:new T.Color(color)}},
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 tex;uniform vec3 tint;
      void main(){float a=max(0.,1.-2.*length(tex-.5));gl_FragColor=vec4(tint,a*a);
      #include <colorspace_fragment>
      }`
  });
  return add(parent,new T.PlaneGeometry(r,r),mat,0,0,-.056);
}
function moonChart(camera) {
  const root=new T.Group();
  camera.add(root);
  const arms=moonPaths.map((path,i)=>{
    const {color,print}=threads[i];
    const solid=material(color);
    const hint=new T.MeshBasicMaterial({color:0xfff3ca,transparent:true,opacity:.48,depthWrite:false});
    const pieces=path.slice(0,-1).map(([x,y],n)=>{
      const [nx,ny]=path[n+1];
      const start=new T.Vector3(x,-y,0),end=new T.Vector3(nx,-ny,0);
      const ray=add(root,new T.TubeGeometry(new T.LineCurve3(start,end),16,.006,5),solid);
      const dots=Array.from({length:7},(_,j)=>{
        const p=start.clone().lerp(end,(j+1)/8);
        return add(root,new T.SphereGeometry(.009,6,4),hint,p.x,p.y);
      });
      const star=add(root,new T.OctahedronGeometry(.041),solid,x,-y,.006);
      star.scale.y=1.41;
      const glint=halo(root,color,.32);
      glint.position.set(x,-y,-.03);
      return {star,glint,dots,ray};
    });
    const sign=token(root,print,.29);
    sign.renderOrder=9;
    return {pieces,sign};
  });
  const burst=Array.from({length:40},(_,i)=>{
    const star=add(root,new T.OctahedronGeometry(.016),material(threads[i%3].color));
    star.scale.y=2;
    return star;
  });
  return (s,still)=>{
    root.visible=s?.id==="moon";
    if(!root.visible)return;
    const unit=Math.tan(camera.fov*Math.PI/360);
    const size=unit*Math.min(1,camera.aspect)*.79;
    root.position.set(0,0,-1);
    root.scale.setScalar(size);
    for(const [i,{pieces,sign}] of arms.entries()) {
      const complete=s.joined.includes(i);
      const n=complete?4:s.line===i?s.node:0;
      for(const [k,piece] of pieces.entries()){
        const active=n===k && (s.line===i || s.line<0);
        piece.glint.visible=active || complete;
        piece.glint.scale.setScalar(still || !active?1:1.25+.28*Math.sin(5*s.t));
        piece.star.visible=complete || k!==Math.max(0,n-1);
        piece.star.rotation.y=still?0:2*s.t;
        piece.star.scale.x=piece.star.scale.y=active?1.8:1;
        piece.ray.visible=k+1<n;
        for(const dot of piece.dots)dot.visible=!piece.ray.visible;
      }
      sign.position.set(moonPaths[i][0][0],-moonPaths[i][0][1],.021);
      if(complete) {
        const a=full*i/3+(still?0:s.t*.41);
        sign.position.set(.253*Math.sin(a),.36+.253*Math.cos(a),.025);
      } else if(n) {
        const [x,y]=moonPaths[i][n-1];
        sign.position.set(x,-y,.025);
      }
      sign.scale.setScalar(complete?.66:1);
    }
    for(const [i,o] of burst.entries()){
      o.visible=s.done;
      if(!o.visible)continue;
      const a=i*2.4,r=.15+(still?.67:((s.t-s.finish)*.48+i*.173)%1)*.84;
      o.position.set(Math.sin(a)*r,.36+Math.cos(a)*r,0);
      o.rotation.z=-a;
    }
  };
}

// Project the player's route onto the snow in short, moving runs. A straight
// compass bearing on its own can point directly through the tower.
function breadcrumbs(scene) {
  const group=new T.Group();
  scene.add(group);
  const geo=new T.OctahedronGeometry(.054);
  const gold=material(0xffde82);
  const dots=Array.from({length:15},()=>add(group,geo,gold));
  const clay=new T.Shape();
  clay.moveTo(0,-.094);
  clay.bezierCurveTo(-.07,-.118,-.069,.041,.012,.118);
  clay.bezierCurveTo(.027,.039,.046,-.077,0,-.094);
  const hoof=new T.ShapeGeometry(clay);
  const tracks=Array.from({length:7},()=>{
    const pair=new T.Group();
    group.add(pair);
    for(const side of [-1,1]){
      const toe=add(pair,hoof,gold,side*.055,0);
      toe.rotation.x=-Math.PI/2;
      toe.scale.x=-side;
    }
    return pair;
  });
  gold.side=T.DoubleSide;
  return (game,eye,time,clean)=>{
    const path=game.trail();
    group.visible=!!path.length && !clean;
    if(!group.visible)return;
    const shine=game.glow;
    gold.color.set(shine>0?0xffef92:0xffd973);
    const sheep=objective(game.book)==="river";
    let from=eye, d=1.4+time*.66%.88,index=0;
    for(const [i,dot] of dots.entries()){
      const pair=i%2?tracks[(i-1)/2]:null;
      if(pair)pair.visible=false;
      let to=path[index];
      while(to) {
        const len=Math.hypot(to[0]-from[0],to[1]-from[1]);
        if(len>d) {
          const f=d/len;
          dot.position.set(from[0]+(to[0]-from[0])*f,.16+.06*Math.sin(d+time*1.4)+shine*.19,
            -from[1]-(to[1]-from[1])*f);
          dot.rotation.y=time;
          dot.scale.setScalar((1+shine*.34)*clamp(Math.hypot(eye[0]-dot.position.x,eye[1]+dot.position.z)*.145,.34,1));
          if(pair && sheep) {
            pair.visible=true;
            pair.position.copy(dot.position);
            pair.position.y=.068;
            pair.rotation.y=-Math.atan2(to[0]-from[0],to[1]-from[1]);
            pair.translateX(i%4===1?.125:-.125);
          }
          dot.scale.y*=1+.43*Math.sin(d*2);
          break;
        }
        d-=len;
        from=to;
        to=path[++index];
      }
      dot.visible=!!to && !pair?.visible;
      d+=.88;
    }
  };
}
export function spirits(scene,camera) {
  const fly=breadcrumbs(scene), chart=moonChart(camera);
  const jewels=threads.map(({print,color})=>{
    const base=new T.Group();
    scene.add(base);
    halo(base,color,2.6);
    const image=token(base,print,1.04);
    const trim=add(base,new T.TorusGeometry(.61,.009,6,48),material(color));
    const ring=add(base,new T.RingGeometry(.623,.661,64,1,Math.PI/2),material(0xfff3b4));
    const flakes=Array.from({length:8},(_,i)=>add(base,new T.OctahedronGeometry(i%2?.032:.018),material(color)));
    return {base,image,trim,ring,flakes};
  });
  return (game,t,eye,clean)=>{
    const {round,book,options:{still}}=game;
    const time=still?0:t;
    chart(round,still);
    fly(game,eye,time,clean);
    for(const [i,{base,image,trim,ring,flakes}] of jewels.entries()){
      const {id,at}=threads[i];
      const distance=Math.hypot(eye[0]-at[0],eye[1]-at[1]);
      base.visible=!round && !clean && book.done.includes("gate") && !book.found.includes(id) && distance<40 && distance>.35;
      if(!base.visible)continue;
      const charge=game.spirit?.id===id?game.charge:0;
      base.position.set(at[0],at[2]+.084*Math.sin(time*2),-at[1]);
      base.quaternion.copy(camera.quaternion);
      base.scale.setScalar(clamp(distance/3,.32,1.45)*(1+.15*charge));
      image.rotation.z=.11*Math.sin(2*time);
      trim.rotation.y=.38*Math.sin(time);
      ring.geometry.setDrawRange(0,6*Math.round(charge*64));
      for(const [j,flake] of flakes.entries()){
        const a=j*full/8+time*(.5+charge),r=.77+.08*Math.sin(j+time);
        flake.position.set(r*Math.cos(a),r*Math.sin(a),.05);
        flake.rotation.z=a;
      }
    }
  };
}

// A real rack of bells suspended from the nearest arch. Strike and drag
// share the same pitch positions as the drawn bells, including on phones.
export function bellCentre(i,aspect){
  const spread=Math.min(1.54,aspect)*.267;
  return [(i-3)*spread,.03+.017*(i-3)**2];
}
export function chimes(camera) {
  const rack=new T.Group();
  camera.add(rack);
  // A light falloff behind the rack separates the instruments from lanterns.
  const veil=add(rack,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 tex;
      void main(){float k=1.-smoothstep(.1,.5,abs(tex.y-.5));gl_FragColor=vec4(.003,.012,.057,.64*k);
      #include <colorspace_fragment>
      }`
  }),0,0,-.32);
  veil.renderOrder=-1;
  const bells=Array.from({length:7},(_,i)=>{
    const group=new T.Group();
    rack.add(group);
    const string=material(0x713726);
    add(group,new T.CylinderGeometry(.009,.009,1.32,6),string,0,.86);
    add(group,new T.TorusGeometry(.058,.018,6,20),material(0xffc457),0,.212);
    const profile=[[.173,-.114],[.168,-.09],[.134,-.04],[.103,.124],[.072,.151],[0,.17]];
    const brass=new T.MeshPhongMaterial({color:0xfacb67,specular:0xfff8b8,shininess:52,side:T.DoubleSide});
    add(group,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20),brass);
    for(const [r,y] of [[.166,-.10],[.108,.093],[.112,.072]])
      add(group,new T.TorusGeometry(r,.012,6,20),material(0xffdb75),0,y).rotation.x=Math.PI/2;
    add(group,new T.SphereGeometry(.048,10,8),material(0xffe9b8),0,-.137);
    const ribbon=add(group,new T.BoxGeometry(.069,.191,.018),material(0xbe382b),0,-.27);
    add(group,new T.OctahedronGeometry(.028),material(0xffe1a1),0,-.254,.022);
    const pulse=halo(group,0xffc360,.87);
    return {group,brass,ribbon,pulse,i};
  });
  return (s,still)=>{
    rack.visible=s?.id==="bells" && s.stage==="choose";
    if(!rack.visible)return;
    const d=1.21;
    rack.position.z=-d;
    veil.scale.set(1.6*camera.aspect,.92*Math.min(1,camera.aspect),1);
    rack.scale.setScalar(d*Math.tan(camera.fov*Math.PI/360));
    for(const {group,brass,ribbon,pulse,i} of bells){
      const [x,y]=bellCentre(i,camera.aspect);
      const age=s.t-(s.strikes[i]??-3), energy=Math.max(0,1-age/.76);
      group.position.set(x,y,0);
      group.scale.setScalar(Math.min(1,camera.aspect*.68));
      group.rotation.z=still?0:Math.sin(s.t*1.42+i)*.04+energy*.49*Math.sin(age*20);
      ribbon.material.color.set(s.theme?0x1187ad:0xb8271c);
      brass.color.set(s.theme?0x86dffc:0xffb644);
      brass.emissive.set(s.theme?0x096289:0x9c430a).multiplyScalar(1+energy*2);
      pulse.visible=energy>0;
      pulse.scale.setScalar(.8+energy*.61);
    }
  };
}
