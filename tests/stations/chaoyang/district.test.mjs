import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { PerspectiveCamera, Vector3 } from "three";
import { hosts } from "../../../app/stations/chaoyang/actors.mjs";
import { ORDER, MAIN, district, gongView, rack, nearby, distance, location, wrap } from "../../../app/stations/chaoyang/district.mjs";
import { navigatorFor } from "../../../app/stations/chaoyang/navigation.mjs";
import { frame } from "../../../app/stations/chaoyang/world.mjs";
import { daylight } from "../../../app/stations/chaoyang/day.mjs";

const publicFile = file => readFileSync(new URL("../../../public/places/chaoyang/" + file, import.meta.url));
const zone = JSON.parse(publicFile("walk.json")).zones[0];
const area = district(zone);
const nav = navigatorFor(area);

test("chaoyang · editable district exports all six legacy spots, two extras and a bounded GLB", () => {
  assert.deepEqual(zone.spots.map(s => s.id), ["0","1","2","3","4","5"]);
  assert.deepEqual(zone.extra.map(s => s.id), ["finale","terrace"]);
  assert.equal(MAIN.length, 6);
  assert.equal(ORDER.length, 9);
  assert.ok(nav.free(...area.stops.kueh.pos));
  assert.equal(nav.free(-9,16.8),false);
  const file = publicFile(zone.model);
  assert.ok(file.byteLength <= 25 * 1024 * 1024);
  const glb = gunzipSync(file);
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.readUInt32LE(8), glb.length);
  const data = JSON.parse(glb.toString("utf8",20,20 + glb.readUInt32LE(12)));
  for (const section of ["Wenguang","Zhonghua","Xinhua","Sports","House_tea","House_card","House_gong","House_drum"])
    assert.ok(data.nodes.some(node => node.name === section), section);
});

test("chaoyang · all 72 ordered walks are clear including diagonal shortcuts and doorway turns", () => {
  let routes = 0;
  for (const id of ORDER) {
    const here = area.stops[id];
    const from = here.pos;
    assert.equal(nearby(area.stops,from), id);
    assert.ok(nav.free(...from), id);
    for (const text of [here.name, here.line, here.action, here.prize, here.label]) {
      assert.equal(text.split("|").length, 2);
      assert.ok(text.split("|").every(s => s.trim().length));
    }
    for (const next of ORDER.filter(other => other !== id)) {
      const to = area.stops[next].pos;
      const path = nav.findStreet(from,to);
      assert.ok(path?.length, id + " -> " + next);
      assert.deepEqual(path.at(-1),to);
      for (let i = 0; i < path.length; i++) {
        const p = path[i-1] || from, q = path[i];
        assert.ok(nav.clear(p,q), id + " -> " + next + " blocked");
        assert.ok(nav.clear(q,p));
        const samples = Math.ceil(distance(p,q) / .33);
        for (let j = 1; j <= samples; j++)
          assert.ok(nav.free(...p.map((x,d) => x + (q[d]-x) * j/samples)));
      }
      routes++;
    }
  }
  assert.equal(routes,72);
});

test("chaoyang · cross-canal directions trace the parade bend, bridge, field and doorways both ways", () => {
  const at = id => area.stops[id].pos;
  for (const west of ["drum","square","tea","gong","kueh","terrace","turn"]) {
    for (const east of ["finale","card"]) {
      const there = [at(west), ...nav.findStreet(at(west), at(east))];
      const back = [at(east), ...nav.findStreet(at(east), at(west))];
      assert.deepEqual(there, back.reverse());
      assert.ok(there.some(([x,y]) => x === 25 && y === -45));
      assert.ok(there.some(([x,y]) => x === 36 && y === -45));
      if (west !== "turn") assert.ok(there.includes(area.parade[3]));
      if (east === "card") assert.deepEqual(there.at(-2), [57,-45]);
      else assert.deepEqual(there.at(-2), area.parade.at(-2));
    }
  }
  assert.ok(!nav.find(at("square"), at("finale")).includes(area.parade[3]));
});

