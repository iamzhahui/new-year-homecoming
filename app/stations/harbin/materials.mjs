import * as T from "three";

// One repeatable RGBA atlas. R: fine granules, G: trapped air and hairline
// cracks, B: milky layers. The image stays in local memory.
export function seeded(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
}

function grain() {
  const c = document.createElement("canvas"), rng = seeded(603);
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  const p = ctx.createImageData(512,512);
  for (let i=0; i<p.data.length; i+=4) {
    p.data[i]=rng()*255;
    p.data[i+2]=88+rng()*42;
    p.data[i+3]=255;
  }
  ctx.putImageData(p,0,0);
  ctx.globalCompositeOperation = "lighter";
  for (let i=0;i<220;i++) {
    let x = rng()*512, y = rng()*512;
    const width = 3 + rng()*68;
    const g=ctx.createRadialGradient(x,y,0,x,y,width);
    g.addColorStop(0,"rgba(0,0,99,.39)");
    g.addColorStop(1,"rgba(0,0,10,0)");
    ctx.fillStyle=g;
    ctx.fillRect(x-width,y-width,width*2,width*2);
    ctx.strokeStyle="rgba(0,240,39,.7)";
    ctx.beginPath();
    if (i<14) {
      ctx.moveTo(x,y);
      const dir=rng()-.5;
      for (let k=0;k<13;k++) {
        x+=rng()*11-4;
        y+=dir*17+rng()*6-4;
        ctx.lineTo(x,y);
        if (k%4===0) { ctx.lineTo(x+5,y+9); ctx.moveTo(x,y); }
      }
    } else {
      ctx.ellipse(x,y,rng()*1.5+.52,rng()*3+.53,rng()*.5,0,2*Math.PI);
    }
    ctx.lineWidth=rng()+.48;
    ctx.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;
  return t;
}


// Soft contact shadows and lamp spill are baked once from the same
// footprint data as walking. The red and blue channels remain independent.
function spillAtlas(plan) {
  const canvas=document.createElement("canvas");
  canvas.width=1536;canvas.height=1024;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="black";
  ctx.fillRect(0,0,1536,1024);
  ctx.setTransform(8,0,0,-8,8*112,8*72);
  ctx.fillStyle="#00b000";
  ctx.shadowColor="#009500";
  ctx.shadowBlur=13;
  for (const [a,b,c,d] of plan.blocks) ctx.fillRect(a-.08,b-.08,c-a+.16,d-b+.16);
  for (const [x,y,r] of plan.circles) {
    ctx.beginPath();ctx.arc(x,y,r+.21,0,2*Math.PI);ctx.fill();
  }
  ctx.shadowBlur=0;
  ctx.globalCompositeOperation="lighter";
  for (const [x,y,z,r,kind] of [...plan.glows,[-68,21,1,5,"gold"],[4,0,2,12,"blue"]]) {
    if (z>8) continue;
    const width=r*(r>8?1.5:1.96);
    const g=ctx.createRadialGradient(x,y,0,x,y,width);
    g.addColorStop(0,["blue","pedestal"].includes(kind)?"#0000ed":"#c30000");
    g.addColorStop(.5,["blue","pedestal"].includes(kind)?"#00004e":"#420000");
    g.addColorStop(1,"#00000000");
    ctx.fillStyle=g;
    ctx.fillRect(x-width,y-width,width*2,width*2);
  }
  const texture=new T.CanvasTexture(canvas);
  return texture;
}

const shared = `
  varying vec3 hbWorld;
  uniform sampler2D hbNoise;
  uniform sampler2D hbSpill;
  uniform float hbNight;
  uniform float hbDusk;
  uniform vec3 hbSky;
  uniform vec3 hbHand;
  uniform float hbFlame;
  uniform sampler2D hbImage;
  uniform mat4 hbReflect;
  uniform float hbMirrorOn;
  uniform float hbRipples;
  uniform vec3 hbTint;
  uniform float hbLamp;
  float salt(vec2 p) {
    vec3 n=fract(p.xyx*vec3(.1031,.103,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
`;

const ice = `
  vec3 ray = normalize(cameraPosition-hbWorld);
  vec3 norm = inverseTransformDirection(normal,viewMatrix);
  float rim = pow(1.-max(0.,dot(norm,ray)),2.7);
  vec3 absn=abs(norm);
  vec2 q = absn.y>.66 ? hbWorld.xz : (absn.x>absn.z?hbWorld.zy:hbWorld.xy);
  vec3 cloud = texture2D(hbNoise, q*.31 - ray.xy*.048).rgb;
  vec3 film = texture2D(hbNoise, q*.113 + ray.xy*.08).rgb;
  float visible = 1.-smoothstep(18.,68.,length(vViewPosition));
  vec2 brick = q*vec2(.89,2.36);
  brick.x += mod(floor(brick.y),2.)*.5;
  brick += .012*(cloud.z-.5);
  vec2 seams = abs(fract(brick)-.5);
  float bevel=max(seams.x,seams.y);
  float frost = smoothstep(.453,.496,bevel)*(.22+.78*visible);
  float seam = smoothstep(.482,.498,bevel)*(.2+.8*visible);
  float blockTint = salt(floor(brick));
  #ifdef HB_SCULPTURE
    frost*=.1;
    seam=0.;
    blockTint=.5;
  #endif
  float filmic = .46+cloud.z*.46+film.z*.19 + .22*blockTint;
  vec3 internal = mix(vec3(.015,.19,.34),vec3(.015,.065,.38),hbNight);
  vec3 edges = mix(vec3(.74,1.,1.),vec3(.08,.66,1.),hbNight);
  vec3 reflectRay = reflect(-ray,norm);
  vec3 skyline = mix(vec3(.03,.16,.29), hbSky, smoothstep(-.18,.23,reflectRay.y+.33*(cloud.z-.7)));
  vec3 core = mix(internal, edges, clamp(.43+(cloud.z-.72)*1.65+.58*(film.z-.68),.0,1.));
  float shards=visible*(.74*cloud.g+.23*film.g);
  outgoingLight *= filmic*(.88-.24*hbNight);
  outgoingLight += core*(.12+.37*hbNight)*(.54+blockTint*.68);
  outgoingLight += rim*(.27*skyline+.37*edges)+.56*(frost-.69*seam)*edges;
  outgoingLight += vec3(.61,.93,1.)*(shards+.026*visible*(cloud.r-.47));
  outgoingLight += vec3(.69,.87,1.)*pow(max(0.,reflectRay.y),18.)*.19;
  outgoingLight += hbNight*vec3(.02,.12,.29)*(.5+.5*sin(hbWorld.y*.97+hbWorld.x*.39));
  outgoingLight *= 1.-.25*seam;
  outgoingLight += .45*hbDusk*vec3(1.,.34,.11)*rim;
`;

const snow = `
  vec2 q=hbWorld.xz;
  vec3 grit=texture2D(hbNoise,q*.42).rgb;
  vec3 grain=texture2D(hbNoise,q*.098).rgb;
  vec3 fine=texture2D(hbNoise,q*1.13).rgb;
  float closeup=1.-smoothstep(12.,34.,length(vViewPosition));
  outgoingLight *= .79+.27*grain.b+.095*(grit.r-.47)+.13*(fine.r-.5)*closeup;
  outgoingLight += vec3(.024,.053,.126)*hbNight*(.55+grain.b);
  #ifdef HB_GLASS
    float gloss=.4;
    float joints=1.-smoothstep(.012,.043,min(abs(fract(q.x*.64+floor(q.y*.91)*.5)-.5),abs(fract(q.y*.91)-.5)));
    #ifdef HB_ROAD
      gloss=.14;
      outgoingLight *= 1.-.125*joints*(.18+.82*closeup);
    #else
      outgoingLight += vec3(.12,.16,.17)*(grit.g+.37*grain.g);
    #endif
    if (hbMirrorOn>.5 && hbWorld.y<.12) {
      vec4 clip=hbReflect*vec4(hbWorld,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      vec2 jitter=vec2(grit.r-.5,grain.r-.5)*.008+vec2(grit.b-.58,grain.b-.58)*.024;
      vec3 reflection=texture2D(hbImage,uv+jitter).rgb;
      float facing=1.-abs(normalize(cameraPosition-hbWorld).y);
      outgoingLight=mix(outgoingLight,reflection,gloss*(.54+.46*facing)*(.65+.64*grain.b));
    }
  #endif
  vec3 hbGlow=texture2D(hbSpill,(vec2(hbWorld.x,-hbWorld.z)+vec2(112.,56.))/vec2(192.,128.)).rgb;
  outgoingLight *= 1.-hbGlow.g*.52;
  outgoingLight += (vec3(.83,.17,.022)*hbGlow.r+vec3(.02,.27,.57)*hbGlow.b)*(.064+.76*hbNight);
  outgoingLight+=smoothstep(.963,1.,fine.r)*vec3(.41,.5,.52)*closeup;
`;

const localLight = `
  vec3 toHand = hbHand-hbWorld;
  outgoingLight += hbFlame*vec3(1.,.29,.058)*.62/(1.+dot(toHand,toHand)*1.57);
`;


export function outfit(park, scene, renderer, plan) {
  const texture = grain();
  const spill=spillAtlas(plan);
  const mirror = new T.WebGLRenderTarget(448, 272, { depthBuffer:true });
  const reflected = new T.PerspectiveCamera();
  const aim = new T.Vector3();
  const uniforms = {
    hbNoise:{value:texture}, hbSpill:{value:spill}, hbImage:{value:mirror.texture}, hbMirrorOn:{value:0},
    hbReflect:{value:new T.Matrix4()}, hbHand:{value:new T.Vector3()}, hbFlame:{value:0},
    hbNight:{value:0}, hbDusk:{value:0}, hbSky:{value:new T.Color()},
  };
  const materials = new Map(), ground = [], old = new Set();
  function make(type) {
    const icy = ["Ice","Carp"].includes(type);
    const isGround = ["Path","Powder","Sheet","Snow"].includes(type);
    const isGlow = /^(Chime|Petal|Glow|GoldLight|Window|Lace|Music|Silk|Frost)/.test(type);
    const mat = new T.MeshStandardMaterial({
      name:type,
      roughness: icy ? .21 : type === "Sheet" ? .17 : type==="Metal" ? .45 : .77,
      metalness: type === "Metal" ? .23 : .015, vertexColors:true,
      side: type === "Silk" || type === "GoldLight" ? T.DoubleSide : T.FrontSide,
      transparent: type==="Window", opacity:type==="Window"?.47:1,
      depthWrite:type!=="Window"
    });
    const lamp={value:0}, tint={value:new T.Color(0xffffff)}, ripples={value:0};
    const defs = [
      type === "Carp" ? "#define HB_SCULPTURE" : "",
      ["Sheet","Path"].includes(type) ? "#define HB_GLASS" : "",
      type === "Path" ? "#define HB_ROAD" : ""
    ].join("\n");
    const glow = isGlow ? `
      float power=hbLamp;
      ${type.startsWith("Petal") ? "power*=1.-smoothstep(hbRipples,hbRipples+1.1,hbWorld.y);" : ""}
      ${type==="GlowRed" ? `
        float glowRim=abs(dot(normalize(vViewPosition),normal));
        float ribs=pow(abs(sin(atan(normal.x,normal.z)*12.)),12.);
        outgoingLight = diffuseColor.rgb*(.46+.67*glowRim);
        outgoingLight += vec3(.92,.185,.024)*glowRim*glowRim*.34*power;
        outgoingLight += vec3(.22,.064,.007)*ribs*.7;
      ` : "outgoingLight += diffuseColor.rgb*hbTint*power;"}
    ` : "";
    const code = (icy ? ice : isGround ? snow : glow)+localLight;
    mat.customProgramCacheKey = () => defs + code;
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms, {hbTint:tint,hbLamp:lamp,hbRipples:ripples});
      shader.vertexShader = "varying vec3 hbWorld;\n" + shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n hbWorld=(modelMatrix * vec4(transformed,1.)).xyz;"
      );
      shader.fragmentShader = defs+"\n"+shared+shader.fragmentShader.replace(
        "#include <opaque_fragment>", code+"\n#include <opaque_fragment>"
      );
    };
    return {mat,lamp,tint,ripples};
  }
  park.traverse(o => {
    if (!o.isMesh) return;
    const type=o.material.name;
    old.add(o.material);
    if (!materials.has(type)) materials.set(type,make(type));
    o.material=materials.get(type).mat;
    o.receiveShadow=true;
    o.castShadow=!["Sheet","Powder","Path","Lace","Window"].includes(type);
    if (["Path","Powder","Sheet"].includes(type)) ground.push(o);
    if (o.parent?.name==="CrystalWheel") o.castShadow=false;
  });
  old.forEach(m=>m.dispose());


  let lastReflection = -1, projected = false;
  function reflect(camera, t, cheap) {
    if (cheap || camera.position.y>9) { uniforms.hbMirrorOn.value=0; return; }
    if (projected && t-lastReflection<1/23) return;
    projected=true;
    lastReflection=t;
    const size=448;
    const height=Math.max(128,Math.min(660,Math.floor(size/camera.aspect)));
    mirror.setSize(size,height);
    reflected.copy(camera);
    reflected.position.y=-camera.position.y;
    camera.getWorldDirection(aim);
    aim.y=-aim.y;
    reflected.up.set(0,-1,0);
    reflected.lookAt(aim.add(reflected.position));
    reflected.updateMatrixWorld();
    uniforms.hbReflect.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    ground.forEach(o=>{o.visible=false;});
    renderer.setRenderTarget(mirror);
    renderer.render(scene,reflected);
    renderer.setRenderTarget(null);
    ground.forEach(o=>{o.visible=true;});
    uniforms.hbMirrorOn.value=1;
  }
  function light(day, dusk, horizon, p, a) {
    uniforms.hbNight.value=1-day;
    uniforms.hbDusk.value=dusk;
    uniforms.hbSky.value.copy(horizon);
    uniforms.hbHand.value.set(p[0],1.28,-p[1]);
    uniforms.hbFlame.value=a.held*(1-day*.64);
    const lit = 1-day;
    for (const [key, m] of materials) {
      if (key==="Window") m.lamp.value=.5+1.5*lit;
      else if (key==="Silk" || key==="GlowRed") m.lamp.value=.28+lit*1.28;
      else if (key==="Lace") m.lamp.value=.27+lit*1.2;
      else if (key==="Frost") m.lamp.value=.06+lit*.34;
      else if (key==="GoldLight") m.lamp.value=.58+lit*1.92;
      else if (key==="Music") m.lamp.value=.38+lit*.85+a.beat*1.7;
      else if (key.startsWith("Petal")) {
        m.lamp.value=1.7;
        m.ripples.value=a.rays[Number(key.at(-1))];
        m.tint.value.set(a.tone);
      } else if (key.startsWith("Chime")) {
        const n = a.chimes[Number(key.at(-1))];
        m.lamp.value=.23+lit*.6+n*2.42;
        m.tint.value.set(a.bellColor);
      }
    }
  }
  return {reflect,light,dispose(){ mirror.dispose(); texture.dispose(); spill.dispose(); }};
}
