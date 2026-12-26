import * as T from 'three';
import { playMarket } from './market.mjs';
import { flyKite } from './kite.mjs';
import { serve } from './table.mjs';
import { clamp, turn, sunshine, heading } from './atlas.mjs';

export function createGame(context) {
  const id = context.start.id;
  if (['paper', 'cooler', 'bridge', 'post'].includes(id)) return playMarket(context);
  if (id === 'horizon' && context.options.choice !== 1) return flyKite(context);
  if (id === 'supper') return serve(context);
  if (id === 'veranda') return context.options.relax(context);
  if (context.world.set.game) return context.world.set.game(context);
  if (['reef', 'jet', 'surf', 'fly'].includes(id)) return context.options.create(context);
  return photograph(context);
}

function photograph({ start, actor, art, cam, focus, phase, options, update, audio }) {
  const dawn = start.id === 'rock',
    cape = start.id === 'horizon';
  phase = options.phase || (dawn ? 'dawn' : cape ? 'dusk' : phase);
  // The special picture is the first morning of the festival. Ordinary views
  // use today's Sanya daylight, including when the player returns to the cliff.
  const clock = dawn ? Date.UTC(2027, 1, 6, 0) : undefined;
  const sun = sunshine(clock ?? Date.now(), phase);
  const point = cape ? { x: -6, z: 10 } : { x: 58, z: 15 };
  const target = dawn ? sun.heading : cape ? heading(point.x - start.x, point.z - start.z) : 1.36;
  const frameY = dawn ? 0.316 : 0.5;
  const aim = () =>
    dawn
      ? Math.asin(sun.up) - Math.atan((1 - 2 * frameY) * Math.tan((cam.fov * Math.PI) / 360))
      : cape
        ? Math.atan2(3.13 - at.y, Math.hypot(point.x - at.x, point.z - at.z))
        : -0.012;
  let yaw = target + (dawn ? 0.31 : 0),
    tilt;
  let lastAspect = cam.aspect;
  let centered = false,
    previous;
  const aiming = dawn || cape;
  actor.body.visible = false;
  const at = new T.Vector3(
    start.x,
    art.height(start.x, start.z) + (dawn ? 1.93 : cape ? 2.03 : 1.07),
    start.z
  );
  if (dawn) {
    at.x += 2.35;
    at.z += 1.06;
  }
  function frameRock() {
    const back = Math.max(0, 4.2 / Math.max(0.25, cam.aspect) - 7);
    at.x = start.x + back;
    at.z = start.z - back * 0.25;
  }
  if (cape) frameRock();
  tilt = aim() + (dawn ? 0.08 : 0);
  function publish() {
    const diff = turn(yaw, target);
    const vertical = aim() - tilt;
    centered = !aiming || Math.hypot(diff, vertical) < Math.min(0.073, 0.118 * cam.aspect);
    const direction = centered
      ? ''
      : Math.abs(diff) > Math.abs(vertical)
        ? diff > 0
          ? '右移|Right'
          : '左移|Left'
        : vertical > 0
          ? '抬高|Up'
          : '压低|Down';
    const text = centered ? '按下快门|Take the photo' : direction;
    if (previous !== text) {
      previous = text;
      update({
        title: start.name,
        hint: aiming
          ? dawn
            ? '把朝阳移进圆心|Frame the sunrise'
            : '把天涯石放在画面中央|Center the rock'
          : '拖动画面，留住喜欢的海色|Look around, then capture your view',
        action: '拍照|Capture',
        secondary: aiming ? '帮我对准|Aim for me' : null,
        reticle: cape ? 'brackets' : aiming,
        frameY,
        centered,
        status: text,
        phase,
      });
    }
  }
  publish();
  return {
    phase,
    clock,
    look(dx, dy) {
      yaw += dx * 0.0036;
      tilt = clamp(tilt + dy * 0.0036, -0.91, 0.85);
    },
    frame(dt, t, input) {
      if (lastAspect !== cam.aspect) {
        if (cape) frameRock();
        if (centered) tilt = aim();
        lastAspect = cam.aspect;
      }
      yaw += input.x * dt * 0.72;
      tilt = clamp(tilt + input.y * dt * 0.52, -0.91, 0.85);
      focus.copy(at);
      cam.position.copy(at);
      cam.rotation.set(tilt, -yaw, 0, 'YXZ');
      publish();
    },
    action(value) {
      if (value === 'assist' || !centered) {
        yaw = target;
        tilt = aim();
        publish();
        audio.cue('mark');
        return;
      }
      audio.cue('snap');
      this.result = {
        title: dawn
          ? '金龟迎日|Turtle at dawn'
          : cape
            ? '一张山海年笺|Postcard from the cape'
            : '椰影海风|Under the palms',
        score: 1,
        capture: true,
      };
    },
  };
}
