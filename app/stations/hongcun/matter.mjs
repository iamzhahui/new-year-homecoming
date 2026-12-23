import * as T from "three";

export const vec = (x,y,h) => new T.Vector3(x,h,-y);
export function randomStream(seed) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Batch the small repetitive props into a few draws. All transforms are in
// Three's frame here. The rest of the village is laid out in map coordinates.
export function batch(scene, geometry, material, cast=false) {
  const entries=[];
  const work=new T.Object3D();
  function add(at,w,h,d,color,rotation=0) {
    work.position.copy(at);
    work.scale.set(w,h,d);
    if(typeof rotation==="number") work.rotation.set(0,rotation,0);
    else work.quaternion.copy(rotation);
    work.updateMatrix();
    entries.push([work.matrix.clone(),new T.Color(color)]);
  }
  function join(start,end,width,color,depth=width) {
    const delta=end.clone().sub(start), mid=start.clone().lerp(end,.5);
    add(mid,width,delta.length(),depth,color,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
  }
  function build() {
    const instances=new T.InstancedMesh(geometry,material,entries.length);
    entries.forEach(([m,c],i)=>{instances.setMatrixAt(i,m);instances.setColorAt(i,c);});
    instances.castShadow=cast;
    instances.receiveShadow=true;
    scene.add(instances);
    return instances;
  }
  return {add,join,build};
}

export function canvasMap(size,draw,height=size) {
  const canvas=document.createElement("canvas");
  canvas.width=size;
  canvas.height=height;
  draw(canvas.getContext("2d"),size,height);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function noiseMap() {
  const random=randomStream(482);
  const size=256;
  const pixels=new Uint8Array(size*size*4);
  for (let i=0;i<pixels.length;i+=4) {
    pixels[i]=random()*255;
    pixels[i+1]=random()*255;
    pixels[i+2]=random()*255;
    pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,size,size);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Mask the rooms in a separate channel so a bright tea room does not lift the night sky.
import {rooms,inside} from "./village.mjs";

// Bake the falloff of the eave lanterns into a tiny world-space lookup.
// R carries the halo, G its height and B a broader pool of light for paving.
// This keeps the number of real-time local lights constant on mobile.
export function lampField(sources) {
  const width=512, step=width/112;
  const data=new Uint8Array(width*width*4);
  for(const source of sources){
    const u=width/2+source.x*step,v=width/2+source.z*step,span=Math.ceil(step*3.6);
    for(let y=Math.max(0,Math.floor(v)-span);y<=Math.min(width-1,v+span);y++)
      for(let x=Math.max(0,Math.floor(u)-span);x<=Math.min(width-1,u+span);x++){
        const r2=((x+.5-u)**2+(y+.5-v)**2)/(step*step);
        const i=(x+width*y)*4;
        const intensity=255*Math.exp(-1.168*r2);
        if(intensity>data[i]){
          data[i]=intensity;
          data[i+1]=255*source.y/8;
        }
        data[i+2]=Math.min(255,data[i+2]+Math.round(237*Math.exp(-.326*r2)));
      }
  }
  for(const r of rooms){
    const cx=width/2+r.x*step,cy=width/2-r.y*step;
    for(let j=Math.max(0,Math.floor(cy-13*step));j<Math.min(width,cy+13*step);j++)
      for(let i=Math.max(0,Math.floor(cx-13*step));i<Math.min(width,cx+13*step);i++){
        const [u,v]=inside(r,(i+.5-width/2)/step,(width/2-j-.5)/step);
        const edge=Math.min(r.w/2-Math.abs(u),v,r.d-v);
        const light=Math.max(0,Math.min(1,(edge+.28)*1.55));
        if(light>0)data[(j*width+i)*4+3]=Math.round(255*light*(.74+.26*Math.cos(u*1.26)*Math.cos(v*1.14)));
      }
  }
  const texture=new T.DataTexture(data,width,width);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return {map:{value:texture},glow:{value:0}};
}

// Large flakes of weathering below the eaves, darker capillary stains near
// the ground and a fine, world-scale grain. No photographic assets are used.
export function patina(material,noise,field) {
  const type=material.name;
  material.customProgramCacheKey=()=>"hongcun-"+type;
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.hcGrain={value:noise};
    shader.uniforms.hcLamps=field.map;
    shader.uniforms.hcGlow=field.glow;
    shader.vertexShader="varying vec3 wallPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      wallPoint=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader="varying vec3 wallPoint; uniform sampler2D hcGrain,hcLamps; uniform float hcGlow;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec2 fibre=vec2(wallPoint.x+wallPoint.z,wallPoint.y+.37*wallPoint.z);
      vec3 grit=texture2D(hcGrain, fibre*vec2(.33,${type==="Wood"?".039":".25"})).rgb;
      vec3 peel=texture2D(hcGrain, fibre*.032).rgb;
      float stain=texture2D(hcGrain, fibre*.007).x*.53+peel.g*.34+grit.b*.13;
      diffuseColor.rgb*=clamp(1.+(grit.r-.5)*.26+(peel.r-.5)*.18,.7,1.2);
      ${type==="Plaster"?
        `float damp=1.-smoothstep(.38,1.8,wallPoint.y+1.1*stain-.65);
        float chips=(1.-smoothstep(.21,.36,stain))*(.34+.6*damp);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.38,.32),chips+.38*damp);
        diffuseColor.rgb*=1.-.15*smoothstep(.65,.81,peel.g);`:""}
      ${type==="Stone"?`diffuseColor.rgb*=.87+.2*stain;`:""}
      `).replace("#include <opaque_fragment>",`
      vec4 lookup=texture2D(hcLamps,wallPoint.xz/112.+.5);
      vec3 hcLight=lookup.rgb;
      float insideGlow=lookup.a*(1.-smoothstep(3.9,6.25,wallPoint.y));
      outgoingLight+=vec3(1.,.69,.40)*(.034+diffuseColor.rgb)*insideGlow*hcGlow*1.35;
      float hcDelta=wallPoint.y-hcLight.g*8.;
      float pool=hcLight.r*exp(-hcDelta*hcDelta*.9)+.105*hcLight.b*(1.-smoothstep(.05,1.2,wallPoint.y));
      outgoingLight+=vec3(1.,.27,.068)*pool*hcGlow*(.11+diffuseColor.rgb);
      #include <opaque_fragment>`);
  };
}
