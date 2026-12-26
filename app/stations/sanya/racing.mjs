import * as T from 'three';
import { clamp } from './atlas.mjs';
import { mesh } from './props.mjs';
import { traveler } from './people.mjs';

// Two thumbs or a shared keyboard control independent lanes on one screen.
// No network connection or artificial second player in local two-player mode.
export function pairControls(onTap) {
  const ready = [false, false];
  let count = 3;
  function tap(side) {
    const k = side === 'left' ? 0 : side === 'right' ? 1 : -1;
    if (k < 0) return;
    if (count > 0) ready[k] = true;
    else onTap(k);
  }
  return {
    tap,
    key(code, repeat) {
      if (!['KeyF', 'KeyJ'].includes(code)) return false;
      if (!repeat) tap(code === 'KeyF' ? 'left' : 'right');
      return true;
    },
    advance(dt) {
      if (ready.every(Boolean)) count = Math.max(0, count - dt);
      return count === 0;
    },
    get seats() {
      return ready.join('-');
    },
    get status() {
      return !ready.every(Boolean)
        ? '两边都准备好再出发|Ready up on both sides'
        : count > 0
          ? String(Math.ceil(count))
          : null;
    },
    buttons(label, left, right) {
      return ready.map((pressed, i) => ({
        side: i ? 'right' : 'left',
        key: i ? 'J' : 'F',
        label: count > 0 ? (pressed ? '就绪|Ready!' : '准备|Ready') : label,
        lit: count > 0 ? pressed : i ? right : left,
      }));
    },
  };
}

export const stripes = [0.18, 0.46, 0.728];
function racer() {
  const hits = new Set();
  let progress = 0,
    elapsed = 0,
    surge = 0,
    extra = 0,
    finish = null;
  const target = () => stripes.findIndex((v, i) => Math.abs(v - progress) <= 0.068 && !hits.has(i));
  return {
    get progress() {
      return progress;
    },
    get score() {
      return hits.size;
    },
    get finish() {
      return finish;
    },
    get lit() {
      return target() !== -1;
    },
    passed(i) {
      return hits.has(i) || progress > stripes[i] + 0.068;
    },
    boost() {
      const i = target();
      if (i < 0 || finish !== null) return false;
      hits.add(i);
      surge = 0.83;
      extra = 0.038 + 0.034 * (1 - Math.abs(stripes[i] - progress) / 0.068);
      return true;
    },
    step(dt, policy) {
      if (finish !== null) return;
      const index = target();
      if (
        index >= 0 &&
        progress >= stripes[index] - (policy === 'coach' ? 0.005 : 0.044) &&
        (policy === 'coach' || (policy === 'rival' && index !== 1))
      )
        this.boost();
      const ds = dt / 11 + (Math.min(surge, dt) * extra) / 0.83;
      surge = Math.max(0, surge - dt);
      if (progress + ds >= 1) finish = elapsed + (dt * (1 - progress)) / ds;
      progress = clamp(progress + ds);
      elapsed += dt;
    },
  };
}

