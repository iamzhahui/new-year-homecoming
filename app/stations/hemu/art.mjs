import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ground } from "./valley.mjs";

// Grain is evaluated in the unscaled Blender mesh, so every log keeps its
// pattern across instancing, camera changes, and the transition into the inn.
function timber(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 plank;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nplank=position;");
    shader.fragmentShader =
      "varying vec3 plank;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec3 p=plank;
      float l=p.z*4.+p.y*7.;
      float bend=sin(p.x*1.7+l)*.022+sin(p.x*4.3+l*3.)*.007;
      float d=(p.z+p.y+bend)*86.;
      float grain=sin(d+2.5*sin(d*.32+p.x*2.1))+sin(d*2.5+p.x*3.)*.43;
      diffuseColor.rgb*=.92+.074*grain+.038*sin(d*.48+p.x);
    `,
      );
  };
}
function finish(name) {
  const gloss = { Brass: [0.42, 0.32], Metal: [0.48, 0.54], Porcelain: [0.29, 0.04], Ice: [0.24, 0.22] }[name];
  const mat = gloss
    ? new T.MeshStandardMaterial({ vertexColors: true, roughness: gloss[0], metalness: gloss[1] })
    : new T.MeshLambertMaterial({ vertexColors: true });
  if (name === "Wood" || name === "Timber") timber(mat);
  if (name === "Fairy") mat.emissive.setHex(0xffbc53);
  return mat;
}

export async function loadKit(signal, progress = () => {}) {
  const response = await fetch("/places/hemu/valley.bin?v=hemu-a7142ed", { signal });
  if (!response.ok) throw new Error("Hemu kit " + response.status);
  const size = Number(response.headers.get("content-length"));
  let fetched = 0,
    last = 0;
  const stream = response.body.pipeThrough(
    new TransformStream({
      transform(chunk, pipe) {
        fetched += chunk.byteLength;
        const n = size ? Math.min(65, Math.round((fetched / size) * 65)) : 9;
        if (n > last && !signal.aborted) {
          progress(n);
          last = n;
        }
        pipe.enqueue(chunk);
      },
    }),
  );
  const bytes = await new Response(stream.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  signal.throwIfAborted();
  progress(69);
  const { scene } = await new GLTFLoader().parseAsync(bytes, "/places/hemu/");
  if (signal.aborted) {
    dispose(scene);
    signal.throwIfAborted();
  }
  progress(79);
  const parts = {};
  const mats = {};
  for (const obj of scene.children) {
    parts[obj.name] = obj;
    obj.position.set(0, 0, 0);
    obj.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const name = mesh.material.name;
      if (!mats[name]) {
        // Geometry has per-vertex pigment. Use the same lighting model on kit
        // parts and the snow so colours survive the long winter twilight.
        const mat = finish(name);
        mat.name = name;
        mats[name] = mat;
      }
      mesh.material.dispose();
      mesh.material = mats[name];
      mesh.castShadow = mesh.receiveShadow = true;
    });
    obj.updateMatrixWorld(true);
  }
  mats.Ember.emissive.setHex(0xff581d);
  return { parts, mats, scene };
}

export function dispose(root, keep = new Set()) {
  const used = new Set();
  function release(resource) {
    if (!resource || used.has(resource) || keep.has(resource)) return;
    used.add(resource);
    resource.dispose?.();
  }
  root.traverse((o) => {
    if (o.isInstancedMesh) release(o);
    release(o.geometry);
    release(o.shadow);
    if (!o.material) return;
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      if (keep.has(mat)) continue;
      release(mat.map);
      release(mat.alphaMap);
      release(mat.emissiveMap);
      release(mat.bumpMap);
      release(mat);
    }
  });
}

export function texture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function meshIn(root, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = shadow;
  root.add(mesh);
  return mesh;
}

export function staticArt(root, kit) {
  const shapes = {
    box: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(1, 9, 6),
    pole: new T.CylinderGeometry(1, 1, 1, 7),
    stone: new T.DodecahedronGeometry(1, 0),
  };
  const mat = new T.MeshLambertMaterial();
  const flat = new T.MeshBasicMaterial();
  const table = new Map();
  const matrix = new T.Matrix4(),
    transform = new T.Object3D();
  const dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function queue(geometry, material, color, shadow) {
    const key = geometry.uuid + material.uuid + shadow;
    if (!table.has(key)) table.set(key, { geometry, material, shadow, items: [] });
    transform.updateMatrix();
    table.get(key).items.push([transform.matrix.clone(), color]);
  }
  function shape(kind, c, x, y, z, w, h, d, ry = 0, lit = false, shadow = true) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(0, ry, 0);
    queue(shapes[kind], lit ? flat : mat, c, shadow);
  }
  function rail(c, a, b, r, shadow = true) {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    transform.position.set(...a).addScaledVector(dir, 0.5);
    transform.scale.set(r, dir.length(), r);
    transform.quaternion.setFromUnitVectors(up, dir.normalize());
    queue(shapes.pole, mat, c, shadow);
  }
  function place(name, x, z, angle = 0, s = 1, y = ground(x, z), shadow = true) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, angle, 0);
    transform.scale.setScalar(s);
    transform.updateMatrix();
    const base = transform.matrix.clone();
    const source = kit.parts[name];
    source.traverse((mesh) => {
      if (!mesh.isMesh) return;
      matrix.multiplyMatrices(base, mesh.matrixWorld);
      matrix.decompose(transform.position, transform.quaternion, transform.scale);
      queue(mesh.geometry, mesh.material, null, shadow);
    });
  }
  function finish() {
    const color = new T.Color();
    for (const { geometry, material, shadow, items } of table.values()) {
      const batch = new T.InstancedMesh(geometry, material, items.length);
      batch.castShadow = shadow;
      batch.receiveShadow = true;
      for (let i = 0; i < items.length; i++) {
        batch.setMatrixAt(i, items[i][0]);
        if (items[i][1] != null) batch.setColorAt(i, color.set(items[i][1]));
      }
      batch.computeBoundingSphere();
      root.add(batch);
    }
    table.clear();
  }
  return { shape, rail, place, finish };
}

export function surface(nx, nz, sample) {
  const pos = [],
    indices = [],
    uv = [],
    colors = [];
  for (let i = 0; i <= nz; i++)
    for (let j = 0; j <= nx; j++) {
      const [x, y, z, c] = sample(j / nx, i / nz);
      pos.push(x, y, z);
      uv.push(j / nx, 1 - i / nz);
      if (c) colors.push(c.r, c.g, c.b);
      if (i && j) {
        const k = i * (nx + 1) + j;
        indices.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (colors.length) geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function sign(root, text, x, y, z, yaw = 0, width = 2.6) {
  const map = texture(512, 128, (g, w, h) => {
    g.fillStyle = "#522f24";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#daac73";
    g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffe9be";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 73px "Songti SC",serif';
    g.fillText(text, w * 0.5, h * 0.51, w - 62);
    for (const end of [27, w - 27]) {
      g.fillStyle = "#e6a94d";
      g.beginPath();
      g.arc(end, 64, 6, 0, Math.PI * 2);
      g.fill();
    }
  });
  const object = meshIn(
    root,
    new T.PlaneGeometry(width, width * 0.25),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
    false,
  );
  object.rotation.y = yaw;
  return object;
}
