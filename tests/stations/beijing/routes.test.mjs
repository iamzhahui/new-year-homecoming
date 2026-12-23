import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PerspectiveCamera, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bridge, buildings, entrance, height, ice, inside, lights, local, nearby, pieces, signWalk, stops, water, yearDrum, rad } from "../../../app/stations/beijing/plan.mjs";
import { strikeAt } from "../../../app/stations/beijing/drum.mjs";
import { clearLine, free, move, route } from "../../../app/stations/beijing/walk.mjs";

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
