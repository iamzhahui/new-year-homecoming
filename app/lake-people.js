import { rig, courtesy, groundFeet } from "./lake-pose.mjs";
import {
  visitorType,
  travelHeading,
  dist,
  lap,
  height,
  gardenPaths,
  shops,
} from "./lake-route.mjs";
import { westRise } from "./lake-west.mjs";
import { promenade } from "./lake-journey.mjs";

// Forward in this Blender library is +Z in glTF. Position and heading use the
// same path sample, including the return leg and the curves at the junctions.
export function walkers(add, rand, api, contact) {
  const people = [];
  const islandWay = gardenPaths[0];
  function alongBridge(v) {
    const u =
      ((v % ((islandWay.length - 1) * 2)) + (islandWay.length - 1) * 2) %
      ((islandWay.length - 1) * 2);
    const f = u <= islandWay.length - 1 ? u : (islandWay.length - 1) * 2 - u;
    const i = Math.min(islandWay.length - 2, Math.floor(f)),
      k = f - i;
    return [
      islandWay[i][0] * (1 - k) + islandWay[i + 1][0] * k + 0.42,
      islandWay[i][1] * (1 - k) + islandWay[i + 1][1] * k,
    ];
  }
  for (let i = 0; i < 106; i++) {
    const pair = Math.floor((i - 34) / 2);
    const name =
      i < 34
        ? ["Tea", "Scholar", "Lantern"][visitorType(i)]
        : (i % 2
            ? ["Child", "Lantern", "Grandma", "Dancer"]
            : ["Grandma", "Grandpa", "Tea", "Lantern", "Dancer"])[pair % (i % 2 ? 4 : 5)];
    const body = add(name, [0, 0], 0.78, 0, 0.95 + rand() * 0.113);
    const joints = ["LegL", "LegR", "KneeL", "KneeR"].map((s) => body.getObjectByName(name + s));
    let speed = (i % 2 ? 1 : -1) * (0.83 + rand() * 0.42);
    let v = (i * lap) / 25 + 13;
    let side = Math.sign(speed) * (1.07 + rand() * 1.37);
    if (i >= 34) {
      speed = (pair % 2 ? 1 : -1) * (0.78 + 0.07 * (pair % 6));
      v = ((pair + 0.46) * lap) / 36 + (i % 2) * 0.49;
      side = Math.sign(speed) * (0.83 + (i % 2) * 0.91 + 0.22 * Math.cos(pair));
    }
    let point = (k) => promenade(k, side);
    if (i === 25 || i === 26) {
      speed = i === 25 ? 0.31 : -0.27;
      v = i === 25 ? 3.2 : 9;
      point = alongBridge;
    } else if (i === 27 || i === 29) {
      const [x, z] = shops[i === 27 ? 0 : 1];
      point = () => [x + 1.66, z - 1.83];
      speed = 0;
    } else if (i === 28) {
      v = 85;
      speed = 0.87;
    } else if (i === 30 || i === 31) {
      v = i === 30 ? 7 : 72;
      speed = i === 30 ? 0.85 : -0.9;
      point = (k) => [
        -171 + (i === 30 ? 0.94 : -0.97),
        41 - Math.abs((((k % 196) + 196) % 196) - 98),
      ];
    } else if (i === 32) {
      point = () => [-202.43, 0.89];
      speed = 0;
    } else if (i === 33) {
      point = () => [-152.5, -26.8];
      speed = 0;
    }
    people.push({
      name,
      body,
      pose: rig(body, name),
      legs: joints.slice(0, 2),
      knees: joints.slice(2),
      point,
      speed,
      v,
      step: i,
      greet: 0,
    });
  }
  api.greet = (i) => {
    if (!people[i]) return;
    const actor = people[i];
    actor.greet = 3.9;
    api.turnTo?.(actor.point(actor.v), actor.name === "Child" ? 1 : 1.36);
  };
  return function walk(cam, p, dt, t, still, canTalk) {
    let local = -1,
      near = 4.45;
    for (const [i, person] of people.entries()) {
      const { body, legs, knees, point, speed } = person;
      const greet = Math.max(0, person.greet - dt);
      person.greet = greet;
      const move = still || greet > 0 ? 0 : speed * dt;
      person.v += move;
      const q = point(person.v);
      const cameraDistance = Math.hypot(q[0] - cam.position.x, q[1] - cam.position.z);
      body.visible = cameraDistance < (i < 34 ? 53 : 32) && cameraDistance > 0.79;
      if (!body.visible) continue;
      if (canTalk && dist(q, p) < near) {
        local = i;
        near = dist(q, p);
      }
      const to = greet ? p : speed ? point(person.v + speed * 0.055) : [q[0] - 1.23, q[1] + 3.7];
      const facing = travelHeading(q, to);
      body.rotation.y = facing;
      person.step += Math.abs(move) * (i === 25 || i === 26 ? 17.75 : 5.76);
      const stride = move ? Math.sin(person.step) : 0;
      const lift = move ? Math.cos(person.step) : 0;
      // The wood shop floor and the stone pavilion sit a little above the path.
      const floor =
        i === 27 || i === 29
          ? 0.843
          : i === 33
            ? 0.814
            : i >= 25 && i < 34 && i !== 28
              ? 0.786 + westRise(q)
              : height(q);
      body.position.set(q[0], floor, q[1]);
      if (contact && cameraDistance < 23) {
        const steep = floor > 0.848;
        const dx = steep ? height([q[0] + 0.5, q[1]]) - height([q[0] - 0.5, q[1]]) : 0;
        const dz = steep ? height([q[0], q[1] + 0.5]) - height([q[0], q[1] - 0.5]) : 0;
        const k = person.name === "Child" ? 0.77 : 1;
        contact(body, floor, k, 0.74 * k, -Math.atan(dz), Math.atan(dx));
      }
      for (let j = 0; j < 2; j++) {
        const s = j === 0 ? 1 : -1;
        const knee = Math.max(0, s * lift) * 0.39;
        legs[j].rotation.x = s * stride * 0.39 - knee * 0.48;
        knees[j].rotation.x = knee;
      }
      person.pose.hem(legs, knees);
      body.position.y += groundFeet(legs, knees, body.scale.y, person.name === "Child");
      courtesy(person.pose, greet, stride, still);
    }
    return local;
  };
}