// A separate finish clock is latched for each lane. The splash freeze frame
// and the time spent waiting for a partner can never change who won.
export function race({ actor, art, world, root, cam, focus, start, options, audio, update }) {
  const { duo, assist, steady } = options;
  const racers = [racer(), racer()];
  const riders = [actor, traveler(root, art, 3)];
  const paths = world.set.races.slice(2, 4);
  const frames = new T.TorusGeometry(0.777, 0.072, 7, 34);
  const targets = paths.map((path, k) =>
    stripes.map((t) => {
      const here = path.getPointAt(t);
      const band = mesh(root, frames, new T.MeshBasicMaterial({ color: k ? 0x50fff7 : 0xffbb21 }));
      band.position.copy(here).y += 0.633;
      band.lookAt(band.position.clone().add(path.getTangentAt(t)));
      return band;
    })
  );
  const motion = new T.Vector3(),
    aim = new T.Vector3();
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(0.07, 5, 4),
    new T.MeshBasicMaterial({ color: 0xe2fffa }),
    52
  );
  root.add(spray);
  spray.frustumCulled = false;
  const sprite = new T.Object3D();
  const burst = [-2, -2];
  let last = '',
    elapsed = 0,
    ending = 0;
  const tap = (k) => {
    if (racers[k].boost()) {
      burst[k] = elapsed;
      audio.cue('hit');
    } else if (!racers[k].finish) audio.cue('miss');
  };
  const pair = duo ? pairControls(tap) : null;
  const [a, b] = racers;
  function message() {
    if (pair?.status) return pair.status;
    if (duo) return '红 ' + a.score + '　·　蓝 ' + b.score + '|Red ' + a.score + '　·　Blue ' + b.score;
    if (a.lit) return '现在加速！|Boost now!';
    if (a.finish !== null && b.finish !== null) return '到终点了|Across the line';
    return a.progress >= b.progress ? '你在前面|You lead' : '阿健领先|Jian leads';
  }
  function publish() {
    const status = message(),
      key = status + a.lit + b.lit + Math.floor(a.progress * 75) + pair?.seats;
    if (last === key) return;
    last = key;
    update({
      title: start.name,
      stick: false,
      status,
      progress: a.progress,
      hint: duo
        ? '同屏竞速 · 到光圈时各按各的|Race together. Tap your own ring.'
        : '过金线时加速，和阿健比一趟|Boost at gold rings to beat Jian',
      pair: pair?.buttons('加速|Boost', a.lit, b.lit),
      action: duo ? null : '加速|Boost',
    });
  }
  function finish() {
    const diff = a.finish - b.finish;
    const who =
      Math.abs(diff) < 0.02
        ? '同时到达！|A tie!'
        : duo
          ? diff < 0
            ? '红队先到！|Red wins!'
            : '蓝队先到！|Blue wins!'
          : diff < 0
            ? '你先到终点！|You win!'
            : '阿健先到。再试试金色加速带。|Jian wins. Try the gold boosts.';
    const [cn, en] = who.split('|');
    const times = a.finish.toFixed(2) + ' s　 /　' + b.finish.toFixed(2) + ' s';
    return {
      title: duo ? '双人冲线|Two-player race' : '并肩冲线|Side by side',
      score: a.score,
      detail:
        cn +
        '　' +
        (duo ? '红 / 蓝' : '你 / 阿健') +
        '　' +
        times +
        '|' +
        en +
        '　' +
        (duo ? 'Red / Blue' : 'You / Jian') +
        '　' +
        times,
      times: [a.finish, b.finish],
      scores: [a.score, b.score],
      duo,
    };
  }
  world.set.coverLanes(!duo && !steady);
  riders.forEach((r) => (r.shade.visible = false));
  publish();
  return {
    dispose() {
      world.set.coverLanes(true);
    },
    key: pair?.key,
    action(side) {
      if (pair) pair.tap(side);
      else tap(0);
      publish();
    },
    frame(dt, t) {
      if (!pair || pair.advance(dt)) {
        elapsed += dt;
        a.step(dt, assist ? 'coach' : null);
        b.step(dt, pair ? null : 'rival');
      }
      let n = 0;
      riders.forEach(({ body, pose }, i) => {
        const lane = racers[i],
          path = paths[i];
        const p = lane.progress;
        const tangent = path.getTangentAt(p);
        body.position.copy(path.getPointAt(p)).y -= 0.371;
        body.rotation.set(Math.atan2(-tangent.y, tangent.z) * 0.49, 0, 0);
        pose(t, 0, 'sit');
        targets[i].forEach((ring, k) => {
          ring.visible = !lane.passed(k);
        });
        const big = elapsed - burst[i] < 0.61 || p > 0.91;
        if (p <= 0) return;
        for (let j = 0; j < 26; j++) {
          const k = (t * 2 + j * 0.422) % 1;
          sprite.position.copy(body.position);
          sprite.position.x += (j % 2 ? 1 : -1) * (0.39 + k * 0.37);
          sprite.position.y += 0.346 + Math.sin(k * Math.PI) * (big ? 0.976 : 0.288);
          sprite.position.z -= k * (big ? 1.22 : 0.94);
          sprite.scale.setScalar((1 - k) * (big ? 1.42 : 0.67));
          sprite.updateMatrix();
          spray.setMatrixAt(n++, sprite.matrix);
        }
      });
      spray.count = n;
      spray.instanceMatrix.needsUpdate = true;
      spray.visible = n > 0;
      motion.copy(riders[0].body.position).lerp(riders[1].body.position, 0.5);
      focus.copy(motion);
      const gap = Math.abs(a.progress - b.progress);
      if (!steady && !duo) {
        actor.body.visible = false;
        const path = paths[0],
          p = a.progress;
        cam.position.copy(path.getPointAt(p)).y += 0.53;
        aim.copy(path.getPointAt(Math.min(1, p + 0.091))).y += 0.36;
        if (p > 0.91) aim.z += (p - 0.91) * 32;
      } else if (steady) {
        cam.position.set(20, 21, cam.aspect < 1 ? 17 : 14);
        aim.set(20, 6.9, -8);
      } else {
        cam.position.copy(motion);
        cam.position.x += duo ? 0 : 0.86;
        cam.position.y += 3.6 + gap * 8;
        cam.position.z += (cam.aspect < 1 ? 7.51 : 4.94) + gap * 10;
        aim.copy(motion).y += 0.552;
      }
      cam.lookAt(aim);
      publish();
      if (a.finish !== null && b.finish !== null) {
        ending += dt;
        if (ending > 1.35) this.result = finish();
      }
    },
  };
}
