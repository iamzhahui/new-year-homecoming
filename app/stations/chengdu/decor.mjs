import * as T from "three";
import { randomSeed } from "./environment.mjs";
import { blank,lettering,paperCut,sugarCanvas,brocade } from "./art.mjs";
import { fairLights } from "./pitch.mjs";
import { prints } from "./experience.mjs";
import { degree } from "./navigation.mjs";

const {PI,sin,cos}=Math;
const half=PI/2;
export function texture(canvas){
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function imprint(parent,canvas,x,y,h,yaw,w,d,flat=false){
  const obj=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    transparent:true,alphaTest:.047,side:T.DoubleSide,map:texture(canvas),depthWrite:false,toneMapped:false,
  }));
  obj.position.set(x,h,-y);
  obj.rotation.set(flat?-half:0,yaw*degree,0,"YXZ");
  parent.add(obj);
  return obj;
}

function banner(word,fill){
  const canvas=blank(210,600),c=canvas.getContext("2d");
  const gradient=c.createLinearGradient(0,0,207,600);
  gradient.addColorStop(0,fill);gradient.addColorStop(1,"#451e1b");
  c.fillStyle=gradient;c.fillRect(0,0,210,600);
  c.save();c.globalCompositeOperation="destination-out";
  c.beginPath();c.moveTo(0,600);c.lineTo(105,523);c.lineTo(210,600);c.fill();c.restore();
  c.strokeStyle="#e7b461";c.lineWidth=6;
  c.beginPath();c.moveTo(10,577);c.lineTo(10,16);c.lineTo(200,16);c.lineTo(200,577);c.lineTo(105,505);c.closePath();c.stroke();
  c.drawImage(lettering(word,180,420,"#ffda93",true),17,49);
  return canvas;
}
function brushPanel(name,color){
  const canvas=blank(360,500),c=canvas.getContext("2d");
  c.fillStyle=color;c.fillRect(0,0,360,500);
  c.lineWidth=8;c.strokeStyle="#ffcf83";c.strokeRect(14,12,332,476);c.lineWidth=2;c.strokeRect(24,25,312,448);
  c.drawImage(lettering(name,303,335),28,92);
  return canvas;
}

