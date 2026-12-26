import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { createNavigator, distance, locals, TRAIL } from "../../../app/stations/guangzhou/navigation.mjs";
import { hangSlip } from "../../../app/stations/guangzhou/lanterns.mjs";
import { lanes, passBy, populate } from "../../../app/stations/guangzhou/people.mjs";
import { aimPitch, eyeHeight, fieldOfView, goalFor, pointSet, project, slipPos } from "../../../app/stations/guangzhou/sights.mjs";
import { newLamp, stages } from "../../../app/stations/guangzhou/lamp.mjs";

const dir=new URL("../../../public/places/guangzhou/",import.meta.url);
const zone=JSON.parse(readFileSync(new URL("walk.json",dir))).zones[0];
const nav=createNavigator(zone);
const street=createNavigator(zone,{staff:false});

// The Blender export stores positions in world space. Test the shipped mesh
// against the walkers, not just the collision boxes against themselves.
function loadModel(){
  const b=gunzipSync(readFileSync(new URL(zone.model,dir)));
  const len=b.readUInt32LE(12),gltf=JSON.parse(b.toString("utf8",20,20+len));
  assert.ok(gltf.nodes.every(n=>!n.matrix&&!n.translation&&!n.rotation&&!n.scale));
  function data(id) {
    const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView];
    assert.ok(!v.byteStride&&!a.sparse);
    const ArrayType={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
    return new ArrayType(b.buffer,b.byteOffset+28+len+(a.byteOffset??0)+(v.byteOffset??0),a.count*(a.type==="VEC3"?3:1));
  }
  return {gltf,data};
}

const {gltf,data}=loadModel();
test("all three lantern glyphs fit below the live clue and above the paper slips",()=>{
  const glyphs=gltf.meshes.find(m=>m.name==="Junction_Grain");
  for(const {id,pos,yaw} of TRAIL){
    const dx=Math.sign(pos[0]+18),dy=Math.sign(pos[1]);
    const vs=[];
    // These are the three flat faces labelled 花, 迎 and 羊 in market.py.
    for(const p of glyphs.primitives){
      const v=data(p.attributes.POSITION);
      for(let i=0;i<v.length;i+=3){
        const x=v[i]+18,y=-v[i+2];
        if(Math.abs(dx*x+dy*y-1.41)<1e-4&&Math.abs(dy*x-dx*y)<.47)vs.push([v[i],y,v[i+1]]);
      }
    }
    assert.ok(vs.length>40,id);
    const view={pos,yaw:yaw*Math.PI/180,pitch:aimPitch(id)};
    for(const [w,h] of [[320,568],[360,640],[375,667],[390,844],[412,915],[768,1024],[568,320],[844,390],[1280,720]]){
      const projected=vs.map(v=>project(v,view,w,h)),ys=projected.map(v=>v[1]);
      const [x,y]=project(slipPos(id),view,w,h),label=id+" "+w+"x"+h;
      assert.ok(Math.max(...ys)-Math.min(...ys)>21,label+" legibility");
      assert.ok(Math.max(...ys)<y-39,label+" above marker");
      if(w<h){
        assert.ok(Math.min(...ys)>200,label+" below clue");
        assert.ok(y<h-(h>680?244:223),label+" above controls");
      }else{
        assert.ok(projected.every(p=>Math.abs(p[0]-x)<w*.14),label+" beside clue");
      }
    }
  }
});

test("no street vertices or eye-level face sections enter the free walking area",t=>{
  let n=0,cut=0;
  const eyes=[1.59,1.67,1.68];
  for(const mesh of gltf.meshes)for(const p of mesh.primitives){
    const v=data(p.attributes.POSITION),indices=data(p.indices);
    function check(x,y,z){
      if(street.free([x,y]))assert.fail([mesh.name,x,y,z].join(" "));
    }
    for(let i=0;i<v.length;i+=3)if(v[i+1]>=.24&&v[i+1]<=1.95){
      n++;check(v[i],-v[i+2],v[i+1]);
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
      const min=Math.min(v[a+1],v[b+1],v[c+1]),max=Math.max(v[a+1],v[b+1],v[c+1]);
      if(max<eyes[0]||min>eyes[2])continue;
      for(const z of eyes){
        if(z<min||z>=max)continue;
        let from;
        for(let k=0;k<3;k++){
          const f=indices[i+k]*3,g=indices[i+(k+1)%3]*3;
          if((v[f+1]<=z)===(v[g+1]<=z))continue;
          const u=(z-v[f+1])/(v[g+1]-v[f+1]);
          const x=v[f]+(v[g]-v[f])*u,y=-v[f+2]-(v[g+2]-v[f+2])*u;
          check(x,y,z);
          if(from){
            // A broad wall can span multiple rectangles, even if both
            // endpoints are blocked. Check the span at 8 cm intervals.
            const steps=Math.ceil(Math.hypot(x-from[0],y-from[1])/.08);
            for(let j=1;j<steps;j++)check(x+(from[0]-x)*j/steps,y+(from[1]-y)*j/steps,z);
            cut++;
          }else from=[x,y];
        }
      }
    }
  }
  t.diagnostic(n+" vertices in body range and "+cut+" triangle sections at the three eye heights");
  assert.ok(n>100000&&cut>10000);
});

