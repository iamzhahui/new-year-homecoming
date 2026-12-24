import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { fairLights } from "./pitch.mjs";
import { sunlight,clamp } from "./daylight.mjs";

export function randomSeed(seed) {
  let n=seed;
  return () => {
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}

// Four independent octaves in one repeatable texture. Grain stays glued to the
// object on moving puppets and cups, unlike a screen-space noise overlay.
function grainTexture() {
  const size=256, values=new Uint8Array(size*size*4);
  const random=randomSeed(106);
  for (let channel=0;channel<4;channel++) {
    const n=[8,32,96,256][channel];
    const cells=Float32Array.from({length:n*n},()=>random());
    const get=(x,y)=>cells[(x%n)+(y%n)*n];
    for (let i=0;i<size*size;i++) {
      const u=i%size*n/size, v=Math.floor(i/size)*n/size;
      const x=Math.floor(u), y=Math.floor(v);
      const f=(u-x)**2*(3-2*(u-x)), g=(v-y)**2*(3-2*(v-y));
      const a=get(x,y)*(1-f)+get(x+1,y)*f;
      const b=get(x,y+1)*(1-f)+get(x+1,y+1)*f;
      values[i*4+channel]=Math.round(255*(a*(1-g)+b*g));
    }
  }
  const tex=new T.DataTexture(values,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

// Tileable clusters with alternating leaves. Seen from above, individual
// leaf veins break up the broad shadow volumes behind the moving branchlets.
function canopyTexture(){
  const canvas=document.createElement("canvas");
  const size=512;
  canvas.width=canvas.height=size;
  const c=canvas.getContext("2d"),random=randomSeed(5135);
  c.fillStyle="#404040";c.fillRect(0,0,size,size);
  const blade=new Path2D("M0 0Q5 -4.2 14 -.6Q6 5 0 0");
  for(let i=0;i<914;i++){
    const x=random()*size,y=random()*size,angle=random()*Math.PI*2;
    const length=16+random()*25,base=62+random()*118;
    for(let j=0;j<10;j++){
      const t=j/10;
      const px=x+Math.cos(angle)*length*t,py=y+Math.sin(angle)*length*t;
      const a=angle+(j%2===0?1:-1)*(.28+random()*.956);
      const s=.466+random()*.536;
      const value=Math.round(base+random()*43+t*23);
      const u=(px+size)%size,v=(py+size)%size;
      const paint=(cx,cy)=>{
        c.save();c.translate(cx,cy);c.rotate(a);c.scale(s,s);
        c.fillStyle=`rgb(${value},${value},${value})`;
        c.fill(blade);
        c.strokeStyle="rgba(242,255,192,.4)";c.lineWidth=.66;
        c.beginPath();c.moveTo(1,0);c.lineTo(11,-.42);c.stroke();
        c.restore();
      };
      paint(u,v);
      if(u<16||u>size-16)paint(u+(u<16?size:-size),v);
      if(v<16||v>size-16)paint(u,v+(v<16?size:-size));
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

// One small world-space irradiance field replaces a point light per lantern.
// RGB stores three height bands; alpha is the player's illuminated riverbank.
function lanternField(area){
  const w=256,h=384,scale=4;
  const values=new Uint8Array(w*h*4);
  const tex=new T.DataTexture(values,w,h);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  function spill(x,n,r,channel,strength){
    const X=w/2+x*scale,Y=h/2+n*scale,R=r*scale;
    for(let j=Math.max(0,Math.floor(Y-R));j<=Math.min(h-1,Y+R);j++){
      for(let i=Math.max(0,Math.floor(X-R));i<=Math.min(w-1,X+R);i++){
        const d=((i+.5-X)**2+(j+.5-Y)**2)/(R*R);
        if(d>1)continue;
        const index=4*(j*w+i)+channel;
        values[index]=Math.min(255,Math.round(values[index]+strength*255*(1-d)**2/(1+4*d)));
      }
    }
  }
  if(area==="main"){
    for(const sign of [-1,1]){
      for(const n of [-17.79,-11.48,-4.47,2.296]){
        spill(sign*3.736,n,2.81,0,1.14);
      }
      for(const n of [-15.1,-8,-.9]){
        for(const j of [-1,1])spill(sign*4.049,n+2.408*j,3.117,1,.823);
        spill(sign*6.22,n,4.08,1,.685);
        for(let i=-2;i<=2;i++)spill(sign*4.022,n+i*1.418,2.09,2,.647);
      }
      for(const x of [2.69,4.71,5.93])spill(sign*x,7.09,3.89,2,.79);
      for(const n of [-14,-7.43,-2.12,2.486])spill(sign*1.63,n,4.53,2,.48);
      spill(5.48*sign,10.2,4.41,1,.66);
    }
    spill(0,8.316,3.88,1,.594);
    for(const [x,n,h] of fairLights){
      spill(x,n,3.84,h>3?2:1,h<2.5?1.18:.711);
      spill(x,n,3.96,0,h<2.5?.646:.231);
      if(h>=3)spill(x,n,4.686,1,.20);
    }
    for(const s of [-1,0,1]){
      spill(-18.3+s*1.359,s?19.513:21.08,3.9,0,.991);
    }
    for(const s of [-1,1]){
      spill(s*4.774,22.386,5.423,1,.834);
      spill(s*4.774,21.96,3.123,0,.771);
      spill(s*8.091,12.893,3.34,1,.616);
      for(const x of [1.81,3.899,5.831])spill(s*x,14.237,3.33,1,.751);
      for(const y of [14.044,16.063,18.169,20.188])spill(s*9.582,y,3.84,1,.816);
      for(const x of [1.697,7.851])spill(s*x,20.177,3.451,1,.929);
      for(const n of [15.576,18.826])for(const x of [1.74,5.85])spill(s*x,n,4.723,2,.991);
    }
  }else if(area==="garden"){
    for(const s of [-1,1]){
      for(const x of [6.78,14.12,21.46]){
        for(const i of [-1,1])spill(x+2.57*i,19.14*s,3.826,1,.811);
      }
      // The upper band is reserved for the bridge lamps and the maker's sign.
      for(const x of [2.012,8.071,14.12,20.17,26.22])spill(x,20.494*s,5.717,2,1.307);
      for(const y of [2.194,3.579,6.679,9.789]){
        spill(28.52,y*s,3.41,1,.627);
        spill(28.45,y*s,3.683,0,.772);
      }
      spill(-8.18,2.239*s,3.13,1,1.27);
      spill(-8.18,2.239*s,2.31,0,.974);
      spill(-3.21,2.4*s,3.7,1,.79);
      for(let i=0;i<3;i++)spill(3.033,(14.18+i*7.24)*s,3.42,1,1.18);
      for(let i=0;i<11;i++)spill(4.2+i*1.968,38.1*s,3.18,1,.918);
    }
    for(let i=0;i<11;i++)spill(26.72,i*6.42-27.09,6.19,1,1.019);
    for(const [x,n] of [[-.32,6.41],[-1.36,5.97],[2.57,-3.87],[-4.99,-7.87]]){
      spill(x,n,3.566,1,.864);
    }
    spill(-5.29,.09,4.26,2,.76);
  }
  tex.needsUpdate=true;
  function ignite(rows,mask){
    for(let i=3;i<values.length;i+=4)values[i]=0;
    for(let k=0;k<rows.length;k++){
      if(!(mask&1<<k))continue;
      const [x,y,a,b]=rows[k];
      for(let j=0;j<=8;j++){
        const u=j/8;
        spill(x*(1-u)+a*u,y*(1-u)+b*u,3.13,3,.429);
      }
    }
    tex.needsUpdate=true;
  }
  return {tex,ignite};
}

const skyVertex=`
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=gl_Position.w;
  }
`;

const skyFragment=`
  uniform sampler2D uNoise;
  uniform vec3 horizon,zenith,sun;
  uniform float day,warm,time,rain;
  varying vec3 direction;
  float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.11369,.13787,.12271));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  void main(){
    vec3 d=normalize(direction);
    float y=max(0.,d.y);
    float height=pow(max(.001,y),.68);
    vec3 col=mix(horizon,zenith,smoothstep(.01,.94,height));
    float s=clamp(dot(d,sun),0.,1.);
    col+=(1.-rain)*vec3(1.,.49,.19)*(day+.07)*(.22*pow(s,9.)+1.5*pow(s,330.));
    vec2 uv=d.xz/(.14+y)*.19+vec2(.00045*time,.18);
    vec4 n=texture2D(uNoise,uv);
    float clouds=smoothstep(.39,.81,n.r*.54+n.g*.31+n.b*.15);
    col=mix(col,mix(vec3(.027,.052,.137),vec3(1.,.866,.744),day),clouds*.38);
    vec2 cell=uv*336.;
    float stars=smoothstep(.992,.9999,hash(floor(cell)))*(1.-smoothstep(.02,.20,length(fract(cell)-.5)));
    col+=vec3(.75,.84,1.)*stars*(1.-day)*smoothstep(.16,.61,y);
    vec3 moon=normalize(vec3(-.29,.65,-1.));
    float r=length(d-moon);
    col+=(1.-day)*vec3(1.,.87,.65)*(.038/(.07+r*7.)+1.9*(1.-smoothstep(.031,.033,r)));
    vec3 overcast=mix(vec3(.043,.062,.104),vec3(.127,.158,.192),n.r+.16*clouds);
    col=mix(col,overcast*(1.34-height*.88),rain);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const floorVertex=`
  uniform mat4 textureMatrix;
  varying vec4 mirrorUV;
  varying vec3 world;
  void main(){
    mirrorUV=textureMatrix*vec4(position,1.);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;

const floorFragment=`
  uniform sampler2D tDiffuse,uNoise,uLanterns;
  uniform float day,warm,time,river,hasMirror,rain;
  uniform vec3 horizon;
  varying vec4 mirrorUV;
  varying vec3 world;
  float hash(vec2 p) {
    vec3 t=fract(p.xyx*vec3(.1031,.1431,.0973));
    t+=dot(t,t.yzx+33.33);
    return fract((t.x+t.y)*t.z);
  }
  void main(){
    vec2 p=world.xz;
    vec4 lamps=texture2D(uLanterns,p/vec2(64.,-96.)+.5);
    float dist=distance(cameraPosition,world);
    vec4 pattern=texture2D(uNoise,p*.166);
    vec4 grain=texture2D(uNoise,p*.947+pattern.rg*.032);
    float flecks=grain.a*.49+grain.g*.34+grain.b*.17;
    vec2 uv=mirrorUV.xy/mirrorUV.w;
    vec2 ripple=(pattern.bg-.5)*.016+(grain.ba-.5)*.012;
    float wet=0.;
    vec3 base=vec3(0.);
    if (river<.5){
      // Half-bond stone setts with recessed joints, worn arrises, dry edges
      // and irregular pooling. Random marks vary by unit, not by pixel.
      vec2 tiles=p*vec2(1.16,2.47);
      tiles.x+=mod(floor(tiles.y),2.)*.5;
      tiles+=.018*(pattern.bg-.5)+.009*(grain.gb-.5);
      float variation=hash(floor(tiles));
      vec2 local=fract(tiles);
      vec2 edges=min(local,1.-local)*vec2(1.,.466);
      float seam=min(edges.x,edges.y);
      float aa=min(.094,.6*fwidth(seam)+.001);
      float joint=smoothstep(.005-aa,.012+aa,seam);
      float bevel=smoothstep(.002,.012+aa,seam)*(1.-smoothstep(.013,.027+aa,seam));
      float relief=1.+bevel*(local.y>.5?.28:-.24);
      float fleck=.43*pattern.r+.18*pattern.g+.13*grain.r+.13*pattern.b+.13*flecks;
      float puddles=smoothstep(.37,.59,fleck+.09*variation);
      float brightness=(.50+.58*variation)*(.6+.72*flecks)*mix(.30,1.,joint)*relief;
      vec3 dry=mix(vec3(.067,.068,.092),vec3(.23,.246,.25),day);
      base=dry*brightness*vec3(1.+.16*variation,.98,1.08-.2*variation);
      base*=mix(1.,.64,puddles);
      float lane=1.-smoothstep(2.96,5.19,abs(p.x));
      float glow=1./(1.+1.7*pow(abs(abs(p.x)-3.73),2.)+1.6*pow(abs(mod(p.y+1.37,7.1)-3.55),2.));
      base+=vec3(.97,.34,.089)*glow*(1.-.89*day)*.66;
      base*=.65+.35*lane;
      base+=vec3(.21,.074,.012)*(lamps.r+.13*lamps.g)*(1.-day*.85);
      ripple+=bevel*(local-.5)*.021;
      ripple*=mix(1.4,.41,puddles);
      float grazing=pow(1.-abs(normalize(cameraPosition-world).y),2.);
      wet=(.041+.21*puddles+.158*grazing)*(.66+.34*joint);
      wet+=rain*(.072+.119*puddles)*(.33+.67*joint);
      wet*=1.-smoothstep(19.,49.,dist);
    }else{
      vec4 flow=texture2D(uNoise,p*vec2(.118,.282)+vec2(.011,.007)*time);
      ripple=(flow.gb-.5)*.023+(pattern.rg-.5)*.018;
      base=mix(vec3(.009,.049,.078),vec3(.058,.198,.184),day);
      base+=.09*smoothstep(.65,.91,flow.g)*flow.b;
      base+=vec3(.57,.126,.026)*lamps.a*(flow.b+.19);
      wet=.55;
    }
    if(rain>.5){
      vec2 jitter=texture2D(uNoise,p*.46+vec2(.043,-.071)*time).gb-.5;
      ripple+=jitter*.009;
      base*=.83;
    }
    uv+=ripple*min(1.,6./dist);
    vec2 blur=vec2(.0017,.0035)*(1.34-wet);
    vec3 reflection=texture2D(tDiffuse,uv).rgb*.42;
    reflection+=texture2D(tDiffuse,uv+blur).rgb*.145;
    reflection+=texture2D(tDiffuse,uv-blur).rgb*.145;
    reflection+=texture2D(tDiffuse,uv+vec2(-blur.x,blur.y)).rgb*.145;
    reflection+=texture2D(tDiffuse,uv+vec2(blur.x,-blur.y)).rgb*.145;
    vec3 col=mix(base,mix(horizon*.33,min(reflection,vec3(4.)),hasMirror),wet);
    col*=vec3(1.+warm*.32,1.+warm*.04,1.-warm*.12);
    col=mix(col,horizon,1.-exp(-.00059*dist*dist));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function addMirror(scene,area,uniforms,low){
  const river=area==="garden";
  if (area==="grove")return null;
  const width=low?224:512;
  const shader={
    name:"ChengduWetStone",
    uniforms:{...Reflector.ReflectorShader.uniforms},
    vertexShader:floorVertex,fragmentShader:floorFragment,
  };
  const plane=new Reflector(new T.PlaneGeometry(river?57:114,river?104:114),
    {textureWidth:width,textureHeight:width,shader,multisample:0,clipBias:.001});
  Object.assign(plane.material.uniforms,uniforms,{river:{value:+river},hasMirror:{value:1}});
  plane.rotation.x=-Math.PI/2;
  plane.position.set(river?32:0,river?-.32:0,0);
  plane.renderOrder=2;
  const reflection=plane.onBeforeRender;
  let last=-1e4;
  plane.onBeforeRender=function(renderer,world,camera){
    const now=performance.now();
    if(now-last<(low?175:56)&&!this.forceUpdate)return;
    last=now;
    reflection.call(this,renderer,world,camera);
  };
  if(!river){
    const shadow=new T.Mesh(new T.PlaneGeometry(40,52),new T.ShadowMaterial({color:0x15132b,opacity:.39}));
    shadow.position.set(-7.5,.005,-4);
    shadow.rotation.x=-Math.PI/2;
    shadow.receiveShadow=true;
    scene.add(shadow);
  }
  scene.add(plane);
  return plane;
}

const finishes=["Wood","Tile","Brass","Stone","Silk","China","Paper","Light","Skin","Leaf","Fur","Cotton","Ink","Pearl","Pool","Crown","Parasol"];
const surfaceFragment=`
  varying vec3 cdPlace,cdObject;
  uniform sampler2D uNoise,uLanterns,uLeaves;
  uniform float day,lamp,festival,kind,market,time;
`;
const weathering=`
  vec3 cdNormal=abs(normalize(cross(dFdx(cdObject),dFdy(cdObject))));
  vec2 st=cdNormal.y>.59?cdObject.xz:(cdNormal.x>.59?cdObject.zy:cdObject.xy);
  vec4 g=texture2D(uNoise,st*.68);
  float wear=.96+(g.b-.5)*.137+(g.w-.5)*.153;
  if(kind<.5){
    vec4 cut=texture2D(uNoise,st*vec2(.34,1.42)+.042*g.rg);
    float grain=sin(17.*cut.r+6.2*cut.g+st.y*89.);
    wear*=.83+cut.g*.23+.07*grain+.107*(cut.w-.5);
  }else if(kind<1.5){
    wear*=.77+.34*g.r+.18*g.g;
  }else if(kind>2.5&&kind<3.5){
    wear*=.66+.44*g.r+.19*g.g;
  }else if(kind>8.5&&kind<9.5){
    vec4 leaves=texture2D(uNoise,cdObject.xy*.349+cdObject.z*.18+.012*g.rg);
    float canopy=.51*leaves.g+.23*leaves.b+.26*leaves.r;
    wear*=.81+.55*smoothstep(.298,.682,canopy)+.17*(leaves.a-.5);
    diffuseColor.g*=1.03+.09*leaves.g;
  }else if(kind>9.5&&kind<10.5){
    vec2 slope=st*vec2(5.,1.83)+g.rb*.041;
    wear*=.794+.373*texture2D(uNoise,slope).g;
  }else if(kind>10.5&&kind<11.5){
    wear*=.964+.072*g.a;
  }else if(kind>14.5&&kind<15.5){
    // Mottling on the crown is continuous across the low-frequency hull.
    vec2 terrain=cdPlace.xz*.137+cdPlace.y*vec2(.043,.102);
    vec4 branch=texture2D(uNoise,terrain+.038*g.rr);
    vec4 lobe=texture2D(uNoise,terrain*.66+branch.g*.024);
    float flecks=texture2D(uLeaves,st*.231+branch.r*.019).r;
    float shade=branch.g*.31+branch.b*.13+lobe.r*.26+.30*flecks;
    if(shade<.314)discard;
    wear*=.39+1.373*smoothstep(.29,.769,shade)+.944*(flecks-.539);
    diffuseColor.rgb*=mix(vec3(.648,.84,.693),vec3(1.53,1.24,.81),shade);
  }
  diffuseColor.rgb*=wear;
  float up=smoothstep(-.16,1.6,cdPlace.y);
  diffuseColor.rgb*=.74+.26*up;
  float stage=1.-smoothstep(1.0,6.9,length(vec2(cdPlace.x,cdPlace.z+8.2)));
  float laneGlow=(1.-smoothstep(.1,3.8,abs(abs(cdPlace.x)-4.26)))*(1.-smoothstep(3.,7.,cdPlace.y));
  float nearLight=(laneGlow*.45+stage*.71)*market;
  vec3 warmLight=vec3(1.,.54,.25)*nearLight*(.105+.68*lamp);
  vec4 field=texture2D(uLanterns,cdPlace.xz/vec2(64.,-96.)+.5);
  float middle=smoothstep(.27,2.38,cdPlace.y);
  float high=smoothstep(2.83,4.96,cdPlace.y);
  float bounce=mix(mix(field.r,field.g,middle),field.b,high);
  bounce*=1.-smoothstep(5.88,9.73,cdPlace.y);
  vec3 lantern=(.073+lamp*.99)*bounce*vec3(1.36,.586,.199);
  if(market>.5&&kind>2.5&&kind<3.5&&cdPlace.x< -10.8&&cdPlace.z> -12.88){
    float veil=texture2D(uNoise,st*.228+vec2(.123,.045)).g;
    lantern+=vec3(.17,.146,.149)*(.36+.82*veil);
  }
  lantern+=field.a*vec3(2.12,.68,.158)*(1.-high);
  totalEmissiveRadiance+=(warmLight+lantern)*diffuseColor.rgb;
  float rim=1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.);
  if(kind>10.5&&kind<11.5){
    float closeup=1.-smoothstep(3.45,7.35,length(vViewPosition));
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.46,.276,.157)*lamp*closeup*(1.-.58*rim);
  }
  if(kind>15.5){
    // Translucent oiled paper catches the warm canopy of lanterns on both sides.
    float fold=.82+.27*abs(normalize(vNormal).z);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.728,.661,.594)*fold;
  }
  if(kind>13.5&&kind<14.5){
    // Low-amplitude overlapping rings on the tower garden's still water.
    vec2 p=cdPlace.xz-vec2(6.77,-3.439);
    vec2 uv=p*vec2(.114,.356);
    vec4 tiny=texture2D(uNoise,uv+vec2(.012*time,.006*time));
    vec4 wave=texture2D(uNoise,uv+tiny.g*.037-vec2(.006*time,.018*time));
    float r=length(p+vec2(-.322,.783));
    float radius=mod(time*.49,1.97);
    float circles=sin(42.*r-time*9.)*exp(-8.*abs(r-radius))*smoothstep(.0,.28,radius)*(1.-smoothstep(1.41,1.96,radius));
    float spark=smoothstep(.646,.891,.47*wave.g+.39*tiny.g+.195*wave.b+.126*circles);
    float wash=smoothstep(.074,.874,.746*wave.r+.298*tiny.r+circles*.084);
    totalEmissiveRadiance+=vec3(.18,.482,.396)*(.061*wash+.276*rim*rim)+vec3(1.,.91,.74)*spark*.234;
    float depth=length(p/vec2(2.03,2.881));
    diffuseColor.rgb*=.443+.503*wash+.284*smoothstep(.491,.916,depth);
  }
  if(kind>5.5&&kind<7.5) {
    float redPaper=step(6.5,kind);
    float brightness=mix(.091+1.048*lamp,.49+1.82*lamp,redPaper);
    totalEmissiveRadiance+=diffuseColor.rgb*brightness*(1.07-.52*rim)*(.99+festival*.31);
    totalEmissiveRadiance+=vec3(1.,.19,.036)*redPaper*(.09+.32*lamp)*pow(1.-rim,3.);
    diffuseColor.rgb*=.54;
  }else if(kind>1.5&&kind<2.5){
    totalEmissiveRadiance+=diffuseColor.rgb*(.19+.17*lamp+.31*rim);
  }else if(kind>8.5&&kind<11.5){
    totalEmissiveRadiance+=diffuseColor.rgb*(.068+.18*lamp+.222*pow(rim,2.));
  }
`;

function makeFinish(tag,uniforms){
  const mat=new T.MeshStandardMaterial({
    name:tag,vertexColors:true,side:T.DoubleSide,
    roughness:({Brass:.34,Tile:.59,China:.22,Pool:.53,Pearl:.18,Skin:.64,Silk:.58,Ink:.39})[tag]??.81,
    metalness:tag==="Brass"?.4:tag==="Pearl"?.18:0
  });
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{kind:{value:finishes.indexOf(tag)}});
    shader.vertexShader="varying vec3 cdPlace,cdObject;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",`
        cdObject=position*length(modelMatrix[0].xyz);
        cdPlace=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>
      `);
    shader.fragmentShader=surfaceFragment+shader.fragmentShader.replace(
      "#include <color_fragment>","#include <color_fragment>\n"+weathering);
  };
  mat.customProgramCacheKey=()=>"cd-surface-v1";
  return mat;
}

export function season(scene,area,low,still,clockOffset=0){
  const field=lanternField(area);
  const uniforms={
    uLanterns:{value:field.tex},rain:{value:0},day:{value:1},lamp:{value:0},warm:{value:0},time:{value:0},festival:{value:0},
    market:{value:area==="main"?1:0},uNoise:{value:grainTexture()},uLeaves:{value:area==="main"?null:canopyTexture()},
    horizon:{value:new T.Color()},zenith:{value:new T.Color()},sun:{value:new T.Vector3()},
  };
  const sky=new T.Mesh(new T.SphereGeometry(1,44,22),new T.ShaderMaterial({
    side:T.BackSide,uniforms,vertexShader:skyVertex,fragmentShader:skyFragment,depthWrite:false,
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-100;
  const sun=new T.DirectionalLight(), ambient=new T.HemisphereLight(), back=new T.DirectionalLight();
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(low?1024:2048);
  const extent=area==="grove"?26:area==="main"?31:21;
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:112});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00025;
  sun.shadow.normalBias=.031;
  sun.shadow.radius=2.1;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  scene.fog=new T.FogExp2(0xa8c0cb,.024);
  scene.add(sky,sun,ambient,back);
  const stageLamp=new T.PointLight(0xffbd7a,0,9.2,1.7);
  stageLamp.position.set(1.21,4.21,-6.85);
  if(area==="main")scene.add(stageLamp);
  const service=new T.PointLight(0xffce92,0,5.83,1.7);
  if(area!=="grove"){
    if(area==="main")service.position.set(-6.18,2.627,.814);
    else service.position.set(-4.974,2.563,.475);
    scene.add(service);
  }
  const mirror=addMirror(scene,area,uniforms,low);
  const finishesByTag=new Map();
  function dress(root,dynamic=false){
    const old=new Set();
    root.traverse(o=>{
      if(!o.isMesh)return;
      const tag=o.name.split("__").at(-1);
      if(!finishes.includes(tag))return;
      const litMast=o.name.startsWith("Skyline_Broadcast")&&(tag==="Light"||tag==="Paper");
      const key=litMast?"mast"+tag:tag;
      if(!finishesByTag.has(key)){
        const mat=makeFinish(tag,uniforms);
        if(litMast)mat.fog=false;
        finishesByTag.set(key,mat);
      }
      if(o.material!==finishesByTag.get(key))old.add(o.material);
      o.material=finishesByTag.get(key);
      const landscape=o.name.startsWith("Skyline");
      o.castShadow=!dynamic&&!landscape&&tag!=="Light"&&tag!=="Paper";
      o.receiveShadow=!landscape;
      o.geometry.computeBoundingSphere();
    });
    old.forEach(m=>m.dispose());
  }
  function refresh(mode){
    const info=sunlight(Date.now()+clockOffset,mode,area);
    const {dayMix:d,lamp:l,gold:g,azimuth:az,altitude:h}=info;
    uniforms.day.value=d;
    uniforms.rain.value=Number(info.shower);
    uniforms.lamp.value=l;
    uniforms.warm.value=g;
    uniforms.zenith.value.setHex(0x0d193f).lerp(new T.Color(0x6da5c6),d).lerp(new T.Color(0x667fa3),g*.56);
    uniforms.horizon.value.setHex(0x32426b).lerp(new T.Color(0xd8d9cf),d).lerp(new T.Color(0xffc08a),g*.71);
    if(info.shower)uniforms.horizon.value.setHex(0x576886);
    scene.fog.color.copy(uniforms.horizon.value);
    scene.fog.density=info.shower?.033:area==="grove"?.025:.022;
    ambient.color.setHex(0x94bcfb).lerp(new T.Color(0xfff4dc),d);
    ambient.groundColor.setHex(0x756390).lerp(new T.Color(area==="grove"?0x99aa76:0xc8a28c),d);
    ambient.intensity=.67+1.36*d;
    const el=Math.max(.37,h*Math.PI/180);
    uniforms.sun.value.set(Math.cos(el)*Math.sin(az),Math.sin(el),-Math.cos(el)*Math.cos(az));
    sun.position.copy(uniforms.sun.value).multiplyScalar(51);
    sun.color.setHex(0x9dbaff).lerp(new T.Color(0xffead5),d).lerp(new T.Color(0xffba76),g*.8);
    sun.intensity=info.shower?.311:.87+d*1.58+g*.78;
    back.position.set(-6,6,-14);
    back.intensity=.52+.27*l;
    back.color.setHex(0x9bb8f9).lerp(new T.Color(0xffeee1),d);
    stageLamp.intensity=5.3+12*l;
    service.intensity=4.92+6.75*l;
    sun.shadow.needsUpdate=true;
    if(mirror)mirror.forceUpdate=true;
    return info;
  }
  const warmKey=new T.Color(0xffbd7a);
  const turnColors=[0x8fe3ff,0x98ffd2,0xe8adff,0xff9667].map(v=>new T.Color(v));
  function frame(seconds,festival,action={}){
    uniforms.time.value=still?0:seconds;
    if(area==="main"){
      const visible=action.id==="5";
      const open=visible&&!still?Math.sin(Math.PI*clamp(action.turn||0)):0;
      const k=action.count%4||0;
      stageLamp.position.x=1.21-open*1.86;
      stageLamp.color.copy(warmKey).lerp(turnColors[k],open*.813);
      stageLamp.intensity=5.3+12*uniforms.lamp.value+open*5.14;
    }
    uniforms.festival.value+=(Number(festival)-uniforms.festival.value)*(still?1:.045);
  }
  function dispose(){
    sun.shadow.dispose();
    mirror?.dispose();
    uniforms.uNoise.value.dispose();uniforms.uLeaves.value?.dispose();field.tex.dispose();
    finishesByTag.forEach(m=>m.dispose());
  }
  return {dress,refresh,frame,uniforms,ignite:field.ignite,dispose,shadowPending:()=>sun.shadow.needsUpdate};
}
