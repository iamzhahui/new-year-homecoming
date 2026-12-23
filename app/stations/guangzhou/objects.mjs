import * as T from "three";
import { clay } from "./clay.mjs";
import { drawScroll } from "./paper.mjs";

const tau=Math.PI*2;
const glaze=[0x9f2722,0x17645c,0xe6d9b9];
const branch=0x67432b,gold=0xf4ba55;
const greens=[[0x18603c,0x315e2d,0x588332],[0x709732,0x8cac31,0xa8bc50],[0x1a6253,0x27806b,0x48a379]];
const citrus=[0xffb528,0xff621b];

function leaf(form,c,x,y,z,a,len,width=.38,slope=.32) {
  const dx=Math.cos(a)*len,dz=Math.sin(a)*len;
  const m=[x+dx*.5,y+slope*len*.5,z+dz*.5];
  form.ball(c,m,[len*.57,len*.075,len*width*.5],[0,-a,Math.atan(slope)],7);
  form.tube(0x8fa458,[x,y,z],[x+dx*.81,y+len*(.08+slope*.8),z+dz*.81],len*.022,len*.007,4);
}

function tree(f,{leaf:color,fruit,pot}) {
  const palette=greens[color];
  f.lathe(glaze[pot],[0,0,0],[[0,0],[.207,0],[.226,.02],[.231,.07],[.279,.291],
    [.307,.302],[.307,.36],[.262,.36],[.26,.29],[0,.29]],1,32);
  for(const [y,r] of [[.046,.233],[.28,.28],[.31,.309],[.349,.309]])
    f.tube(gold,[0,y,0],[0,y+.009,0],r,r,32);
  f.ball(0x412d21,[0,.321,0],[.266,.036,.266]);
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    f.box(gold,[Math.sin(a)*.263,.179,Math.cos(a)*.263],[.1,.1,.012],[-.15,a,Math.PI/4]);
    f.box(0xb62f26,[Math.sin(a)*.274,.179,Math.cos(a)*.274],[.08,.08,.014],[-.15,a,Math.PI/4]);
  }
  f.tube(branch,[0,.32,0],[.032,1.16,.014],.042,.012);
  for(let j=0;j<14;j++){
    const a=j*2.4,k=j/14,h=.72+k*.66,r=.334*Math.sin(k*2.71+.54);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    f.tube(branch,[.02,.44+k*.45,0],[x,h,z],.022,.008);
    f.ball(palette[j%3],[x*.69,h,z*.69],[.208,.157,.18],undefined,8);
    for(let i=0;i<14;i++){
      const b=i*2.4,depth=Math.sin(i*1.75);
      leaf(f,palette[(i+j)%3],x+Math.cos(b)*.138,h+depth*.086,z+Math.sin(b)*.138,b,.163,.53,Math.sin(i*7)*.72);
    }
  }
  for(let j=0;j<42;j++){
    const a=j*2.39996,k=j/42,h=.674+k*.771,r=.52*Math.sqrt(Math.max(.04,1-(k*1.69-.69)**2));
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const size=.055+.012*(j%4)/3;
    f.ball(citrus[fruit===2?j%2:fruit],[x,h,z],[size,size*.946,size]);
    f.tube(0x3d6835,[x,h+size*.82,z],[x,h+size*1.29,z],.009,.007,6);
    leaf(f,palette[1],x,h+size,z,a+.75,.069,.49,.21);
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5+.24,x=.535*Math.sin(a),z=.535*Math.cos(a),h=.76+.09*(i%3);
    f.tube(gold,[x*.78,h+.26,z*.78],[x,h+.07,z],.004,.004,5);
    f.box(0xcf2c1f,[x,h,z],[.092,.146,.013],[0,a,-.08]);
    f.box(gold,[x*1.019,h,z*1.019],[.041,.041,.012],[0,a,.73]);
  }
}

function blossom(f,id,x,y,z,r,turn=0,jade=false){
  const colors=[0xff93aa,0xe53725,0xffba15,0xfff6da,jade?0x96c66d:0xda6689,0xf6ddbc];
  if(id===5) {
    f.ball(colors[id],[x,y,z],[r*.54,r,r*.52],[.18,0,.42]);
    f.ball(0x714431,[x,y-r*.74,z],[r*.48,r*.42,r*.43]);
    return;
  }
  const n=[5,5,14,6,5][id];
  for(let j=0;j<n;j++){
    const a=j*tau/n+turn;
    const width=id===2?.16:id===1?.49:id===3?.29:.39;
    const dx=Math.cos(a),dy=Math.sin(a);
    f.ball(colors[id],[x+r*.53*dx,y+r*.53*dy,z],[r*.59,r*width,r*.22],[.07,-.21,a],9);
    f.ball([0xffb6b0,0xef6231,0xffdc44,0xfffbd6,jade?0xd4e793:0xe89ca5][id],
      [x+r*.38*dx,y+r*.38*dy,z+r*.23],[r*.4,r*width*.7,r*.167],[0,-.12,a+.18],8);
  }
  f.ball(id===1?0x852818:0xff9921,[x,y,z+.3*r],[r*.299,r*.299,r*.188]);
  for(let j=0;j<6;j++) f.ball(0xffe57c,[x+r*.189*Math.cos(j*1.04),y+r*.189*Math.sin(j*1.04),z+r*.47],r*.048,undefined,5);
}

