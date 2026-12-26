import * as T from "three";

// Multiscale relief of the forest floor, crowns and leaf clusters. Tiling
// happens while splatting, so mip levels never introduce a bright seam.
export function forestRelief() {
  const n = 512,
    mask = n - 1,
    level = new Float32Array(n * n),
    texels = new Uint8Array(n * n * 4);
  let seed = 87391;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function layer(count, radius, channel) {
    level.fill(0);
    for (let i = 0; i < count; i++) {
      const x = rand() * n,
        z = rand() * n,
        rx = (0.53 + 0.61 * rand()) * radius,
        rz = rx * (0.57 + 0.5 * rand());
      const height = 0.54 + rand() * 0.46;
      for (let j = Math.ceil(z - rz); j <= z + rz; j++) {
        const y = (j - z) / rz,
          sy = (j & mask) * n;
        for (let k = Math.ceil(x - rx); k <= x + rx; k++) {
          const u = (k - x) / rx,
            index = sy + (k & mask);
          const h = 1 - u * u - y * y;
          if (h > 0) level[index] = Math.max(level[index], height * Math.sqrt(h));
        }
      }
    }
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        const i = j * n + k;
        const grad = level[i] - level[((j + 2) & mask) * n + ((k + 2) & mask)];
        texels[4 * i + channel] = T.MathUtils.clamp(
          34 + 172 * level[i] + grad * radius * 2.8,
          0,
          255,
        );
      }
  }
  layer(440, 24, 0);
  layer(2050, 12, 1);
  layer(13700, 4.3, 2);
  for (let i = 3; i < texels.length; i += 4) texels[i] = 255;
  const tile = new T.DataTexture(texels, n, n);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

