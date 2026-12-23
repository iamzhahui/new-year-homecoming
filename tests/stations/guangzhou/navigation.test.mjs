import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createNavigator, headingStep, lengthOf, distance, turn, mapAnchor, TRAIL } from "../../../app/stations/guangzhou/navigation.mjs";

const dir = new URL("../../../public/places/guangzhou/", import.meta.url);
const zone = JSON.parse(readFileSync(new URL("walk.json", dir))).zones[0];
const nav = createNavigator(zone);
const points = [{id:"start",pos:zone.spawn.slice(0,2)}, ...zone.spots, ...TRAIL];

test("market model and editable source include the crossing, gate, streets and home", () => {
  const model = new URL(zone.model, dir);
  assert.ok(statSync(model).size < 25 * 1024 ** 2);
  const bytes = gunzipSync(readFileSync(model));
  assert.equal(bytes.toString("ascii",0,4),"glTF");
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const gltf = JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
  for (const name of ["Streets","Xihu_gate","Junction","Jiaoyu_south","Citrus_house","Flower_lane","Studio_corner","Shop_迎春画社","Shop_春联铺","Shop_花间茶楼","Shop_花艺小馆"]) {
    assert.ok(gltf.nodes.some(node => node.name === name && node.children?.length), name);
  }
  assert.ok(statSync(new URL("../../../art/south/guangzhou/main.blend", import.meta.url)).size);
});

test("walk all 240 directed pairs including doorways and flower slips with no clipping", () => {
  assert.equal(points.length,16);
  for (const p of points) for (const q of points) {
    if (p === q) continue;
    const r = nav.route(p.pos,q.pos);
    assert.ok(r,p.id+" → "+q.id);
    assert.deepEqual(r[0],p.pos);
    assert.deepEqual(r.at(-1),q.pos);
    for (let i=1;i<r.length;i++) {
      const a=r[i-1], b=r[i], n=Math.ceil(distance(a,b)*8);
      assert.ok(nav.clear(a,b));
      for(let j=0;j<n;j++) {
        const x=a[0]+(b[0]-a[0])*j/n, y=a[1]+(b[1]-a[1])*j/n;
        assert.equal(zone.blocks.some(([l,d,h,u]) => x>l-.25 && x<h+.25 && y>d-.25 && y<u+.25),false);
      }
    }
  }
  for (const spot of zone.spots) assert.equal(nav.nearest(spot.pos).id,spot.id);
});

test("guidance skirts the flowerbed, rejects non-street points and cannot tunnel", () => {
  assert.equal(nav.free([-18,0]),false);
  assert.equal(nav.route([20,0],[-18,0]),null);
  assert.equal(nav.route([20,0],[100,200]),null);
  assert.equal(nav.clear([0,0],[-43,0]),false);
  assert.ok(lengthOf(nav.route([0,0],[-43,0]))>43);
  assert.deepEqual(nav.slide([-14,0],[-8,0]),[-14,0]);
  assert.equal(nav.clear([16,3.56],[18,3.56]),false);
  assert.ok(nav.clear([16,0],[18,0]));
});

test("free exploration pins stay on connected, walkable ground when snapped",()=>{
  assert.deepEqual(nav.landing([15,0]),[15,0]);
  assert.equal(nav.landing([-18,0]),null);
  assert.equal(nav.landing([-58,0]),null);
  assert.equal(nav.landing([0,NaN]),null);
  for(const p of [[16.94,3.56],[17,7],[-18,-6],[0,0],[-43,0],[-18,16.75]]){
    const land=nav.landing(p);
    assert.ok(land&&nav.free(land));
    assert.ok(distance(p,land)<=1.751);
    const path=nav.route(zone.spawn.slice(0,2),land);
    assert.ok(path?.every((p,i)=>!i||nav.clear(path[i-1],p)));
  }
});

test("W walks west at spawn, right is north and a diagonal never accelerates", () => {
  const yaw = -Math.PI/2;
  assert.equal(headingStep(yaw,1,0,4)[0],-4);
  assert.equal(headingStep(yaw,0,1,4)[1],4);
  assert.ok(Math.abs(Math.hypot(...headingStep(yaw,1,1,4))-4)<1e-9);
  assert.ok(Math.abs(turn(Math.PI-.1,-Math.PI+.2)-.3)<1e-8);
});

test("the market map can distinguish opposing stalls and walking direction", () => {
  for(const spot of zone.spots) {
    const pin=mapAnchor(spot);
    assert.ok(distance(spot.pos,pin)>=4.1,spot.id+" visible with the player at the counter");
    for(const other of zone.spots) if(other!==spot) {
      assert.ok(distance(pin,mapAnchor(other))>5,spot.id+" and "+other.id+" are distinct");
    }
    assert.equal(nav.nearest(spot.pos,spot.yaw*Math.PI/180)?.id,spot.id);
  }
  assert.equal(nav.nearest([6.61,0],0)?.id,"kumquat");
  assert.equal(nav.nearest([6.61,0],Math.PI)?.id,"scroll");
});


test("studio portrait lenses and both people fit inside the open doorway", async () => {
  const {photoCamera}=await import("../../../app/stations/guangzhou/album.mjs");
  for(const vertical of [true,false]) for(const side of [0,1,2]) {
    const {eye,pair}=photoCamera("portrait",side,vertical);
    for(const dx of [-.76,0,.76]) {
      const lens=[eye[0],-eye[2]],actor=[pair[0]+dx,pair[1]];
      assert.ok(nav.clear(lens,actor),"studio wall or counter crosses the frame");
      assert.ok(nav.clear(actor,[actor[0],-10]),"person stands behind the door");
    }
  }
});
