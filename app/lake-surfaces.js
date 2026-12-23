import * as T from "three";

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
        Wood: "brown_planks_03",
      }[kind] || "rock_face",
    );
    const size = { land: 5.5, mountain: 34, Wood: 1.65 }[kind] || 2.42;
    const factor = kind === "mountain" ? 1.45 : kind === "Wood" ? 0.8 : 1.15;
    mat.onBeforeCompile = (s) => {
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
      cache.forEach((t) => t.dispose());
    },
  };
}
