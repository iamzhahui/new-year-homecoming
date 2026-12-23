import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ORDER, MAIN, district, nearby, distance, location, wrap } from "../../../app/stations/chaoyang/district.mjs";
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
  assert.equal(ORDER.length, 8);
  const file = publicFile(zone.model);
  assert.ok(file.byteLength <= 25 * 1024 * 1024);
  const glb = gunzipSync(file);
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.readUInt32LE(8), glb.length);
  const data = JSON.parse(glb.toString("utf8",20,20 + glb.readUInt32LE(12)));
  for (const section of ["Wenguang","Zhonghua","Xinhua","Sports","House_tea","House_card","House_gong","House_drum"])
    assert.ok(data.nodes.some(node => node.name === section), section);
});

test("chaoyang · all 56 ordered walks are clear including diagonal shortcuts and doorway turns", () => {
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
  assert.equal(routes,56);
});

test("chaoyang · cross-canal directions trace the parade bend, bridge, field and doorways both ways", () => {
  const at = id => area.stops[id].pos;
  for (const west of ["drum","square","tea","gong","terrace","turn"]) {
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
        const { camera:c, lead, photo } = frame(area, { id, angle, view, elapsed: duration*view }, true);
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
