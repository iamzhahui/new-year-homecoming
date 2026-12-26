import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DoubleSide, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bridge, buildings, distance, homes, rooms, sites, table, entrance, height, ice, inside, lights, local, nearby, pieces, signWalk, stops, water, yearDrum, rad } from "../../../app/stations/beijing/plan.mjs";
import { strikeAt } from "../../../app/stations/beijing/drum.mjs";
import { clearCamera,counterView,exchanges,followArm,gateZoom,streetFov,frameView,shotFov,threshold,workView } from "../../../app/stations/beijing/camera.mjs";
import { exitHeading,hosts,neighbours,neighbourAt,promenades,socialPose,workMark } from "../../../app/stations/beijing/neighbours.mjs";
import { yieldPoint } from "../../../app/stations/beijing/people.mjs";
import { clearWillowTips } from "../../../app/stations/beijing/scenery.mjs";
import { stoneAt } from "../../../app/stations/beijing/encounters.mjs";
import { clearLine, free, hit, move, route, sight } from "../../../app/stations/beijing/walk.mjs";

test("Every destination, sign and doorway is connected to Gulou in both directions", () => {
  const doors = buildings.flatMap(b => (b.through ? [1,-1] : [1]).map(s =>
    local(b.at, b.angle, 0, s * (b.depth/2 + 1))));
  for(const {id,at} of stops) assert.equal(nearby(at)?.id,id);
  for(const pos of [...stops.map(s=>s.at),...signWalk,...doors]) {
    for(const [from,to] of [[entrance,pos],[pos,entrance]]) {
      const path=route(from,to);
      assert.ok(path,from+" → "+to);
      let a=from;
      for(const p of path) {
        assert.ok(clearLine(a,p),a+" → "+p);
        a=p;
      }
      assert.deepEqual(a,to);
    }
  }
});

test("Bridge crests in the middle. Feet cannot enter the rink or tunnel through the rail", () => {
  assert.equal(height(bridge),1.4);
  assert.ok(height([-18,4])<.001);
  assert.ok(height([-18,20])<.001);
  assert.ok(clearLine([-18,2],[-18,24]));
  assert.ok(move(bridge,-12,0)[0]>-21.3);
  assert.equal(free(ice.at),false);
  assert.equal(route(entrance,ice.at),null);
  for (const piece of pieces) {
    if(piece.kind!=="Bridge")assert.ok(!inside(piece.at,water),piece.kind+" at "+piece.at);
  }
  for(const pt of [ice.start,...ice.gates])assert.ok(inside(pt,water));
  for(let i=0;i<100;i++){
    const a=i*Math.PI*.02;
    assert.ok(inside([ice.at[0]+ice.rx*Math.cos(a), ice.at[1]+ice.rz*Math.sin(a)],water));
  }
});

test("Shoreline trees and street furniture obstruct walking, including near the edges of the map",()=>{
  const solids=new Set(["Willow","Jujube","Row","Tower","Drum","Wall","Stall","Windmill","Bicycle","Bench","Post"]);
  for(const {kind,at} of pieces)if(solids.has(kind))assert.equal(free(at),false,kind+" at "+at);
});

test("All parts with vertex colours in the Beijing GLB", () => {
  const bytes=readFileSync(new URL("../../../public/places/beijing/hutong.glb",import.meta.url));
  assert.ok(bytes.byteLength<25*1024*1024);
  assert.equal(bytes.toString("ascii",0,4),"glTF");
  assert.equal(bytes.readUInt32LE(8),bytes.byteLength);
  const gltf=JSON.parse(bytes.toString("utf-8",20,20+bytes.readUInt32LE(12)));
  const names=new Set(gltf.nodes.map(n=>n.name));
  for(const k of new Set([...pieces.map(p=>p.kind),"Pinwheel","Lantern"]))assert.ok(names.has(k+"_Base"),k);
  assert.ok(names.has("Tower_Paper"));
  for(const mesh of gltf.meshes)assert.ok(mesh.primitives[0].attributes.COLOR_0!==undefined);
  assert.equal(lights.filter(l=>l.home).length,8);
});

test("Both skins of the street drum match the actual mesh, including on a narrow screen",async()=>{
  const bytes=readFileSync(new URL("../../../public/places/beijing/hutong.glb",import.meta.url));
  const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const {scene}=await new GLTFLoader().parseAsync(data,"");
  const drum=scene.getObjectByName("Drum_Base"),ray=new Raycaster();
  const {at,angle,y,face}=yearDrum;
  drum.position.set(at[0],0,at[1]);drum.rotation.y=angle*rad;drum.updateMatrixWorld();
  for(const side of [-1,1]){
    const standing=local(at,angle,0,side*2.12);
    assert.equal(nearby(standing)?.id,"drum");
    assert.ok(route(entrance,standing));
    for(const ratio of [375/667,390/844,1280/720,844/390]){
      const cam=new PerspectiveCamera(ratio<.85?68:61,ratio,.055,286);
      if(side===1){
        cam.position.set(entrance[0],1.29+.252*5.38,entrance[1]+5.38);
        cam.rotation.set(.024,0,0,"YXZ");
      } else {
        const [x,z]=local(at,angle,0,-4);
        cam.position.set(x,y,z);cam.lookAt(at[0],y,at[1]);
      }
      cam.updateMatrixWorld();
      for(const u of [0,.57,-.57,.88]){
        const [x,z]=local(at,angle,u,face*side);
        const target=new Vector3(x,y,z),screen=target.clone().project(cam);
        if(Math.abs(u)<.8)assert.ok(Math.abs(screen.x)<1 && Math.abs(screen.y)<1);
        ray.setFromCamera(screen,cam);
        assert.equal(strikeAt(ray.ray),u===.88?null:u?1:0);
        if(Math.abs(u)<.8)assert.ok(ray.intersectObject(drum)[0].point.distanceTo(target)<.001);
        ray.ray.direction.negate();
        assert.equal(strikeAt(ray.ray),null);
      }
    }
  }
});