test("all shopkeepers stand clear of scenery and all walking lanes yield before passing the eye",()=>{
  for(const [id,x,y] of locals){
    assert.equal(street.free([x,y]),true,id);
    assert.equal(nav.free([x,y]),false,id);
    assert.ok(street.clear([x,y],zone.spots.find(s=>s.id===id).pos),id);
  }
  for(const lane of lanes){
    const [a,b]=lane,axis=a[0]===b[0]?0:1;
    assert.ok(nav.clear(a,b));
    const steps=Math.ceil(distance(a,b)*5);
    for(let k=0;k<=steps;k++){
      const base=a.map((x,i)=>x+(b[i]-x)*k/steps);
      for(const offset of [-.94,-.42,-.1,0,.1,.42,.94])for(const along of [-2,-.75,0,.75,2]){
        const at=[...base];at[axis]+=offset;at[1-axis]+=along;
        if(!nav.free(at))continue;
        const {pos}=passBy(lane,base,at,nav);
        assert.ok(nav.clear(base,pos),"lane obstacle "+base);
        assert.ok(distance(at,pos)>=1,"walker passed through "+at);
      }
    }
  }
});

test("quest targets coincide with the real Three camera across portrait, landscape and desktop",()=>{
  const widths=[[320,568],[390,844],[412,915],[568,320],[844,390],[768,1024],[960,600],[1280,720]];
  for(const [w,h] of widths)for(const [stage] of stages){
    const q=newLamp(0,stage);
    for(let n=0;n<(stage==="hunt"?3:1);n++){
      q.cursor=n;
      const stop=goalFor(q,zone),pos=stop.pos,yaw=stop.yaw*Math.PI/180,pitch=aimPitch(stop.id);
      const cam=new PerspectiveCamera(fieldOfView(w/h,pos),w/h,.06,154);
      cam.position.set(pos[0],eyeHeight(pos),-pos[1]);
      cam.rotation.set(pitch,-yaw,0,"YXZ");
      cam.updateMatrixWorld();
      const dots=[];
      for(const p of pointSet(q)){
        const loc=project(p,{pos,yaw,pitch},w,h),label=stage+" "+w+"×"+h;
        const ndc=new Vector3(p[0],p[2],-p[1]).project(cam);
        assert.ok(loc&&Math.abs(loc[0]-(ndc.x+1)*w/2)<1e-5&&Math.abs(loc[1]-(1-ndc.y)*h/2)<1e-5,label);
        const [x,y]=loc;
        assert.ok(x>20&&x<w-20&&y>22&&y<h-50,label+" "+x+","+y);
        for(const other of dots)assert.ok(distance(loc,other)>=(stage==="couplet"?32:44),label+" touch spacing");
        if(stage==="light"||stage==="pairs"){
          if(w<=440&&h>w)assert.ok(y>195&&y<h-(h>680?162:140),label+" outside story and joystick");
          if(h<=405)assert.ok(y>75&&y<h-73,label+" outside tools and reset");
        }
        dots.push(loc);
      }
    }
  }
  assert.equal(project([1,-1,1.5],{pos:[0,0],yaw:0},390,844),null);
});

test("the real tassel and swinging flower slips are outside the player’s reach at eye level",()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(63,1,.06,154);
  const crowd=populate(scene,zone,true,nav);
  const sui=scene.getObjectByName("westgate");
  const slips=TRAIL.map(({id},i)=>hangSlip(scene,id,i));
  const v=new Vector3();
  function blocked(group){
    let count=0;
    group.updateWorldMatrix(true,true);
    group.traverseVisible(obj=>{
      if(!obj.isMesh)return;
      const a=obj.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld);
        if(v.y<1.43||v.y>1.83)continue;
        count++;
        assert.equal(nav.free([v.x,-v.z]),false,"unprotected "+v.toArray());
      }
    });
    assert.ok(count>100);
  }
  camera.position.set(zone.spawn[0],1.59,-zone.spawn[1]);
  crowd.paint({lamp:newLamp()});
  for(const now of [0,570,1440,2510]){
    crowd.tick(camera,null,now,false);
    blocked(sui);
    for(const {root,bloom} of slips){
      bloom.rotation.z=Math.sin(now*.002)*.055;
      blocked(root);
    }
  }
});
