import * as T from "three";
import {vec,canvasMap} from "./matter.mjs";
import {disposeGroup,sculpt} from "./models.mjs";
import {placeGoods} from "./courtyard.mjs";
import {court,spots,sizes} from "./encounters.mjs";
import {add,carp,hand,lanternDrum,ripple,seal,skiff,tub,windBell} from "./props.mjs";

const clamp=x=>Math.min(1,Math.max(x,0));
const ease=x=>{const v=clamp(x);return v*v*(3-2*v);};
const pulse=x=>Math.sin(clamp(x)*Math.PI);
const tau=2*Math.PI;

// Keep the real village, sky and reflections behind the work in your hands.
// Off-axis cameras suggested by the shoreline, each at a standing or kneeling height.
// Eye / aim / flow vector in the village. The middle reach is seen from
// the other bank, so following the same screen direction cannot solve it.
const reaches=[
  [[-15.41,-6.5,1.29],[-17,-6.5,-.25],[0,-1]],
  [[-13.3,1.42,1.34],[-13.3,0,-.25],[-1,0]],
  [[1.56,1.27,1.35],[0,1.27,-.25],[0,-1]],
];
export function fieldCamera(camera,id,leg=0){
  if(court[id]){
    const {eye,at,unit}=court[id];
    camera.position.copy(vec(...eye));
    camera.lookAt(vec(...at));
    const distance=camera.position.distanceTo(vec(...at));
    camera.fov=Math.atan(unit/(2*distance*Math.min(camera.aspect/4,.32)))*360/Math.PI;
    camera.updateProjectionMatrix();
    return;
  }
  const [eye,at,fov]={
    upstream:[reaches[leg][0],reaches[leg][1],53],
    drum:[[13.61,12.7,1.53],[5,14.8,1.32],61],
    letter:[[-4.28,-40,2.93],[-9.6,-37,.26],57],
    bells:[[-36.55,27.7,1.57],[-35.3,32,3.13],56],
    sluice:[[-16.26,-7,1.38],[-17,-5.05,.12],57],
    moon:[[0,4.48,1.55],[0,19,1.59],52],
    stars:[[-3,-22.6,1.54],[-3,-45,8.03],60],
  }[id];
  camera.position.copy(vec(...eye));
  camera.lookAt(vec(...at));
  if(id==="moon"&&camera.aspect<.8)camera.rotateY(.069);
  camera.fov=fov+(camera.aspect<.83?9:0);
  camera.updateProjectionMatrix();
}
function driftingPlums(world,leg){
  const [, [x,y], [dx,dy]]=reaches[leg];
  const group=add(world,new T.Group());
  // These petals sit just over the actual water, so the canal walls and
  // bridges occlude the ones drifting under them.
  const petals=Array.from({length:7},(_,i)=>{
    const petal=add(group,sculpt(({orb,block})=>{
      for(let j=0;j<5;j++){
        const a=j*tau/5;
        orb(i%2?0xf47c77:0xed4038,.061*Math.sin(a),0,.061*Math.cos(a),.038,.012,.056,0,a);
      }
      orb(0xffdc79,0,.016,0,.029,.016,.029);
      for(const d of [-1,1])block(0xaee5d5,-.14,0,d*.09,.135,.004,.008,0,d*.47);
    },true));
    petal.scale.setScalar(.81+(i%3)*.15);
    return petal;
  });
  return {
    dispose:()=>disposeGroup(group),
    update(time,still){
      petals.forEach((p,i)=>{
        const t=still?0:time;
        const a=(i*.93+t*.59)%6.51-3.255;
        const b=Math.sin(i*3.523+t*.71)*.22;
        p.position.set(x+dx*a+dy*b,-.286,-y-dy*a+dx*b);
        p.rotation.y=Math.atan2(dy,dx)+Math.sin(i+t*1.3)*.14;
      });
    },
  };
}
function glowMap(){
  return canvasMap(128,(ctx,n)=>{
    const m=n/2,r=ctx.createRadialGradient(m,m,0,m,m,m);
    for(const [at,color] of [[0,"#fff8a9"],[.12,"#ffcf6dbb"],[.45,"#f693343d"],[1,"#ff8f2600"]])r.addColorStop(at,color);
    ctx.fillStyle=r;ctx.fillRect(0,0,n,n);
  });
}
// Bend the sleeve back towards the viewer so it leaves the frame even
// on a tall phone, without scaling the hand or its brush.
function reach(brush=false,side=1){
  const wrist=hand(brush,false);
  const path=new T.CatmullRomCurve3([
    new T.Vector3(0,-.162,0),new T.Vector3(0,-.47,.012),
    new T.Vector3(.13*side,-.84,.12),new T.Vector3(.72*side,-1.38,.43),
    new T.Vector3(1.76*side,-1.88,1.17),new T.Vector3(2.8*side,-2.36,2.12),
  ]);
  // The elbow is closer to the viewer than the wrist. Widen the cotton
  // coat over the bend and turn it outwards, clear of the touch targets.
  const steps=26,sides=16;
  const sleeve=new T.TubeGeometry(path,steps,1,sides,false);
  const p=sleeve.attributes.position,vertex=new T.Vector3();
  const colors=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps,center=path.getPointAt(u);
    const radius=.153+.27*u;
    const tint=new T.Color(i===3?0x992119:i===4?0xcc452a:0xb53122);
    for(let j=0;j<=sides;j++){
      const k=i*(sides+1)+j;
      vertex.fromBufferAttribute(p,k).sub(center).multiplyScalar(radius).add(center);
      p.setXYZ(k,vertex.x,vertex.y,vertex.z);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  sleeve.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  add(wrist,new T.Mesh(sleeve,new T.MeshLambertMaterial({vertexColors:true})));
  return wrist;
}
function boats(scene,g,{state:s}){
  const letters=spots.letter.map(([x,y],i)=>{
    const hull=add(scene,skiff(s.order[i]),x,y);
    const wake=add(scene,ripple(),x,y-.16,-.15);
    const light=g(1.4,x,y);
    return {hull,wake,light,x,y};
  });
  const wrist=add(scene,reach());
  return ({state,t,age,still})=>{
    const up=state.done?ease(age*1.62):0;
    wrist.visible=state.done;
    letters.forEach(({hull,wake,light,x,y},i)=>{
      const bob=still?0:Math.sin(t*1.5+i*2);
      const picked=i===state.hit,raise=picked?up:0;
      const shake=picked&&state.wrong?pulse(age*2):0;
      hull.position.set(x*(1-raise)+shake*.06,y*(1-raise)+.04*bob+(picked?0:-up*.27),.62*raise);
      hull.rotation.set(.07+.16*raise,-x*.155*(1-raise),.043*bob+shake*.19);
      hull.scale.setScalar(1-.24*(up-raise)+.49*raise);
      wake.position.y=y-.18+bob*.022;
      wake.scale.setScalar(.95+.085*bob);
      wake.rotation.y=.25*bob;
      light.visible=state.done?picked:state.hint&&s.order[i]===0;
      if(light.visible)light.position.copy(hull.position).z-=.14;
      if(state.done&&picked){
        wrist.position.set(hull.position.x+.24,hull.position.y-.33-(1-up)*1.28,.65);
        wrist.rotation.z=.33;
      }
    });
  };
}
function bells(scene,g){
  const set=spots.bells.map(([x,y],i)=>{
    const bell=add(scene,windBell(i),x,y+.92);
    const light=g(1.95,x,y);
    return {bell,light};
  });
  const wrist=add(scene,reach());
  return ({state,t,age,still})=>{
    const k=state.hit;
    const hit=state.demo?state.echo:k;
    const weight=still?0:pulse(age/.49);
    wrist.visible=!state.demo&&weight>0&&hit>=0;
    if(wrist.visible){
      wrist.position.set(spots.bells[k][0]*.91+.14,-1.9+1.31*weight,.64);
      wrist.rotation.z=.33;
    }
    set.forEach(({bell,light},i)=>{
      const struck=i===hit;
      const swing=struck?.227*Math.sin(13*age)*Math.exp(-2.65*age):0;
      bell.rotation.z=still?0:swing+.024*Math.sin(t*1.6+i);
      bell.rotation.y=still?0:-.05*(i-1)+Math.sin(t+i)*.059;
      light.visible=state.done||struck&&age<.66||(state.hint&&state.tune[state.step]===i);
      if(light.visible)light.material.opacity=state.done?.9:.52+weight*.45;
    });
  };
}
function buckets(scene,g){
  const tubs=spots.sluice.map(([x,y],i)=>{
    const part=tub(i);
    add(scene,part.root,x,y);
    return {...part,x,y,light:g(1.9,x,y)};
  });
  const stream=add(scene,sculpt(({orb,rod})=>{
    rod(0x8bfbfe,0,0,0,.026,1,.026);
    orb(0xc0ffff,0,-.48,0,.05,.052,.05);
  },true));
  const board=add(scene,sculpt(({block})=>{
    for(let i=0;i<5;i++)block(i%2?0x673722:0x5a2c1b,0,0,(i-2)*.4,4.3,.124,.39);
    block(0xaf733b,0,-.07,1.01,4.32,.065,.024);
  }),0,-.5,-.16);
  board.rotation.x=.31;
  const wrist=add(scene,reach());
  return ({state,t,age,still})=>{
    const [from,to]=state.pour||[];
    const a=still?1:clamp(age/.91);
    const lift=ease(a*3)*(1-ease((a-.67)*3));
    const fill=ease((a-.29)*2.7);
    const side=Math.sign(to-from);
    stream.visible=a>.28&&a<.69&&to!=null;
    wrist.visible=false;
    for(const [i,part] of tubs.entries()){
      const {root,water,wave,light,h,x,y}=part;
      const selected=i===state.selected,held=i===from&&lift>0;
      const high=held?lift:selected?.19:0;
      root.position.set(x,y+(h-.76)*.52+high,0);
      root.rotation.set(.31,0,held?-side*lift*.98:0);
      if(held){
        root.position.x+=(tubs[to].x-x-side*.5)*lift;
        root.position.z=.17*lift;
        wrist.visible=true;
        wrist.position.set(root.position.x-side*.23,root.position.y-h*.48,.39);
        wrist.rotation.z=-.13*side;
      }
      const old=state.pour?state.moves.at(-1)[i]:state.volumes[i];
      const fraction=T.MathUtils.lerp(old,state.volumes[i],fill)/sizes[i];
      water.visible=fraction>.002;
      water.position.y=-h*.46+h*.89*fraction;
      wave.rotation.z=still?0:Math.sin(2*t+i)*.19;
      light.visible=state.done?i!==2:selected;
    }
    if(stream.visible){
      const src=tubs[from],target=tubs[to],end=target.root.position.y+target.water.position.y;
      const lip=src.root.position.clone().add(new T.Vector3(side*src.r*.91,src.h*.5,0).applyQuaternion(src.root.quaternion));
      const dest=new T.Vector3(target.x,end,.12);
      stream.position.copy(lip).lerp(dest,.5);
      stream.scale.y=lip.distanceTo(dest);
      stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),lip.sub(dest).normalize());
    }
  };
}
function fishLight(scene,g,{state:s,lamp,pond}){
  const {root,tail,pupil,set}=carp(lamp);
  add(scene,root);
  const gems=spots.moon.slice(0,3).map(([x,y],i)=>{
    const gem=add(scene,seal(s.order[i]),x,y);
    return {gem,x,y,glow:g(1.05,x,y)};
  });
  const glow=g(3.4,.15,.17),eye=g(.73,1.04,.26);
  const brush=add(scene,reach(true)),left=add(scene,reach(false,-1));
  left.rotation.z=-.31;
  const flightEnd=new T.Vector3();
  return ({state,t,age,still,camera})=>{
    const lift=state.done?ease((age-.54)*.54):0;
    const w=still?0:Math.sin(t*1.53);
    const dot=state.done&&age>.21;
    if(tail)tail.rotation.y=Math.sin(t*3.9)*.24;
    pupil.visible=!dot;
    eye.visible=!dot&&state.step===3;
    eye.position.z=.51;
    glow.material.opacity=dot?.92:.48;
    if(lift===0){
      if(root.parent!==scene)scene.add(root,glow);
      root.position.set(.31,.18+.034*w,0);
      root.rotation.set(0,0,.023*w);
      root.scale.setScalar(1.48);
      glow.position.copy(root.position).z=-.38;
      glow.scale.setScalar(3.4);
    }else{
      // Transfer the very same lamp to the village at matching screen
      // scale and let the real water reflector pick up the moving fish.
      if(root.parent!==pond)pond.add(root,glow);
      const tall=camera.aspect<.8;
      const unit=3.6*Math.tan(camera.fov*Math.PI/360)*Math.min(camera.aspect/4,.32);
      root.position.set(.31*unit,(.18+.034*w)*unit,-1.8).applyQuaternion(camera.quaternion).add(camera.position);
      flightEnd.set((tall?-.57:0)+.72*Math.sin(t*.86),.99+.068*w,-13.22+.32*Math.cos(t));
      root.position.lerp(flightEnd,lift);
      root.position.y+=Math.sin(Math.PI*lift)*.42;
      root.rotation.set(0,Math.cos(t*.9)*.16*lift,w*(.023+.092*lift));
      root.scale.setScalar(T.MathUtils.lerp(1.48*unit,1.47,Math.sqrt(lift)));
      glow.position.copy(root.position).z-=.47;
      glow.scale.setScalar(2.77*root.scale.x);
      camera.rotateX(-.112*lift);
    }
    const down=state.done?ease((age-.45)*1.56):0;
    left.visible=down<1;
    left.position.set(-.32,-.272+.041*w-down*6.3,-.145);
    brush.visible=state.step===3||state.done&&down<1;
    const mark=state.done?pulse(age/.57):0;
    brush.position.set(1.4-.2*mark,-.33+.358*mark+w*.034-down*6.3,.58);
    set.forEach((o,j)=>{o.visible=j<state.step;});
    gems.forEach(({gem,x,y,glow:halo},i)=>{
      const k=s.order[i];
      gem.visible=k>=state.step;
      halo.visible=state.hint&&k===state.step;
      gem.position.set(x,y,0);
      gem.rotation.z=state.wrong&&state.hit===i?pulse(age*2.2)*-.46:0;
    });
  };
}
function constellation(scene,g,{lamp}){
  const nodes=spots.stars.map(([x,y],i)=>{
    const star=add(scene,sculpt(({orb,block})=>{
      orb(0xffffe5,0,0,0,.043,.043,.043);
      for(const angle of [0,Math.PI/2])block(0xffefad,0,0,0,.019,.17,.017,angle);
    },true),x,y);
    const line=new T.BufferGeometry().setFromPoints([new T.Vector3(x,y,0),new T.Vector3(...spots.stars[(i+1)%spots.stars.length],0)]);
    const link=add(scene,new T.Line(line,new T.LineBasicMaterial({color:0xffe999})));
    return {star,light:g(.77,x,y),link};
  });
  const {root,tail,pupil}=carp(lamp);
  pupil.visible=false;
  add(scene,root);
  return ({state,t,age})=>{
    nodes.forEach(({star,light,link},i)=>{
      const next=i===state.step;
      light.material.opacity=next?.99:i<state.step?.76:.29;
      star.scale.setScalar(next?1.7+.24*Math.cos(t*4):i<state.step?1.15:.75);
      link.visible=i<state.step-1||state.done;
    });
    root.visible=state.done;
    root.position.set(.3+Math.sin(t)*.35,Math.cos(t)*.17,.18);
    root.scale.setScalar(ease(age)*1.36);
    if(tail)tail.rotation.y=Math.sin(t*4)*.37;
  };
}
function drums(scene,g){
  const instruments=spots.drum.map(([x,y],i)=>{
    const {base,stick,lamp,fringe}=lanternDrum();
    add(scene,base,x,y-.06);add(scene,lamp,x,.63);add(scene,fringe,x,.467,.03);add(scene,stick);
    base.rotation.x=.58;
    stick.scale.x=i?1:-1;
    return {x,y,base,stick,lamp,fringe,halo:g(1.12,x,.61)};
  });
  return ({state,t,age,still})=>{
    instruments.forEach(({x,y,base,stick,lamp,fringe,halo},i)=>{
      const playing=state.echo===i||state.done;
      const side=i?1:-1;
      const sway=still?0:Math.sin(t*(playing?8:2))*(playing?.47:.046);
      const strike=state.hit===i&&!still?pulse(age*3.45):0;
      halo.visible=playing;
      lamp.rotation.z=sway*.3;
      fringe.rotation.z=sway;
      base.position.y=y-.06-.04*strike;
      stick.position.set(x+side*(.13-.21*strike),y+.34-.31*strike,.66-.47*strike);
      stick.rotation.z=side*(.42+.4*strike);
      stick.rotation.x=-.33;
    });
  };
}
const build={drum:drums,letter:boats,bells,sluice:buckets,moon:fishLight,stars:constellation};
export function encounterView(s,lamp,now,world){
  if(court[s.id])return placeGoods(world,s);
  if(s.id==="upstream")return driftingPlums(world,s.leg);
  const scene=new T.Scene(),lens=new T.PerspectiveCamera(40,1,.1,25);
  lens.position.z=6;
  scene.add(new T.HemisphereLight(0xfffbf1,0xffdabc,1.7));
  add(scene,new T.DirectionalLight(0xfff0da,2.23),3,6,3);
  add(scene,new T.DirectionalLight(0x87dcff,.93),-4,1,3);
  const map=glowMap();
  function flare(size,x,y){
    const g=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    add(scene,g,x,y,-.33);g.scale.setScalar(size);return g;
  }
  const pond=s.id==="moon"?add(world,new T.Group()):null;
  const tick=build[s.id](scene,flare,{state:s,lamp,pond});
  const sparks=Array.from({length:28},()=>flare(.16,0,0));
  let start=now,beat=s.pulse,ready=false;
  return {
    dispose(){if(pond)scene.add(pond);disposeGroup(scene);},
    update(time,still,state,camera){
      if(state.pulse!==beat){beat=state.pulse;start=time;}
      const age=still?3:time-start;
      tick({state,t:still?0:time,age,still,camera});
      // A fast tap on the shutter must not save the empty star field or
      // the brush half-way to the eye. Use animation time on slow devices.
      if(!ready&&state.done&&state.onReady&&age>=(pond?2.42:1)){
        ready=true;
        state.onReady();
      }
      sparks.forEach((o,i)=>{
        o.visible=state.done;
        if(!o.visible)return;
        const angle=i/28*tau,r=(.33+(i%7)*.21)*ease(age*1.75);
        o.position.set(r*Math.cos(angle),r*Math.sin(angle)+.14*Math.cos((still?0:time)+i),.57);
        const fade=pond?1-ease((age-.48)*.7):1;
        o.material.opacity=(.67+.26*Math.cos(i+(still?0:time)*3))*fade;
      });
    },
    draw(renderer,aspect){
      lens.aspect=aspect;
      lens.fov=Math.atan(1/(12*Math.min(aspect/4,.32)))*360/Math.PI;
      lens.updateProjectionMatrix();
      const clear=renderer.autoClear;
      try{
        renderer.autoClear=false;
        renderer.clearDepth();
        renderer.render(scene,lens);
      }finally{renderer.autoClear=clear;}
    },
  };
}