test("Every welcome, yard, counter and lakeside work mark has room to visit and leave",()=>{
  assert.equal(neighbours.length,28);
  for(const site of Object.values(sites)){
    const p=workMark(site.id),n=hosts[site.id];
    assert.equal(nearby(site.at)?.id,site.id);
    assert.ok(free(site.at)&&free(p)&&sight(n.at,p),site.id);
    assert.ok(route(entrance,p)&&route(site.at,p),site.id);
    assert.equal(free(n.at),false);
    assert.ok(site.line.includes("|"));
  }
  for(const [i,h] of homes.entries()){
    const pos=sites[h.id].at,greeter=neighbourAt(neighbours,pos,sight);
    assert.equal(greeter.role,"gate");assert.equal(greeter.id,h.id);
    assert.ok(clearLine(pos,rooms[h.id].at));
    const name=["jian","pitch","snow"][i],p=workMark(name),a=exitHeading(name,p);
    const indoors=move(p,8*Math.sin(a),-8*Math.cos(a));
    assert.equal(nearby(indoors).id,h.id);
    assert.ok(distance(indoors,rooms[h.id].at)<.65);
    assert.ok(threshold(h.at)>.05);
    for(let x=53.2;x<63;x+=.19){
      const arm=followArm([x,h.at[1]],Math.PI/2,5.38);
      assert.ok(arm.limit>4.32,h.id+" doorway");
      if(x>55&&x<60)assert.ok(arm.cap<2.2,h.id+" lintel");
    }
  }
  for(const [,a,b] of promenades){
    assert.ok(clearLine(a,b));
    const passer={at:a,heading:0};
    const next=yieldPoint(passer,a,[passer],b);
    assert.ok(free(next)&&distance(next,a)>.807);
  }
});

test("Gate framing clears the door leaves both ways and keeps the child in view on narrow phones",()=>{
  for(const [index,h] of homes.entries()){
    const child=hosts[["jian","pitch","snow"][index]];
    for(const aspect of [1280/720,844/390,390/844,320/568,463/655]){
      for(const dir of [-1,1]){
        const yaw=dir*Math.PI/2;
        let prev;
        for(let depth=-1.84;depth<5.7;depth+=.06){
          const p=[h.at[0]+dir*depth,h.at[1]];
          const goal=gateZoom(p,yaw,5.38,aspect);
          const {limit,cap,rise}=followArm(p,yaw,goal);
          const high=Math.min(cap,1.29+rise*limit);
          assert.ok(limit>=3&&limit<=5.38,h.id);
          if(prev){
            assert.ok(Math.abs(prev.limit-limit)<.08,"unexpected zoom jump");
            assert.ok(Math.abs(prev.high-high)<.065,"unexpected height jump");
          }
          prev={limit,high};
          // Gate leaves open into the yard. Outside, only the wall cap projects.
          if(depth>=4.3&&aspect>1)assert.ok(depth-limit>(dir>0?1:.5),"eye still between the gate leaves");
          if(dir>0&&depth>=3.5){
            const halfWidth=(child.at[0]-p[0]+limit)*Math.tan(streetFov(aspect,p)*rad/2)*aspect;
            assert.ok(Math.abs(child.at[1]-p[1])+.22<halfWidth,h.id+" child clipped");
          }
        }
      }
      for(const zoom of [2.7,5.38,7.6]){
        assert.equal(gateZoom(h.at,0,zoom,aspect),zoom);
        assert.equal(gateZoom(sites[h.id].at,Math.PI/2,zoom,aspect),zoom);
      }
    }
  }
});

test("Neighbours turn, wave once on approach and reply after the visitor starts",()=>{
  const who={...hosts.drum,look:0};
  const p=workMark("drum");
  assert.equal(socialPose(who,p,1,.1,true,false).action,"wave");
  assert.equal(socialPose(who,p,3,.1,true,false).action,"");
  socialPose(who,[12,3],4,.1,false,false);
  assert.equal(socialPose(who,p,5,.1,true,false).action,"wave");
  assert.equal(socialPose(who,p,5,.1,true,true).action,"");
  for(const kind of ["wave","bow"]){
    const early=exchanges(kind,.22,false),mid=exchanges(kind,1.18,false);
    assert.equal(early.reply.phase,0);assert.ok(early.player.phase>0);
    assert.ok(mid.reply.phase>0 && mid.reply.phase<mid.player.phase);
    assert.equal(mid.reply.action,kind);assert.equal(exchanges(kind,2.36,false).done,true);
    assert.equal(exchanges(kind,1,true).done,true);
  }
});

