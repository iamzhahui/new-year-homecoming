import * as T from "three";
import {bankHeight} from "./navigation.mjs";
import {randomSeed} from "./environment.mjs";

// Project the authored roof triangles onto a decimetre-scale grid once.
// Both the shower and the walkers read the same shelter, including the
// overhanging eaves of the shops. GLB positions are signed normalised shorts.
export function roofHeight(model){
  const width=512,depth=448,scale=5;
  const store=new Uint8Array(width*depth);
  const point=(v,p,i,m)=>{
    v.fromBufferAttribute(p,i).applyMatrix4(m);
    v.x=(v.x+34)*scale;
    v.z=(v.z+45)*scale;
  };
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  model.updateMatrixWorld(true);
  for(const mesh of model.children){
    const bridge=mesh.name?.startsWith("Quay_Terrace")&&mesh.name.endsWith("__Stone");
    if(!mesh.isMesh||!(bridge||mesh.name.endsWith("__Tile")))continue;
    const {index,attributes:{position:p}}=mesh.geometry;
    const indices=index?.array,length=mesh.geometry.userData.sourceCount??indices?.length??p.count;
    for(let i=0;i<length;i+=3){
      point(a,p,indices?indices[i]:i,mesh.matrixWorld);
      point(b,p,indices?indices[i+1]:i+1,mesh.matrixWorld);
      point(c,p,indices?indices[i+2]:i+2,mesh.matrixWorld);
      const top=Math.max(a.y,b.y,c.y);
      if(top<2.16)continue;
      const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)));
      const x1=Math.min(width-1,Math.ceil(Math.max(a.x,b.x,c.x)));
      const z0=Math.max(0,Math.floor(Math.min(a.z,b.z,c.z)));
      const z1=Math.min(depth-1,Math.ceil(Math.max(a.z,b.z,c.z)));
      const xB=b.x-a.x,zB=b.z-a.z,xC=c.x-a.x,zC=c.z-a.z;
      const det=xB*zC-zB*xC;
      if(Math.abs(det)<.0001)continue;
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const v=((x-a.x)*zC-(z-a.z)*xC)/det;
        const w=((z-a.z)*xB-(x-a.x)*zB)/det;
        if(v<-.001||w<-.001||v+w>1.001)continue;
        const j=z*width+x;
        store[j]=Math.max(store[j],Math.min(255,Math.ceil(top*12)));
      }
    }
  }
  return (x,n)=>{
    const col=Math.round((x+34)*scale),row=Math.round((45-n)*scale);
    if(col<=0||col>=width-1||row<=0||row>=depth-1)return 0;
    const i=row*width+col;
    return Math.max(store[i],store[i-1],store[i+1],store[i+width],store[i-width])/12;
  };
}

const common=`
  uniform float time;
  uniform sampler2D uLanterns;
  uniform vec3 shelter;
  attribute vec4 drop;
  varying vec4 tint;
  vec3 lit(vec3 p){
    vec4 energy=texture2D(uLanterns,p.xz/vec2(64.,-96.)+.5);
    float warm=mix(energy.r,energy.g,smoothstep(.2,2.8,p.y));
    return mix(vec3(.33,.52,.87),vec3(1.,.663,.284),clamp(warm*.93,0.,1.));
  }
  float uncovered(vec3 p){
    if(p.y>shelter.y)return 1.;
    return smoothstep(.61,.79,length(p.xz-shelter.xz));
  }
`;
const streaks=`
  void main(){
    float age=fract(time*drop.y+drop.x);
    float above=(1.-age)*9.2;
    float t=position.y;
    vec3 p=vec3(position.x,above+drop.w+drop.z*t,position.z);
    p.xz+=vec2(.037,-.026)*(p.y-drop.w);
    vec4 v=viewMatrix*vec4(p,1.);
    float light=smoothstep(.65,2.3,-v.z)*(1.-smoothstep(6.,24.,-v.z));
    tint=vec4(lit(p),light*(.253-.239*t)*uncovered(p));
    gl_Position=projectionMatrix*v;
  }
`;
const rings=`
  attribute vec2 centre;
  varying vec2 where;
  varying float progress;
  void main(){
    progress=min(1.,fract(time*drop.y+drop.x)*2.5);
    where=position.xy;
    vec3 p=vec3(centre.x,drop.w+.013,centre.y);
    float d=distance(cameraPosition,p);
    tint=vec4(lit(p),(1.-smoothstep(5.,19.,d))*(1.-progress)*uncovered(p));
    p.xz+=where*(.023+progress*.14);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;
const ringColour=`
  varying vec4 tint;
  varying float progress;
  varying vec2 where;
  void main(){
    float d=length(where),w=min(.28,.076+fwidth(d)*.457);
    float rim=1.-smoothstep(.023,w,abs(d-.822));
    float echo=1.-smoothstep(.02,w,abs(d-.413));
    gl_FragColor=vec4(tint.rgb,tint.a*(.331*rim+.179*echo*progress));
  }