// Shared physical texture scale across GLB pieces and instanced terrain.
export function surfaces() {
  const cache = new Map();
  const texture = (name) => {
    if (!cache.has(name)) {
      const t = new T.TextureLoader().load("/hangzhou/" + name + ".jpg");
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      cache.set(name, t);
    }
    return cache.get(name);
  };
  const relief = forestRelief();
  const applied = new Set();
  function apply(mat, kind) {
    if (applied.has(mat)) return;
    applied.add(mat);
    mat.customProgramCacheKey = () => kind;
    const terrain = kind === "land";
    const image = texture(
      {
        land: "stone_floor",
        mountain: "aerial_grass_rock",
        canopy: "aerial_grass_rock",
        Wood: "brown_planks_03",
      }[kind] || "rock_face",
    );
    const size = { land: 5.5, mountain: 42, canopy: 3.5, Wood: 1.65 }[kind] || 2.42;
    const factor =
      kind === "canopy" ? 1.94 : kind === "mountain" ? 1.35 : kind === "Wood" ? 0.8 : 1.15;
    const woodland = kind === "canopy" || kind === "mountain";
    mat.onBeforeCompile = (s) => {
      if (woodland) s.uniforms.forestTex = { value: relief };
      if (kind === "mountain") s.uniforms.cliffTex = { value: texture("rock_face") };
      s.uniforms.surfaceTex = { value: image };
      s.uniforms.shoreTex = { value: texture("aerial_grass_rock") };
      s.vertexShader =
        "varying vec3 surfacePosition;varying vec3 weight;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `
 #include <project_vertex>
 vec4 realPos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 realPos=instanceMatrix*realPos;
 #endif
 surfacePosition=realPos.xyz;
 weight=pow(abs(normal),vec3(4.));
 `,
        );
      s.fragmentShader =
        (woodland ? "uniform sampler2D forestTex;" : "") +
        (kind === "mountain" ? "uniform sampler2D cliffTex;" : "") +
        "varying vec3 surfacePosition;varying vec3 weight;uniform sampler2D surfaceTex;uniform sampler2D shoreTex;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `
 #include <color_fragment>
 vec3 xyz=surfacePosition/${size.toFixed(2)};
 ${kind === "Bark" ? "xyz*=vec3(5.7,.99,5.7);xyz.xz+=vec2(.089*sin(13.*xyz.y+xyz.z),.08*cos(17.*xyz.y+xyz.x));" : ""}
 vec3 w=weight/max(.001,dot(weight,vec3(1.)));
 vec3 photo=texture2D(surfaceTex,xyz.yz).rgb*w.x+texture2D(surfaceTex,xyz.xz).rgb*w.y+texture2D(surfaceTex,xyz.xy).rgb*w.z;
 ${terrain ? "if(diffuseColor.g>diffuseColor.r*1.03)photo=texture2D(shoreTex,xyz.xz*.42).rgb;" : ""}
 ${
   kind === "mountain"
     ? `vec3 shrubs=texture2D(shoreTex,xyz.xz*3.4+xyz.y*.51).rgb;
 vec3 crag=texture2D(cliffTex,vec2(xyz.z*1.61,xyz.y*1.32+xyz.z*.27)).rgb*w.x
  +texture2D(cliffTex,xyz.xz).rgb*w.y
  +texture2D(cliffTex,vec2(xyz.x*1.61,xyz.y*1.32-xyz.x*.21)).rgb*w.z;
 float ravine=.5+.5*sin(2.4*xyz.x+xyz.y+1.6*xyz.z+shrubs.g*1.4);
 float cliff=(1.-smoothstep(.015,.36,w.y))*smoothstep(.41,.88,ravine+.28*(photo.r-.46));
 vec3 slope=xyz+.047*photo;
 vec3 carpet=texture2D(forestTex,slope.zy).rgb*w.x+texture2D(forestTex,slope.xz).rgb*w.y+texture2D(forestTex,slope.xy).rgb*w.z;
 vec3 ridge=mat3(.59,.81,0.,-.81,.59,0.,0.,0.,1.)*slope*2.23;
 vec3 coppice=texture2D(forestTex,ridge.zy).rgb*w.x+texture2D(forestTex,slope.xz*2.23).rgb*w.y+texture2D(forestTex,ridge.xy).rgb*w.z;
 float canopy=dot(carpet-.49,vec3(1.03,.63,.52))+dot(coppice-.51,vec3(.46,.31,.23));
 vec3 low=diffuseColor.rgb*mix(vec3(.69,.82,.92),vec3(1.23,1.12,.86),ravine);
 low*=clamp(1.+canopy,.47,1.72);
 vec3 stoneColor=mix(vec3(.115,.128,.106),vec3(.251,.24,.196),smoothstep(.26,.62,crag.r));
 diffuseColor.rgb=mix(low,stoneColor,cliff*.86);
 photo=mix(mix(photo,shrubs,.54),crag,cliff);`
     : ""
 }
 ${
   kind === "canopy"
     ? `vec3 tips=texture2D(forestTex,(surfacePosition.xy+surfacePosition.zy*vec2(.53,.36)+surfacePosition.zx*vec2(-.2,.59))*.13).rgb;
 float irregular=dot(tips,vec3(.44,.42,.38))-.58;
 float edge=abs(dot(normalize(vNormal),normalize(vViewPosition)));
 if (edge<.28-irregular*.97)discard;
 diffuseColor.rgb*=clamp(1.02+irregular*1.74,.54,1.74);`
     : ""
 }
 float luminance=dot(photo,vec3(.28,.56,.16));
 ${kind === "Bark" ? "diffuseColor.rgb*=.72+.72*smoothstep(.27,.52,luminance);" : ""}
 diffuseColor.rgb*=clamp(vec3(.96)+${factor.toFixed(2)}*(mix(vec3(luminance),photo,.26)-.48),.4,1.43);
 `,
        );
    };
  }
  return {
    apply,
    dispose() {
      relief.dispose();
      cache.forEach((t) => t.dispose());
    },
  };
}
