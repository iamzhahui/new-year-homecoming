import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { westMarks } from "./west-lake.mjs";
export default function World({ city, offset, bits, low, still, phase, en, walk = 0, seat = "", strokes = 0 }) {
  const ref = useRef(),
    state = useRef({}),
    [status, set] = useState(0);
  state.current = { bits, still, phase, walk, seat, strokes };
  useEffect(() => {
    let r,
      disposed = false,
      frame,
      root;
    try {
      r = new T.WebGLRenderer({
        canvas: ref.current,
        alpha: true,
        antialias: !low,
      });
    } catch {
      set(-1);
      return;
    }
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(38, 1, 0.1, 120),
      sun = new T.DirectionalLight(0xffe2b5, 2),
      ambient = new T.HemisphereLight(0xfff9ef, 0xffc4aa, 1.7);
    sun.position.set(-8, 13, 6);
    r.shadowMap.enabled = !low;
    r.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -12,
      right: 12,
      top: 12,
      bottom: -12,
      near: 0.1,
      far: 44,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.025;
    sun.shadow.bias = -0.00025;
    scene.add(sun, ambient);
    const glow = new T.PointLight(0xff943a, 12, 9);
    glow.position.set(0, 3, 3);
    scene.add(glow);
    const free = (o) =>
      o.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
    let yaw = 0,
      zoom = 1,
      start,
      prev = 0;
    const el = ref.current;
    el.onpointerdown = (e) => {
      start = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) {
        yaw = T.MathUtils.clamp(yaw + (start - e.clientX) * 0.004, -0.47, 0.47);
        start = e.clientX;
      }
    };
    el.onwheel = (e) =>
      (zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.001, 0.72, 1.25));
    el.ondblclick = () => {
      yaw = 0;
      zoom = 1;
    };
    function size() {
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
      r.setPixelRatio(low ? 0.85 : Math.min(1.7, devicePixelRatio));
      r.setSize(innerWidth, innerHeight, false);
    }
    size();
    window.addEventListener("resize", size);
    new GLTFLoader().load(
      "/" + city + ".glb",
      (g) => {
        root = g.scene;
        if (disposed) {
          free(root);
          return;
        }
        scene.add(root);
        const lamps = new Set();
        root.traverse((m) => {
          if (m.isMesh) {
            m.castShadow = m.receiveShadow = true;
            if (/^Glow/i.test(m.material.name)) {
              lamps.add(m.material);
              m.material.emissive.copy(m.material.color);
              m.castShadow = false;
            }
          }
        });
        const nodes = (
          city === 0 ? ["B", "A", "Gift", "Boat"] : ["A", "B", "Gift", "Boat"]
        )
          .map((name) => root.getObjectByName(name))
          .map(
            (o) =>
              o && {
                o,
                p: o.position.clone(),
                q: o.quaternion.clone(),
                s: o.scale.clone(),
              },
          );
        let dock, shimmer, afloatLight;
        let boatX = westMarks[0], walkPosition = 0;
        if (city === 0) {
          dock = new T.Group();
          const wood = new T.MeshStandardMaterial({ color: 0x855038, roughness: 0.88 });
          const beam = new T.MeshStandardMaterial({ color: 0x4d3027, roughness: 0.93 });
          const board = new T.BoxGeometry(1.72, .13, .194);
          for (let j = 0; j < 18; j++) {
            const slat = new T.Mesh(board, wood);
            slat.position.set(-4.75, .30, 2.3 + j * .215);
            dock.add(slat);
          }
          const post = new T.CylinderGeometry(.065, .075, 1.4, 8);
          for (const x of [-5.5, -4.01]) for (const z of [2.38, 4.5, 5.8]) {
            const o = new T.Mesh(post, beam); o.position.set(x, .12, z); dock.add(o);
          }
          scene.add(dock);
          const w = 32, h = 64, pixels = new Uint8Array(w*h*4);
          for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
            const dx=(x+.5)/w*2-1, dy=(y+.5)/h*2-1;
            const k=(y*w+x)*4;
            const fall=Math.max(0,1- Math.sqrt(dx*dx + dy*dy));
            const ripple=.36+.64*Math.pow(.5+.5*Math.sin(y*1.85+x*.08),2);
            pixels.set([255,177,64,Math.round(205*fall*fall*ripple)], k);
          }
          const map=new T.DataTexture(pixels,w,h);
          map.magFilter=T.LinearFilter; map.minFilter=T.LinearFilter; map.needsUpdate=true;
          shimmer=new T.Mesh(new T.PlaneGeometry(1.9,3.6),new T.MeshBasicMaterial({map, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:.85}));
          shimmer.rotation.x=-Math.PI/2; shimmer.renderOrder=2;
          scene.add(shimmer);
          afloatLight=new T.PointLight(0xff9f47,0,6); scene.add(afloatLight);
        }
        let last = -1,
          pulse = [0, 0, 0],
          old = 0;
        function draw(ms) {
          frame = requestAnimationFrame(draw);
          if (ms - prev < (low ? 42 : 24)) return;
          prev = ms;
          const { bits, still, phase, walk, seat, strokes } = state.current,
            t = still ? 0 : ms * 0.001;
          if (last !== phase) {
            const night = phase === 3;
            ambient.color.set([0xffeedf, 0xfffcff, 0xffd7ce, 0x99bfff][phase]);
            ambient.groundColor.set(night ? 0x9982bc : 0xffd1b4);
            ambient.intensity = night ? 1.35 : 1.85;
            sun.color.set([0xffe4ba, 0xfff6e6, 0xffb46f, 0x9bcaff][phase]);
            sun.intensity = [2, 2.35, 2.1, 1.25][phase];
            glow.intensity = night ? 20 : 5;
            lamps.forEach((m) => (m.emissiveIntensity = night ? 2 : 0.55));
            scene.fog = new T.Fog(
              [0xffe0be, 0xbce6eb, 0xffbe91, 0x303767][phase],
              night ? 18 : 21,
              54,
            );
            last = phase;
          }
          const d = 14 * Math.max(1, Math.min(1.85, 0.83 / cam.aspect)) * zoom;
          cam.position.set(
            d * Math.sin(yaw),
            2 + (d * 5) / 14,
            d * Math.cos(yaw),
          );
          if (city === 0) {
            const target = westMarks[Math.max(0, Math.min(3, strokes))];
            boatX += (target-boatX) * (still ? 1 : .065);
            walkPosition += (walk-walkPosition)*(still ? 1 : .15);
            cam.position.x += seat ? boatX*.56 : -2.85;
            cam.position.z += seat ? 0 : 1.15;
            cam.lookAt(seat ? boatX*.78 : -3.05, 1.55, .5);
            const warm=!!(bits&2);
            shimmer.visible=warm;
            shimmer.position.set(boatX, .055, 1.72);
            shimmer.material.opacity=still ? .9 : .82+.11*Math.sin(t*2.7);
            afloatLight.position.set(boatX,.95,1.55);
            afloatLight.intensity=warm ? (phase === 3 ? 17 : 9) : 0;
          } else cam.lookAt(0, 2, 0);
          nodes.forEach((n, i) => {
            if (!n) return;
            let { o, p, q, s } = n;
            o.position.copy(p);
            o.quaternion.copy(q);
            o.scale.copy(s);
            if (i === 3) {
              if (city === 0) o.position.x += boatX;
              else o.position.x +=
                bits & 1
                  ? still
                    ? 0
                    : Math.sin((Date.now() + offset.current) * 0.00055) * 1.35
                  : 0;
              o.position.y += 0.06 * Math.sin(t * 2);
              o.rotateZ(0.018 * Math.sin(t));
              return;
            }
            const active = i === 2 ? bits === 3 : bits & (1 << i);
            if (old !== bits) pulse[i] = t;
            const u = still ? 0 : Math.max(0, 1 - (t - pulse[i]) / 2);
            if (i === 2) {
              o.visible =
                city === 0 || city === 2
                  ? !!(bits & 2)
                  : city === 1
                    ? bits === 3
                    : true;
              if (city === 0 && o.visible) o.position.y += 0.67 - 0.9 * u;
              if (city === 1 && active) o.position.y += 0.42 - u;
              if (city === 2 && o.visible) {
                o.position.x += u * 1.3;
                o.position.y += u * 0.65;
              }
              if (city === 3 && active) {
                o.rotateZ(0.5 * Math.sin(u * Math.PI));
                o.position.x += Math.sin(u * 6) * 0.55;
              }
              if (city === 4 && active) {
                o.position.y += Math.sin(u * Math.PI) * 1.7;
                o.rotateY(u * 6.28);
              }
              if (city === 5 && active)
                o.position.x += Math.sin(t * 1.55) * 0.6;
              if (active) {
                o.scale.multiplyScalar(1 + 0.22 * u * Math.sin(10 * u));
                if (city !== 1) o.position.y += 0.23 * Math.sin(u * 3.14);
              }
              return;
            }
            if (city === 0 && i === 0 && !seat) {
              o.position.set(-4.72-boatX, .36, 5.82-walkPosition*1.03);
              o.rotation.y = Math.PI;
              return;
            }
            const dir = i ? -1 : 1;
            o.rotateY(0.045 * Math.sin(t * 2 + i) + dir * (active ? 0.26 : 0));
            if (active) {
              o.rotateX(0.33 * u * Math.sin(11 * u));
              o.position.y += u * 0.28 * Math.abs(Math.sin(10 * u));
              if (city === 0 && i === 0) {
                o.rotateY(0.22 * Math.sin(t * 3));
                o.rotateX(0.1 * Math.sin(t * 3));
              }
              if (city === 1) {
                o.position.y += 0.15 * Math.sin(u * 3.14);
                o.rotateZ(-dir * 0.18 * u);
              }
              if (city === 2 && i === 0) o.rotateX(0.35 * Math.sin(u * 3.14));
              if (city === 3) {
                o.position.x += dir * 0.33 * u;
                o.rotateZ(-dir * 0.12 * u);
              }
              if (city === 5) {
                o.position.x += 0.62 * Math.sin(t * 1.55);
                o.position.z += dir * 0.44 * Math.cos(t * 1.55);
                o.rotateZ(0.09 * Math.cos(t * 1.55));
              } else if (city === 4) {
                o.position.x += dir * 0.35 * Math.sin(u * 3.14);
                o.rotateZ(0.11 * Math.cos(t * 2));
                o.position.y += 0.19 * Math.abs(Math.sin(t * 2));
              } else if (city !== 0) o.position.x += dir * 0.18;
            }
          });
          old = bits;
          r.render(scene, cam);
        }
        set(1);
        draw(performance.now());
      },
      undefined,
      () => !disposed && set(-1),
    );
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);
      if (root) free(root);
      scene.traverse(o => { if (o.isMesh && (o.parent === scene || (o.parent?.parent === scene && o.parent !== root))) { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); } });
      sun.shadow.dispose();
      r.dispose();
    };
  }, [city, low]);
  return (
    <>
      <canvas ref={ref} className={"world sky" + phase} />
      {status !== 1 && (
        <div className="loading">
          {status === 0
            ? en
              ? "Arriving…"
              : "正在抵达…"
            : en
              ? "Unable to load 3D · Retry"
              : "场景加载失败 · 重试"}
          {status < 0 && <button onClick={() => location.reload()}>↻</button>}
        </div>
      )}
    </>
  );
}