test("chaoyang · passing a table or a threshold retains the correct shop and street name", () => {
  for (const [id,inside,street] of [
    ["tea",[-11.5,-4],[-10.5,-4]], ["gong",[-11.5,-30],[-10.5,-30]],
    ["drum",[-11.5,-17],[-10.5,-17]], ["card",[57,-34.5],[57,-35.5]],
  ]) {
    assert.ok(nav.free(...inside));
    assert.ok(nav.clear(inside,street));
    assert.equal(nearby(area.stops,inside),undefined);
    assert.equal(location(inside),area.stops[id].name);
    assert.notEqual(location(street),area.stops[id].name);
  }
});

test("chaoyang · bridge is walkable, canal, tower and gallery walls stop a direct crossing", () => {
  assert.ok(nav.clear([23.5,-45],[38,-45]));
  assert.equal(nav.free(30,-20), false);
  assert.equal(nav.clear([22,-20],[37,-20]), false);
  assert.equal(nav.free(14,16), false);
  assert.equal(nav.find([3,-21.5],[14,16]), null);
  assert.equal(nav.free(130,0), false);
  const before = [14,8];
  assert.deepEqual(nav.slide(before, 0, 10), before);
  assert.ok(nav.clear([-14,-17],[-9,-17]));
  assert.ok(nav.clear([57,-32],[57,-38]));
  const doorway = navigatorFor({ bounds: [-4,-4,4,4], blocks: [[1,-2,2,2]] });
  assert.deepEqual(doorway.slide([0,0],3,1),[0,1]);
});

test("chaoyang · both parade cameras have a clear sight line through every bend and the photo spots", () => {
  for (const [id,duration] of Object.entries({ square:5.6, turn:12, follow:54, finale:0, terrace:0 })) {
    for (const angle of [0,1]) {
      let previous;
      for (let i = 0; i <= (duration ? 200 : 0); i++) {
        const view = i / 200;
        const { camera:c, lead, photo } = frame(area, { id, angle, view, elapsed: duration*view }, 9/16);
        const p = [c.x,c.y], note = [id,angle,view].join(" ");
        assert.ok(nav.free(...p),note);
        if (lead !== null) {
          assert.ok(lead >= 0 && lead <= area.route.total);
          assert.ok(nav.clear(p,area.route.at(lead-4.75)),note);
        }
        if (photo) assert.ok(nav.clear(p,photo.slice(0,2)),note);
        if (previous) assert.ok(Math.abs(wrap(c.yaw - previous.yaw)) < .21,note);
        previous = c;
      }
    }
  }
});

test("chaoyang · live clock in UTC+8, seasonal daylight, four labelled views and continuous weights", () => {
  const winter = Date.parse("2027-01-02T04:34:00Z");
  const summer = Date.parse("2027-06-21T04:34:00Z");
  const a = daylight(winter), b = daylight(summer);
  assert.equal(a.clock,"12:34");
  assert.equal(a.phase,2);
  assert.ok(a.rise > b.rise && a.set < b.set);
  assert.equal(daylight(Date.parse("2026-12-31T16:00:00Z")).clock,"00:00");
  for (const i of [1,2,3,4]) {
    const replay = daylight(summer,i);
    assert.equal(replay.phase,i);
    assert.ok(replay.weights.every(w => w >= 0 && w <= 1));
    assert.ok(Math.abs(replay.weights.reduce((a,b)=>a+b,0)-1)<1e-8);
  }
});

