import * as T from "three";
import {courseAt, flowers} from "./river.mjs";
import {canvasMap, vec} from "./matter.mjs";
import {disposeGroup, fish} from "./models.mjs";
import {pigments} from "./pigments.mjs";

function petalMap(){
  return canvasMap(160,(ctx,n)=>{
    ctx.translate(n/2,n/2);
    const g=ctx.createRadialGradient(0,0,3,0,0,n/2);
    g.addColorStop(0,"#ffbd30");g.addColorStop(.5,"#ffd670a6");g.addColorStop(1,"#ff9e3100");
    ctx.fillStyle=g;ctx.fillRect(-80,-80,n,n);
    ctx.strokeStyle="#fff9bd";ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,61,0,2*Math.PI);ctx.stroke();
    for(let j=0;j<5;j++){
      ctx.rotate(2*Math.PI/5);
      ctx.beginPath();ctx.ellipse(0,-27,18,24,0,0,2*Math.PI);
      ctx.fillStyle="#ff7155";ctx.fill();ctx.stroke();
    }
    ctx.fillStyle="#fff0a3";ctx.beginPath();ctx.arc(0,0,12,0,2*Math.PI);ctx.fill();
  });
}

export function riverView(scene,trip,lamp){
  const body=new T.Group(),shadow=fish(lamp);
  body.add(shadow);
  scene.add(body);
  shadow.scale.setScalar(.37);
  const hue=pigments[lamp.tone].light;
  const haloMap=canvasMap(128,(ctx,n)=>{
    const g=ctx.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,"#fffce5");g.addColorStop(.5,hue+"62");g.addColorStop(1,hue+"00");
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
  const halo=new T.Mesh(new T.PlaneGeometry(1.15,.77).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  body.add(halo);
  const badgeMap=petalMap();
  const badges=flowers.map((s,i)=>{
    const {x,y,broad}=courseAt(s,trip.lanes[i]);
    const span=.489+.215*broad;
    const badge=new T.Mesh(new T.PlaneGeometry(span,span).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:badgeMap,transparent:true,depthWrite:false}));
    badge.position.copy(vec(x,y,-.168));
    body.add(badge);
    return badge;
  });
  const waves=Array.from({length:5},()=>{
    const mesh=new T.Mesh(new T.RingGeometry(.95,1,32).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({transparent:true,color:0xffea99,depthWrite:false}));
    body.add(mesh);
    return mesh;
  });
  const gleam=new T.PointLight(hue,.76,1.74);
  body.add(gleam);
  const aim=new T.Vector3();
  const tail=shadow.getObjectByName("tail");
  let flash=-10;
  function update(t,camera,still,event){
    const {s,side,next}=trip, here=courseAt(s,side),centre=courseAt(s,0,1.58);
    if(event==="hit")flash=t;
    const glow=Math.max(0,1-(t-flash)*1.83);
    const {x,y,dx,dy,broad,covered}=here;
    const az=Math.atan2(dy,dx);
    const sideScale=.392+.132*broad;
    shadow.scale.setScalar(sideScale);
    shadow.position.copy(vec(x,y,-.17));
    shadow.rotation.set(-Math.PI/2,az+(still?0:.067*Math.sin(t*8)),0,"YXZ");
    tail.rotation.y=still?0:Math.sin(10*t)*.3;
    halo.position.copy(vec(x,y,covered?.044:-.281));
    halo.rotation.y=az;
    halo.scale.setScalar(1+.5*broad+glow*.32);
    halo.material.opacity=covered?.64:.84;
    gleam.position.copy(vec(x,y,.173));gleam.intensity=.59+glow*1.84;
    for(const [i,badge] of badges.entries()){
      badge.visible=i>=next&&flowers[i]-s<8;
      if(!badge.visible)continue;
      badge.rotation.y=still?0:t*.74;
      badge.scale.setScalar(still?1:1+.054*Math.sin(t*4.5+i));
    }
    for(const [i,wave] of waves.entries()){
      const f=still?i/5:((i*.2+s*.74)%1);
      const prev=courseAt(s-f*.88,side);
      wave.position.copy(vec(prev.x,prev.y,prev.covered?.06:-.264));
      const radius=(.08+.32*f)*(1+.57*broad);
      wave.scale.set(radius,1,radius);
      wave.material.opacity=.78*(1-f);
    }
    if(s>=78){
      // Surface on the far side of the real opening in the bridge.
      camera.position.copy(vec(3.84,-40.49,.81));
      camera.up.set(0,1,0);
      camera.lookAt(aim.copy(vec(x,y,.13)));
      camera.fov=camera.aspect<.8?69:47;
    }else{
      // The direction of flow always points towards the top of the screen.
      // The slower steering mode also waits for input before each flower.
      const h=(camera.aspect<.8?3.49:2.6)+centre.broad*.74;
      const back=still?.09:1.09;
      camera.position.copy(vec(centre.x-centre.dx*back,centre.y-centre.dy*back,h));
      camera.up.set(centre.dx,0,-centre.dy);
      camera.lookAt(aim.copy(vec(centre.x+centre.dx*.72,centre.y+centre.dy*.72,-.26)));
      camera.fov=camera.aspect<.8?66:61;
    }
    camera.updateProjectionMatrix();
  }
  return {update,dispose(){disposeGroup(body);}};
}
