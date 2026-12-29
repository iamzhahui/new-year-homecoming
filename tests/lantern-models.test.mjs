import { test } from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { readFileSync } from "node:fs";
import * as T from "three";
import { lanternRoutes, lightLantern } from "../app/station-ui/lantern-trail.mjs";
import { lanternAnchors, lanternModels } from "../app/station-ui/lantern-models.mjs";
import { stops, height } from "../app/lake-route.mjs";
import * as lakeVillage from "../app/stations/hongcun/village.mjs";
import * as hutong from "../app/stations/beijing/plan.mjs";
import * as valley from "../app/stations/hemu/valley.mjs";
import { STOPS, REGIONS, floorAt } from "../app/stations/sanya/atlas.mjs";
import { district } from "../app/stations/chaoyang/district.mjs";
import { byId } from "../app/stations/chengdu/experience.mjs";
import { standingHeight } from "../app/stations/chengdu/navigation.mjs";
import { eyeHeight } from "../app/stations/guangzhou/sights.mjs";
import { disposeTree } from "../app/stations/guangzhou/scenery.mjs";
import { release } from "../app/stations/chengdu/assets.mjs";

const plan = (city,file="walk") =>
  JSON.parse(readFileSync(new URL("../public/places/"+city+"/"+file+".json",import.meta.url)));
const regions = [...new Set(Object.values(REGIONS).map(p=>p.scene))];
const maps = {
  hangzhou:[{stops,height}], hongcun:[lakeVillage], beijing:[hutong], hemu:[valley],
  sanya:regions.map(name=>({STOPS,REGIONS,floorAt,name})),
  harbin:[{plan:plan("harbin","park")}],
  chaoyang:[{area:district(plan("chaoyang").zones[0])}],
  chengdu:plan("chengdu").zones.map(zone=>({zone,byId,standingHeight})),
  guangzhou:[{zone:plan("guangzhou").zones[0],eyeHeight}],
};

test("all 144 playable stops have one lantern across the nine city maps and their transfers",()=>{
  assert.deepEqual(Object.keys(maps).sort(),Object.keys(lanternRoutes).sort());
  let count=0;
  const all={};
  for (const [city,areas] of Object.entries(maps)) {
    const anchors=areas.flatMap(data=>lanternAnchors(city,data));
    assert.deepEqual(anchors.map(p=>p[0]).sort(),[...lanternRoutes[city]].sort(),city);
    for (const [id,...point] of anchors) {
      assert.equal(point.length,4);
      assert.ok(point.every(Number.isFinite),city+"/"+id);
    }
    count+=anchors.length;
    all[city]=Object.fromEntries(anchors.map(([id,x,y,z])=>[id,[x,y,z]]));
  }
  assert.equal(count,144);
  assert.deepEqual(all.hongcun.bridge,[-3,1.56,40]);
  assert.deepEqual(all.beijing.bridge,[-18,1.4,12]);
  assert.deepEqual(all.hemu.haden,[-2,18.18,-51]);
  assert.deepEqual(all.sanya.pier,[-196,1.06,0]);
  assert.deepEqual(all.chengdu.egret,[26.25,.72,-0]);
  assert.deepEqual(all.chaoyang.kueh,[-6.52,0,-16.8]);
  assert.deepEqual(all.harbin.fish,[28,0,-7.6]);
  assert.equal(all.guangzhou.flower[2],1.04);
  assert.equal(all.hangzhou[0][2],-95);
});

const camera = new T.PerspectiveCamera();
const matrix = new T.Matrix4();
function mockBrowser(t) {
  const old=globalThis.window;
  globalThis.window=new EventTarget();
  t.after(()=>{if(old)globalThis.window=old;else delete globalThis.window;});
}
const listeners = ()=>getEventListeners(window,"nyh-lantern-lit").length;
const triangles = mesh=>(mesh.geometry.index || mesh.geometry.attributes.position).count/3;

test("each city has a distinct silk profile, three batches at most and a cheaper low-detail mesh", t=>{
  mockBrowser(t);
  const profiles = new Set();
  for (const [city,areas] of Object.entries(maps)) for (const data of areas) {
    const scene=new T.Scene();
    const [first]=lanternAnchors(city,data);
    camera.position.set(first[1],first[2]+1.6,first[3]+6);
    let full;
    for (const low of [false,true]) {
      const draw=lanternModels(scene,city,data,low);
      draw(camera,0,.25);
      const [frame,paper,glow]=scene.children;
      assert.equal(scene.children.length,3);
      assert.ok(frame.count>0);
      assert.equal(paper.count,frame.count);
      assert.equal(glow.count,0);
      assert.equal(listeners(),1);
      const cost=scene.children.reduce((n,mesh)=>n+triangles(mesh),0);
      if(low) assert.ok(cost < full*.69,city+" low detail");
      else {
        full=cost;
        profiles.add(paper.geometry.attributes.position.array.join());
        assert.ok(cost<1900,city+" triangle budget");
      }
      for (const mesh of scene.children) {
        assert.ok(mesh.isInstancedMesh && !mesh.castShadow);
        const {position,color}=mesh.geometry.attributes;
        assert.equal(position.count,color.count);
        assert.ok(position.array.every(Number.isFinite));
        assert.ok(color.array.every(Number.isFinite));
      }
      frame.getMatrixAt(0,matrix);
      const centre=new T.Vector3().setFromMatrixPosition(matrix);
      assert.ok(Math.abs(centre.x-first[1])<.001 && Math.abs(centre.z-first[3])<.001);
      assert.ok(centre.y-first[2]>2.5 && centre.y-first[2]<3.2);
      draw(camera,0,1,false);
      assert.ok(scene.children.every(mesh=>!mesh.visible && !mesh.count));
      release(scene);
      assert.equal(listeners(),0);
    }
  }
  assert.equal(profiles.size,9);
});

test("a solved lantern changes silk and glow only at its stop, survives restore, and detaches on exit", t=>{
  mockBrowser(t);
  const scene=new T.Scene(), data=maps.chengdu[0];
  const [id,x,y,z]=lanternAnchors("chengdu",data)[0];
  const update=lanternModels(scene,"chengdu",data);
  camera.position.set(x,y+1.5,z+6);
  update(camera,0,0);
  const [,paper,glow]=scene.children;
  const colour=()=>{const c=new T.Color();paper.getColorAt(0,c);return c.getHex();};
  const before=colour();
  lightLantern("hangzhou",id);
  update(camera,1,1);
  assert.equal(glow.count,0);
  assert.equal(colour(),before);
  lightLantern("chengdu",id);
  update(camera,1,1);
  assert.notEqual(colour(),before);
  assert.equal(glow.count,1);
  glow.getMatrixAt(0,matrix);
  assert.equal(matrix.elements[12],x);
  assert.equal(matrix.elements[14],z);
  // Culling repacks instance indices. The colour follows the world point.
  camera.position.set(x,y+2.8,z);
  update(camera,1,1);
  assert.equal(glow.count,0);
  assert.equal(colour(),before);
  camera.position.set(500,500,500);
  update(camera,1,1);
  assert.equal(paper.count,0);
  release(scene,true);
  assert.equal(listeners(),0);
  camera.position.set(x,y+1.5,z+6);
  update(camera,2,.5);
  assert.equal(listeners(),1);
  assert.equal(glow.count,1);
  release(scene);
  assert.equal(listeners(),0);
  const next=lanternModels(scene,"guangzhou",maps.guangzhou[0]);
  next(camera,0,0);
  assert.equal(listeners(),1);
  disposeTree(scene);
  assert.equal(listeners(),0);
});