test("chaoyang · quest cameras stay on the game map and face the performers",()=>{
  for (const aspect of [320/740, .84, 1, 1.14, 1.15, 4/3, 3/2, 16/9, 2.17]) {
    for (const id of ["call","square"]) {
      for (let i=0;i<=50;i++) {
        const {camera,lead,pose}=frame(area,{id,angle:1,elapsed:i/8},aspect);
        const [x,y]=area.route.at(lead);
        assert.ok(nav.free(camera.x,camera.y));
        assert.ok(nav.clear([camera.x,camera.y],[x,y]));
        assert.ok(Math.abs(wrap(camera.yaw-area.route.heading(lead)))>Math.PI-.02);
        assert.ok(Math.hypot(camera.x-x,camera.y-y)<3.25);
        // Account for lateral dancing, the headband and the depth of the
        // painted face. At least one complete face must be visible.
        const halfFrame=(Math.abs(camera.y-y)-.27)*Math.tan(camera.fov*Math.PI/360)*aspect;
        const spread=1.13+.19*Math.sin(pose);
        const visible=[-spread,spread].filter(u=>Math.abs(u-camera.x)+.242<=halfFrame);
        assert.equal(visible.length, aspect<1.15 ? 1 : 2, [id,aspect,i].join(" "));
      }
    }
    for (const id of ["give","homecoming","encore"]) {
      for (let n=0;n<=20;n++) {
        const pick=n/10;
        const {camera}=frame(area,{id,pick,elapsed:n/3},aspect);
        const p=[camera.x,camera.y];
        assert.ok(nav.free(...p));
        assert.ok(nav.clear(p,[93+(1-pick)*1.74,-59.7]));
        assert.ok(Math.abs(wrap(camera.yaw))>Math.PI-.02);
      }
    }
    let previous;
    for(let i=0;i<=950;i++) {
      const road=-3+i/10;
      const {camera}=frame(area,{id:"lights",road},aspect);
      assert.ok(nav.free(camera.x,camera.y),"road "+road);
      if (previous) assert.ok(Math.abs(wrap(camera.yaw-previous.yaw))<.12);
      previous=camera;
    }
  }
});

test("chaoyang · the brass bosses stay inside their tap zones and the hosts stay above or beside the work surface",()=>{
  for (const [w,h] of [[320,568],[375,812],[390,844],[768,1024],[844,390],[667,375],[1280,720],[1600,700]]) {
    const aspect=w/h;
    function projection(shot) {
      const {camera:c}=frame(area,shot,aspect);
      assert.ok(nav.free(c.x,c.y),JSON.stringify(shot));
      const cam=new PerspectiveCamera(c.fov,aspect,.065,320);
      cam.position.set(c.x,c.h,-c.y);
      cam.rotation.set(c.pitch,-c.yaw,0,"YXZ");
      if (c.anchor) cam.setViewOffset(w,h,w*(.5-c.anchor[0]),h*(.5-c.anchor[1]),w,h);
      cam.updateMatrixWorld();
      return (x,y,z)=>new Vector3(x,z,-y).project(cam);
    }
    const project=projection({id:"echo"});
    const {targets}=gongView(aspect);
    let right=0;
    rack.forEach(({x,y,h:z,radius},i)=>{
      const point=project(x,y,z), hit=targets[i];
      assert.ok(Math.abs((1+point.x)/2-hit.left)<1e-6);
      assert.ok(Math.abs((1-point.y)/2-hit.top)<1e-6);
      assert.ok(Math.abs((project(x,y,z+radius).y-point.y)-hit.diameter)<1e-6);
      const r=Math.max(61,hit.diameter*h)/2;
      assert.ok(hit.left*w-r>right && hit.left*w+r<w);
      right=hit.left*w+r;
    });
    for(const shop of ["tea","drum","kueh"]) {
      const [x,y]=hosts[shop], p=projection({id:"counter",shop});
      for (const dx of [-.23,.23]) for (const z of [1.39,2.05]) {
        const q=p(x,y+dx,z);
        assert.ok(Math.abs(q.x)<1 && Math.abs(q.y)<1);
        assert.ok(aspect>=1.1 ? q.x<-.13 : q.y>.48);
      }
    }
  }
});

test("live Chaoyang phase and solar boundaries match the common Beijing clock",async()=>{
  const {beijingClock}=await import("../../../app/station-ui/beijing-clock.mjs");
  for(const stamp of ["2027-02-06T00:00Z","2027-02-06T04:00Z","2027-02-06T09:30Z","2027-06-21T11:45Z"]){
    const epoch=Date.parse(stamp), common=beijingClock(epoch), station=daylight(epoch);
    assert.equal(station.rise,common.sunrise);assert.equal(station.set,common.sunset);
    assert.equal(station.clock,common.time);assert.equal(station.phase,({dawn:1,day:2,dusk:3,night:4})[common.phase]);
  }
});