`;

function shower(scene,area,cover,uniforms,low){
  const city=area==="main",random=randomSeed(city?24917:7874);
  const count=(city?12600:25900)*(low?.4:1);
  const falls=[],cycle=[],centres=[],osc=[];
  for(let i=0;i<count;i++){
    const x=city?random()*40-28:random()*64-11;
    const z=city?random()*51-29:random()*74-37;
    const roof=cover(x,-z);
    const ground=city?0:bankHeight(x,-z,true);
    const floor=Math.max(roof,ground)||(!city&&x>=3.5&&x<24.92?-.32:0);
    const seed=random(),rate=.716+random()*.467,len=.078+random()*.139;
    falls.push(x,0,z,x,1,z);
    cycle.push(seed,rate,len,floor,seed,rate,len,floor);
    if(roof<=ground+.16&&i%2===0){
      centres.push(x,z);
      osc.push(seed,rate,len,floor);
    }
  }
  const veil=new T.BufferGeometry();
  veil.setAttribute("position",new T.Float32BufferAttribute(falls,3));
  veil.setAttribute("drop",new T.Float32BufferAttribute(cycle,4));
  const ripples=new T.InstancedBufferGeometry();
  ripples.setIndex([0,1,2,0,2,3]);
  ripples.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  ripples.setAttribute("centre",new T.InstancedBufferAttribute(new Float32Array(centres),2));
  ripples.setAttribute("drop",new T.InstancedBufferAttribute(new Float32Array(osc),4));
  ripples.instanceCount=centres.length/2;
  const shelter=new T.Vector3(0,-5,0);
  const material=(vertex,fragment)=>new T.ShaderMaterial({
    uniforms:{time:uniforms.time,uLanterns:uniforms.uLanterns,shelter:{value:shelter}},
    vertexShader:common+vertex,fragmentShader:fragment,
    blending:T.AdditiveBlending,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  });
  const drops=new T.LineSegments(veil,material(streaks,"varying vec4 tint; void main(){gl_FragColor=tint;}"));
  const impacts=new T.Mesh(ripples,material(rings,ringColour));
  drops.frustumCulled=impacts.frustumCulled=false;
  const root=new T.Group();
  root.add(drops,impacts);scene.add(root);
  return {root,shelter};
}

export function rainScene(scene,area,model,uniforms,low,still){
  let roof,weather;
  return (hx,hn,umbrella)=>{
    const enabled=uniforms.rain.value>.5;
    if(enabled&&!roof)roof=roofHeight(model);
    // Close the parasol as the front edge of its canopy reaches an eave.
    const h=area==="garden"?bankHeight(hx,hn,true):0;
    const covered=enabled&&Math.max(roof(hx,hn),roof(hx+.58,hn),roof(hx-.58,hn),roof(hx,hn+.58),roof(hx,hn-.58))>h+1.54;
    if(enabled&&!still&&!weather)weather=shower(scene,area,roof,uniforms,low);
    if(weather){
      weather.root.visible=enabled;
      weather.shelter.set(hx,umbrella&&!covered?h+2.36:-5,-hn);
    }
    return enabled&&!covered;
  };
}