export function signage(scene,id,still){
  const flags=[],stamps=[];
  const sign=(value,x,y,h,angle,w,d,col)=>imprint(scene,lettering(value,800,Math.round(800*d/w),col),x,y,h,angle,w,d);
  if(id==="main"){
    sign("武侯庙会",-18.3,23.985,3.883,0,2.55,.66);
    sign("红墙竹径",-9.705,4.817,3.667,90,1.371,.361);
    sign("投壶院",-9.705,17.116,3.667,90,1.371,.361);
    sign("锦里灯街",-10.85,4.817,3.667,-90,1.371,.361);
    sign("织锦院",-10.85,17.116,3.667,-90,1.371,.361);
    sign("西院投壶",-22.935,12.064,3.667,0,1.371,.361);
    sign("蜀锦织坊",-4.774,19.789,3.248,0,1.93,.462);
    sign("锦鲤花灯",4.774,19.789,3.248,0,1.93,.462);
    for(const side of [-1,1]){
      sign("织锦院",8.091*side,12.901,3.667,0,1.297,.343);
      imprint(scene,brocade(side>0?1:0),8.417*side,2.683,1.944,180,1.823,1.823);
    }
    sign("锦官戏台",0,6.941,5.04,0,2.69,.66);
    sign("锦里迎春",0,-17.874,4.407,180,2.83,.656);
    for(const side of [-1,1]){
      const shops=side<0?["年早铺","梅记糖画","围炉小院"]:["竹林接驳","写笺斋","望江渡"];
      [-15.1,-8,-.9].forEach((n,i)=>{
        const lines=side<0?[["一笼春意暖","几案早茶香"],["一勺牵锦鲤","两手画新春"],["满桌人团聚","一锅春意浓"]]:
          [["林间寻竹影","栈上看春晖"],["笔下留春色","窗前送吉祥"],["一江春水碧","两岸晚灯红"]];
        for(const j of [-1,1]){
          imprint(scene,lettering(lines[i][+(j>0)],134,940,"#ffde87",true),
            side*4.702,n-side*j*2.077,1.591,-side*90,.216,1.852);
        }
        sign(shops[i],side*4.347,n,3.08,-side*90,1.982,.467);
        const flag=new T.Group();
        const cloth=banner([["早","糖","锅"],["竹","喜","茶"]][+(side>0)][i],(i===1)===(side===1)?"#145351":"#ac271a");
        const x=3.587*side,y=n+(side>0?1.544:-1.715);
        const rod=new T.Mesh(new T.CylinderGeometry(.033,.033,1.945,9),new T.MeshStandardMaterial({color:0x8b5c34}));
        rod.rotation.z=half;rod.position.set(3.888*side,3.151,-y);scene.add(rod);
        imprint(flag,cloth,0,0,-.664,0,.548,1.31);
        flag.position.set(x,3.138,-y);scene.add(flag);flags.push(flag);
      });
    }
    for(const [i,p] of prints.entries()){
      const root=new T.Group();
      const [x,n]=p.lamp;
      root.position.set(x,0,-n);root.rotation.y=-p.yaw*degree;
      const lamp=new T.Mesh(new T.CylinderGeometry(.263,.223,.735,8),new T.MeshBasicMaterial({color:0xfb962a}));
      lamp.position.y=1.422;root.add(lamp);
      for(const [r,h,y] of [[.063,1.08,.54],[.21,.112,.056],[.294,.079,1.035],[.302,.08,1.819],[.128,.093,1.887]]){
        const m=new T.Mesh(new T.CylinderGeometry(r,r,h,8),new T.MeshStandardMaterial({color:0x672f1d}));
        m.position.y=y;root.add(m);
      }
      imprint(root,brushPanel(p.mark,["#9a2423","#294e3f","#86302c"][i]),0,-.273,1.426,0,.427,.624);
      stamps.push({root,id:p.id});scene.add(root);
    }
  }else if(id==="garden"){
    sign("听春茶社",-3.066,0,3.326,90,1.92,.393);
    sign("锦里灯街",-2.427,-10.914,3.285,180,2.216,.464);
    sign("飞花令",-1.708,7.18,.973,69.27,1.048,.389,"#673326");
    sign("白鹭灯坊",28.614,0,3.737,-90,3.69,.428);
    sign("崇丽阁",-4.53,15.16,5.774,0,2.1,.737);
  }else{
    for(const [side,y,v] of [[-1,-9.9,"太阳产房"],[1,9.79,"星星产房"],[1,1.746,"熊猫塔"]]){
      sign(v,side*3.307,y,1.85,-90*side,1.232,.349,"#274330");
    }
    sign("南大门",0,-17.39,3.473,180,2.03,.531);
    sign("竹林深处",0,17.389,3.473,0,2.625,.54);
  }
  let paper,sugar;
  function update(book){
    if(id!=="main")return;
    for(const stamp of stamps)stamp.root.visible=book.hunt&&!book.prints.includes(stamp.id);
    if(book.done.includes("1")||book.done.includes("2")){
      if(!paper)paper=imprint(scene,paperCut(book),4.424,-6.58,1.974,-90,.953,.953);
      else{
        paper.material.map.image=paperCut(book);
        paper.material.map.needsUpdate=true;
      }
    }
    if(book.done.includes("6")){
      if(!sugar)sugar=imprint(scene,sugarCanvas(book.pattern),-4.675,-8,1.117,90,1.155,.89,true);
      else{sugar.material.map.image=sugarCanvas(book.pattern);sugar.material.map.needsUpdate=true;}
    }
  }
  function frame(t,action){
    if(sugar)sugar.visible=action.id!=="6"||action.display;
    if(still)return;
    for(const [i,flag] of flags.entries()){
      flag.rotation.set(.06*sin(t*1.61+i),.064*cos(t*.966+i),.047*sin(t*1.978+.4*i));
    }
  }
  return {update,frame};
}