function flowers(f,{stems,vase,pattern}) {
  const jade=[3,4,5].every(i=>stems.includes(i));
  const c=[0x3c9e92,0x8f3436,0xecdbbd][vase];
  f.lathe(c,[0,0,0],[[0,0],[.168,0],[.176,.04],[.216,.102],[.264,.246],[.262,.303],
    [.239,.366],[.169,.426],[.125,.476],[.126,.54],[.171,.581],[.167,.608],
    [.139,.609],[.13,.568],[.107,.529],[.091,.453],[0,.32]],1,32);
  for(const [y,r] of [[.023,.18],[.569,.16],[.595,.174]])f.tube(gold,[0,y,0],[0,y+.01,0],r,r,32);
  for(let i=0;i<8;i++) {
    const a=i*tau/8;
    const around=(angle,h,r=.269)=>[r*Math.sin(angle),h,r*Math.cos(angle)];
    if(pattern===0){
      for(const y of [.224,.252,.28])f.arc(gold,Array.from({length:10},(_,j)=>around(a+j*tau/72,y+Math.sin(j*tau/9)*.016)),.0063);
    } else if(pattern===1){
      f.arc(gold,Array.from({length:15},(_,j)=>around(a+Math.cos(.5*j)*(.034+.018*j),.27+Math.sin(.5*j)*(.013+j*.0036))),.006);
    } else {
      for(let j=0;j<5;j++){
        const b=j*tau/5;
        f.ball(gold,around(a+Math.sin(b)*.121,.27+Math.cos(b)*.032),[.018,.034,.007],[0,a,-b],7);
      }
    }
  }
  for(let j=0;j<3;j++){
    const id=stems[j], t=j-1;
    if(!Number.isInteger(id))continue;
    const x=t*.405,h=1.46-Math.abs(t)*.29+(id===5?.115:0);
    const color=id===0||id===5?branch:0x486537;
    f.arc(color,[[.06*t,.37,0],[.084*t,.69,.03],[.21*t,.96,.05],[x,h,0]],.014);
    for(let k=0;k<7;k++) {
      const a=k*2.42+t*2.7;
      leaf(f,k%2?0x2d7855:0x58953b,t*(.078+k*.028),.617+k*.057,.02,
        a,.293-k*.011,.39,.58+.27*Math.sin(k));
    }
    const n=[8,3,4,4,6,10][id];
    for(let k=0;k<n;k++){
      const s=k/n,a=2.39*k+t*.98;
      const x1=x+Math.cos(a)*.204*s-t*.122*s;
      const y=h-s*(id===5?.54:.34);
      const z=.056+Math.sin(a)*.108;
      f.tube(color,[x*(1-.5*s),y-.148,.015],[x1,y,z],.008,.004,5);
      blossom(f,id,x1,y,z,[.089,.167,.117,.131,.104,.058][id]*(1-.21*s),a,jade);
    }
  }
}

export function makePlant(item,parent) {
  const f=clay();
  if(item.kind==="tree")tree(f,item);
  else flowers(f,item);
  return f.mesh(parent);
}

export function makeScroll(parent,item,fu=false) {
  const canvas=document.createElement("canvas");
  if(fu){
    canvas.width=canvas.height=512;
    const c=canvas.getContext("2d");
    c.fillStyle="#ad241c";c.fillRect(0,0,512,512);
    c.strokeStyle="#ffd177";c.lineWidth=9;c.strokeRect(15,15,482,482);
    // A canvas uses Y down, while the hanging plane uses Y up.
    c.translate(256,256);c.rotate(Math.PI/4);
    c.fillStyle="#ffdc91";c.font='700 300px "STKaiti","Songti SC",serif';
    c.textAlign="center";c.textBaseline="middle";c.fillText("福",0,0);
  } else drawScroll(canvas,item);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const obj=new T.Mesh(new T.PlaneGeometry(fu?.89:.67,fu?.89:1.75),
    new T.MeshLambertMaterial({map,side:T.DoubleSide,emissive:0x2c0b02}));
  obj.rotation.order="YXZ";obj.rotation.y=Math.PI/2;
  if(fu)obj.rotation.z=Math.PI/4;
  parent.add(obj);
  return obj;
}