test("The ice stall, snow-capped wall, gong rack, and courtyard shots clear the actual GLB",async()=>{
  const bytes=readFileSync(new URL("../../../public/places/beijing/hutong.glb",import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");
  clearWillowTips(scene.getObjectByName("Willow_Base").geometry);
  const models=[];
  for(const p of pieces)for(const suffix of ["_Base","_Paper"]){
    const mesh=scene.getObjectByName(p.kind+suffix)?.clone();
    if(!mesh)continue;
    mesh.material.side=DoubleSide;mesh.position.set(p.at[0],p.y,p.at[1]);
    mesh.scale.set(p.sx,p.sy,p.sz);mesh.rotation.y=p.angle*rad;mesh.updateMatrixWorld();
    models.push(mesh);
  }
  const ray=new Raycaster();
  function visible(eye,y,to,h,tag){
    const origin=new Vector3(eye[0],y,eye[1]),goal=new Vector3(to[0],h,to[1]);
    ray.near=.03;ray.far=origin.distanceTo(goal)-.1;
    ray.set(origin,goal.sub(origin).normalize());
    const obstruction=ray.intersectObjects(models,false)[0];
    assert.ok(!obstruction,tag+" hidden by "+obstruction?.object.name);
  }
  assert.ok(followArm([14.7,15.35],177*rad,5.38).limit<4.5);
  for(const pos of [[14.7,15.35],[15.4,17.57],[16.6,16.6],[69.3,-34.3],rooms.stage.at]){
    const indoor=pos===rooms.stage.at;
    for(let a=0;a<360;a+=3){
      const yaw=a*rad,{limit,cap,rise}=followArm(pos,yaw,indoor?3.12:5.38,indoor);
      if(limit>=1.76)visible(local(pos,-a,0,limit),Math.min(cap,1.29+rise*limit),pos,1.4,pos+" angle "+a);
    }
  }
  for(const aspect of [390/844,844/390,320/854,1280/720]){
    for(const id of Object.keys(sites))for(const i of (["stone","lane"].includes(id)?[0,1,2]:[0])){
      const v=workView(id,aspect,i);
      if(id==="bridge"){assert.equal(v,null);continue;}
      const camera=new PerspectiveCamera(shotFov(aspect,id),aspect,.055,286);
      frameView(camera,v);camera.updateMatrixWorld();
      const mark=id==="stone"?stoneAt(i):id==="lane"?signWalk[i]:workMark(id);
      assert.ok(free(mark)&&!hit(v.eye,.195,v.y,true),id);
      const targets=[[mark,1.42]];
      if(!["stone","lane"].includes(id))targets.push([hosts[id].at,hosts[id].scale*1.43]);
      for(const [at,h] of targets){
        visible(v.eye,v.y,at,h,id);
        assert.ok(clearCamera(at,v.eye,h,v.y),id);
        const screen=new Vector3(at[0],h,at[1]).project(camera);
        assert.ok(Math.abs(screen.x)<.84&&Math.abs(screen.y)<.78,id+" "+aspect+" "+screen.toArray());
      }
      if(id==="dinner"){
        const faces=table.map(({at})=>{
          visible(v.eye,v.y,at,1.55,id);
          return new Vector3(at[0],1.55,at[1]).project(camera).x;
        });
        const hero=new Vector3(mark[0],1.45,mark[1]).project(camera).x;
        const xs=[hero,...faces];
        for(const [i,x] of xs.entries()){
          assert.ok(Math.abs(x)<.84);
          if(i)assert.ok((x-xs[i-1])*Math.tan(camera.fov*rad/2)*aspect>.099,"family faces overlap");
        }
      }
      const room=rooms[id];
      if(!room||room.through)continue;
      for(const pos of [workMark(id),local(room.at,room.angle,0,.76),local(room.at,room.angle,0,0)]){
        const yaw=-room.angle*rad,desk=counterView(room,pos,yaw,3.12,2.36,aspect,1);
        assert.ok(desk,id);
        const cam=new PerspectiveCamera(shotFov(aspect,"desk"),aspect,.055,286);
        cam.position.set(desk.eye[0],2.36,desk.eye[1]);cam.rotation.set(-desk.pitch,-yaw-desk.angle,0,"YXZ");
        cam.updateMatrixWorld();
        const head=(p,y)=>new Vector3(p[0],y,p[1]).project(cam).x;
        const a=head(pos,1.45),b=head(hosts[id].at,1.55);
        assert.ok(Math.max(Math.abs(a),Math.abs(b))<.78,id+" leaves the frame");
        assert.ok(Math.abs(a-b)*Math.tan(cam.fov*rad/2)*aspect>.214,id+" hidden behind the tiger hat");
        visible(desk.eye,2.36,hosts[id].at,1.55,id);
      }
    }
  }
});