// Fine leaf silhouettes sit on the individual Blender crowns, with the same
// centre, altitude and colour. Alpha cutout allows depth testing through gaps.
export function branchlets(scene,root,low,uniforms){
  const random=randomSeed(2408);
  const points=[],p=new T.Vector3(),normal=new T.Vector3(),col=new T.Color();
  root.updateMatrixWorld(true);
  for(const child of root.children){
    const crown=child.name.endsWith("__Crown");
    if(!crown&&!child.name.endsWith("__Leaf"))continue;
    if(!/^(Skyline_Trees|Skyline_Shelter|Skyline_EastGrove|Quay_Stairs|Bamboo_Wall|Thicket_|Panda_|Quay_North|Quay_South)/.test(child.name))continue;
    const {position,color}=child.geometry.attributes;
    const near=child.name.startsWith("Panda_");
    const edge=child.name.startsWith("Skyline_Shelter");
    const spacing=crown?(edge?low?6:2:low?26:8):low?41:14;
    for(let i=Math.floor(random()*spacing);i<position.count;i+=spacing){
      p.fromBufferAttribute(position,i).applyMatrix4(child.matrixWorld);
      if(p.y<.09||Math.hypot(p.x,p.z)>54)continue;
      normal.fromBufferAttribute(child.geometry.attributes.normal,i).normalize();
      if(p.y>3.04&&normal.y<-.49&&random()>.521)continue;
      const shrub=p.y<2.59;
      if(!shrub&&near)continue;
      if(shrub&&Math.abs(p.x)<3.5)continue;
      if(Math.abs(p.x)<9.815&&p.y<2.38&&(Math.abs(p.z-7)<1.37||Math.abs(p.z+13)<1.48))continue;
      const size=(.76+.463*random())*(crown?edge?1.492:1.927:shrub?.648:p.y>4.2?1.839:1.117);
      p.addScaledVector(normal,.143*size);
      col.fromBufferAttribute(color,i).multiplyScalar((crown?1.12:1.45)+.64*random());
      if(crown){col.r*=1.124;col.b*=.824;}
      if(col.g<col.r*.89)continue;
      points.push([p.x,p.y,p.z,size,col.clone()]);
    }
  }
  if(!points.length)return;
  const canvas=blank(256),ctx=canvas.getContext("2d");
  ctx.translate(128,128);
  ctx.lineCap="round";
  for(let j=0;j<11;j++){
    ctx.rotate(2.4);
    const length=74+random()*34;
    ctx.strokeStyle="#927854";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,3);ctx.stroke();
    for(let i=0;i<8;i++){
      ctx.save();
      ctx.translate(length*(1-i/9),0);
      ctx.rotate((i%2?-1:1)*(.27+random()*.944));
      const s=.46+random()*.693;
      ctx.scale(s,.5+.527*random());
      ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(12,-13,27,1);
      ctx.quadraticCurveTo(12,9,-1,0);
      const factor=Math.round(185+70*random());
      ctx.fillStyle="rgb("+factor+","+factor+","+(factor-11)+")";
      ctx.fill();ctx.restore();
    }
  }
  const material=new T.MeshStandardMaterial({map:texture(canvas),side:T.DoubleSide,
    roughness:.897,alphaTest:.356,alphaToCoverage:!low});
  material.onBeforeCompile=shader=>{
    shader.uniforms.cdTime=uniforms.time;
    shader.vertexShader="uniform float cdTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float sway=sin(cdTime*1.46+instanceMatrix[3].x*.612+instanceMatrix[3].y*.92);
      transformed.x+=sway*.052*position.y;
      transformed.z+=sway*.071*dot(position.xy,position.xy);
    `);
  };
  const sprays=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,points.length);
  sprays.receiveShadow=true;
  const obj=new T.Object3D();
  points.forEach(([x,y,z,size,tint],i)=>{
    obj.position.set(x,y,z);obj.scale.setScalar(size);
    obj.rotation.set(-1.38+random()*1.521,random()*2*PI,random()*2*PI,"YXZ");
    obj.updateMatrix();
    sprays.setMatrixAt(i,obj.matrix);
    sprays.setColorAt(i,tint);
  });
  scene.add(sprays);
}

function softTexture(){
  const dot=blank(128),g=dot.getContext("2d");
  const gradient=g.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,.97],[.16,.738],[.42,.348],[.68,.126],[1,0]]){
    gradient.addColorStop(t,"rgba(255,255,255,"+a+")");
  }
  g.fillStyle=gradient;g.fillRect(0,0,128,128);
  return texture(dot);
}

// A single draw per family. Billboards keep steam and lantern haloes soft
// without requiring a bloom buffer at full mobile screen resolution.
function veil(scene,pts,map,color,additive=false,fog=true){
  const n=pts.length;
  if(!n)return null;
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map,color,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,fog,
    blending:additive?T.AdditiveBlending:T.NormalBlending,
  }),n);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.renderOrder=6;
  scene.add(mesh);
  const m=new T.Object3D();
  return function update(camera,t,opacity,smoke=false){
    m.quaternion.copy(camera.quaternion);
    for(let i=0;i<n;i++){
      const [x,y,h,r]=pts[i];
      const progress=(t*.45+i*.381966)%1;
      const size=smoke?r*(.25+progress)*sin(PI*progress):r;
      m.position.set(x,h,-y);
      if(smoke){
        m.position.y+=progress*r*2;
        m.position.x+=progress*sin(i*4+progress*9)*r*.213;
        m.position.z+=progress*cos(i+progress*3)*r*.29;
      }else{
        m.translateZ(r*.168);
      }
      m.scale.set(size,smoke?size*1.45:size,1);
      m.updateMatrix();
      mesh.setMatrixAt(i,m.matrix);
    }
    mesh.material.opacity=opacity;
    mesh.instanceMatrix.needsUpdate=true;
  };
}

export function atmosphere(scene,area,low,still,uniforms){
  const random=randomSeed(6053);
  const glow=[],smoke=[],soft=softTexture();
  if(area==="main"){
    glow.push(...fairLights);
    for(let j=0;j<4;j++){
      for(let i=-5;i<=5;i++){
        const u=i/5.69;
        glow.push([4.36*u,[-14,-7.43,-2.12,2.486][j]+.236*u*(-1)**j,
          [4.22,4.51,4.98,5.275][j]+.815*u*u-.343,i%2?1.147:1.58]);
      }
    }
    for(const s of [-1,1]){
      for(const n of [-15.1,-8,-.9])for(const offset of [-2.408,2.408])glow.push([4.049*s,n+offset,2.494,1.926]);
      for(const n of [-17.79,-11.48,-4.47,2.296])glow.push([3.736*s,n,.832,1.899]);
      for(const x of [2.69,4.71,5.93])glow.push([x*s,7.07,4.024,2.36]);
    }
    for(const n of [15.576,18.826]){
      for(let j=-9;j<=9;j++)glow.push([.984*j,n,3.995+.625*(j*.1)**2,1.513]);
    }
    for(const s of [-1,1]){
      for(const j of [-1,1]){
        glow.push([s*4.774+j*3.077,20.177,2.616,2.07]);
        glow.push([s*8.091+j*1.412,12.895,2.909,1.57]);
      }
    }
    for(let i=0;i<27;i++){
      smoke.push([-6.99+.38*(random()-.5),-.9+.48*(random()-.5),1.046,.376+random()*.219]);
      smoke.push([-4.62,-15.1+(i%5-2)*.77,1.36,.401]);
    }
  }
  if(area==="garden"){
    for(const s of [-1,1])glow.push([-8.246,s*2.238,2.538,1.74]);
    for(let i=0;i<18;i++)smoke.push([-5.634,(i%3-1)*.397,.961,.158]);
    for(const s of [-1,1]){
      glow.push([-2.427+1.76*s,-10.77,2.634,1.94]);
      for(const x of [2.012,8.071,14.12,20.17,26.22])glow.push([x,20.494*s,5.542,1.793]);
      for(const n of [2.191,3.58,6.69,9.80])glow.push([28.58,n*s,3.006,1.726]);
    }
  }
  const scatter=veil(scene,glow,soft,0xff6228,true);
  const beacon=area==="garden"&&veil(scene,[
    [55.46,3.85,33.916,1.911],[55.46,3.85,20.843,8.488],
    [53.174,3.852,20.902,3.104],[55.417,1.735,21.192,3.078],[55.475,6.169,21.026,3.127],
  ],soft,0xff6033,true,false);
  const steam=veil(scene,smoke,soft,0xffead5);
  const count=low?55:155;
  const petal=new T.InstancedMesh(new T.CircleGeometry(1,7),new T.MeshStandardMaterial({
    roughness:.89,side:T.DoubleSide,
  }),count);
  petal.frustumCulled=false;
  const dummy=new T.Object3D();
  const birth=Array.from({length:count},(_,i)=>{
    const col=area==="grove"?[0xccb767,0x93ad52,0x6c9a40]:[0xf58587,0xffcbab,0xffbec1,0xf65b81];
    petal.setColorAt(i,new T.Color(col[i%col.length]));
    const x=(random()-.5)*(area==="main"?15:13);
    const n=area==="main"?(random()*.95+.05)*21-13:(random()-.5)*26;
    return [x,n,random(),.012+random()*.027];
  });
  petal.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(!still)scene.add(petal);
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:soft,color:0x170d16,transparent:true,opacity:.84,depthWrite:false,
  }),96);
  shadows.frustumCulled=false;
  shadows.renderOrder=3;
  scene.add(shadows);
  function frame(camera,t,rigs,celebrate){
    scatter?.(camera,t,.063+uniforms.lamp.value*.235+(celebrate?.088:0));
    if(beacon)beacon(camera,t,uniforms.lamp.value*(.294+.034*sin(t*1.48)));
    steam?.(camera,still?.07:t,.084,true);
    if(!still){
      for(let i=0;i<count;i++){
        const [x,n,a,r]=birth[i];
        const f=(a+t*(.053+.045*(i%5)*.25))%1;
        const nearby=celebrate&&i%3!==1;
        dummy.position.set(nearby?x*.596:x+.743*sin(f*6+i),(.03+6.57*(1-f)),nearby?-6.89+2.4*sin(i): -n+1.11*cos(i+t*.33));
        const range=dummy.position.distanceTo(camera.position);
        const s=r*(nearby?1.34:1)*Math.min(1,Math.max(.001,(range-.729)/1.65));
        dummy.scale.set(s,area==="grove"?s*.27:s*.682,1);
        dummy.rotation.set(f*12+i,cos(1.24*t+i),f*9);
        dummy.updateMatrix();petal.setMatrixAt(i,dummy.matrix);
      }
      petal.instanceMatrix.needsUpdate=true;
    }
    let countUsed=0;
    function stamp(x,y,z,angle,width,height){
      dummy.position.set(x,y,z);
      dummy.rotation.set(-half,angle,0,"YXZ");
      dummy.scale.set(width,height,1);
      dummy.updateMatrix();shadows.setMatrixAt(countUsed++,dummy.matrix);
    }
    for(const rig of rigs){
      const {x,z}=rig.root.position;
      const r=rig.who==="Panda"?1.732:1.367;
      stamp(x,rig.z+.012,z,0,r,r*.771);
      if(!rig.j.shinL||Math.hypot(camera.position.x-x,camera.position.z-z)>10)continue;
      const angle=rig.root.rotation.y+rig.j.body.rotation.y;
      // Follow the sole. A foot lifted in mid-turn casts a more diffuse shadow.
      for(const leg of [rig.j.shinL,rig.j.shinR]){
        const p=leg.localToWorld(dummy.position.set(0,-.382,.035));
        const lift=Math.max(0,p.y-rig.z);
        const fade=1/(1+lift*5.6);
        stamp(p.x,rig.z+.014,p.z,angle,.335*fade,.472*fade);
      }
    }
    shadows.count=countUsed;
    shadows.instanceMatrix.needsUpdate=true;
  }
  return {frame,dispose(){
    if(still){petal.geometry.dispose();petal.material.dispose();petal.dispose();}
  }};
}
