import * as T from "three";
import {sculpt,person} from "./models.mjs";
import {canvasMap,vec} from "./matter.mjs";
import {stands,homes} from "./village.mjs";
import {merchants} from "./street.mjs";

// The baked houses group the gilded door lettering by lane. Turn only the
// flat strokes on the centre of the red paper, leaving studs and trim in place.
export function turnBlessings(name,positions){
  const lane=/^Lane_(\d+)_Metal/.exec(name);
  if(!lane)return 0;
  let count=0;
  for(const [l,b,r,t,,angle] of homes.slice(+lane[1]*5,+lane[1]*5+5)){
    const a=angle*Math.PI/180,depth=angle%180?r-l:t-b;
    const x=(l+r)/2+Math.sin(a)*(depth/2+.12),z=-(b+t)/2+Math.cos(a)*(depth/2+.12);
    for(let i=0;i<positions.count;i++){
      const dx=positions.getX(i)-x,dz=positions.getZ(i)-z,h=positions.getY(i);
      if(Math.abs(h-1.78)>.263||Math.hypot(dx,dz)>.26||Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>.001)continue;
      positions.setXYZ(i,x-dx,3.56-h,z-dz);count++;
    }
  }
  return count;
}
const colors=[0x367567,0xc65a24,0xa72d46,0x414968,0x7a6635];
const names=["桂花年糕","山里蜜桔","彩纸春糖","炭炉烧饼","山晒笋干"];
function goods(i){
  return sculpt(({orb,rod,hoop,block})=>{
    const cane=0xc38a49;
    const tray=(x,z,y,r)=>{
      rod(0x91522c,x,y,z,r,.105,r);
      for(let j=0;j<3;j++)hoop(j===1?0x8d4c25:cane,x,y+.022+j*.036,z,r,.28,r,0,0,Math.PI/2);
    };
    if(i===0){
      for(let j=-1;j<=1;j++){
        const x=.84*j,h=j===-1?3:1;
        for(let k=0;k<h;k++)tray(x,.52,.99+k*.15,.39);
        for(let k=0;k<6;k++){
          const u=x+.216*Math.cos(k*1.047),v=.52+.216*Math.sin(k*1.047);
          rod(0x496335,u,.975+h*.15,v,.11,.02,.13);
          rod(k%3?0xffecc6:0xffb8a1,u,1.04+h*.15,v,.1,.12,.1);
          for(let a=-1;a<=1;a++)orb(0xe78821,u+.035*a,1.106+h*.15,v+.03*(a%2),.016,.01,.016);
        }
      }
    }else if(i===1){
      for(const x of [-.82,0,.82]){
        tray(x,.53,1,.396);
        for(let k=0;k<14;k++){
          const r=k<9?.27:k<13?.155:0,a=k<9?k*.698:k*1.57;
          const u=x+r*Math.sin(a),v=.53+r*Math.cos(a),h=k<9?1.135:k<13?1.27:1.39;
          orb(k%3?0xff8e10:0xffb627,u,h,v,.106,.095,.106);
          orb(0x457037,u+.04,h+.093,v,.063,.016,.033,.38,a);
        }
      }
      for(const x of [-1,1])for(let k=0;k<4;k++)orb(0xee7319,x,2.38-.16*k,.08,.088,.093,.09);
    }else if(i===2){
      for(let k=0;k<5;k++){
        const x=(k-2)*.48;
        rod(0x842635,x,1.07,.61,.19,.22,.19);
        rod(0xffd69c,x,1.16,.61,.195,.035,.195);
        for(let j=-1;j<=1;j++){
          const h=(k===2?1.26:k===3?1.42:1.53)+.09*((k+j+2)%3),u=x+j*.14;
          rod(0xf5c995,x+.06*j,(h+1.12)/2,.61,.012,h-1.12,.012,-.2*j);
          if(k%2)for(let n=0;n<3;n++)orb(0xcd2221,u,h-.126*n,.61,.077,.084,.076);
          else{
            const c=[0xff7570,0xffc840,0x55c5bd][j+1];
            orb(c,u,h,.61,.109,.114,.057);
            hoop(0xfff6d9,u,h,.669,.068,.068,.035);
            orb(0xfff6d9,u,h,.671,.025,.026,.013);
          }
        }
      }
    }else if(i===3){
      rod(0x4d3930,-.79,1.24,.47,.409,.58,.409);
      rod(0x251914,-.79,1.54,.47,.33,.031,.33);
      for(let j=0;j<3;j++)hoop(0xbd7540,-.79,1.14+j*.18,.47,.409,.5,.409,0,0,Math.PI/2);
      for(let j=0;j<7;j++)orb(0xf95916,-.79+.2*Math.sin(j),1.57,.47+.2*Math.cos(j),.1,.043,.1);
      for(let j=0;j<3;j++){
        const x=j*.47;
        tray(x,.52,1,.252);
        for(let k=0;k<j+2;k++)rod(k%2?0xeeb35e:0xda8933,x,1.14+k*.097,.52,.21,.1,.21);
        for(let k=0;k<12;k++)orb(0xffe7ac,x+.14*Math.sin(k*2),1.29+j*.097,.52+.13*Math.cos(k*3),.023,.009,.013);
      }
    }else for(let j=-2;j<=2;j++){
      const x=j*.48;
      tray(x,.52,1,.236);
      for(let k=-3;k<=3;k++)block(k%2?0xc9954a:0xf2c97b,x+k*.054,j?1.29:1.19,.54+k%2*.045,.048,(j?.5:.31)+.046*((j+k+6)%4),.09,-k*.06);
      rod(0x974328,x,1.24,.54,.19,.09,.16);
      if(j)for(let k=-2;k<=2;k++)block(0xe7b967,x+k*.045,2.14,-.09,.032,.48+k*.04,.05,k*.05);
    }
  });
}
export function stalls(scene){
  return stands.map(([x,y],i)=>{
    const side=x<32?1:-1,c=colors[i];
    const booth=new T.Group();
    booth.rotation.y=side*Math.PI/2;booth.position.copy(vec(x,y,0));scene.add(booth);
    const frame=sculpt(({block,rod,orb})=>{
      for(const s of [-1,1]){
        for(const d of [-.84,.89])rod(0x59321f,1.36*s,1.39,d,.055,2.78,.055);
        block(0x905736,s*1.37,.5,.08,.085,1,1.74);
        block(0xb27439,0,2.53,s*.83,2.9,.075,.075);
      }
      block(0x703e29,0,.48,.53,2.73,.91,.78);
      block(0xab6838,0,.927,.54,2.83,.082,.88);
      block(c,0,.52,.951,2.59,.68,.035);
      for(let k=-4;k<=4;k++){
        const u=k*.323;
        block(k%2?0xf9d89c:c,u,2.87,0,.324,.062,2.41,0,0,.166);
        block(k%2?0xffddac:c,u,2.587,1.177,.322,.196,.053);
        orb(k%2?0xffddac:c,u,2.49,1.177,.161,.101,.033);
        block(0xffca72,u,.49,.98,.071,.071,.016,.785);
      }
      block(0xe5aa58,0,2.413,1.221,1.77,.41,.1);
      block(0xeabd7a,0,.184,.976,2.59,.037,.026);
      for(let k=0;k<7;k++)block(0x875035,0,.22+k*.31,-.89,2.76,.267,.07);
    });
    const map=canvasMap(512,(ctx,w,h)=>{
      ctx.fillStyle="#512919";ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#ffe4a5";ctx.font='bold 84px "STKaiti",serif';
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText([...names[i]].join(" "),w/2,h*.52);
    },108);
    const sign=new T.Mesh(new T.PlaneGeometry(1.71,.365),new T.MeshBasicMaterial({map}));
    sign.position.set(0,2.414,1.277);booth.add(frame,goods(i),sign);
    const seller=person([1,3,4,2,5][i]);
    seller.body.position.copy(vec(x-side*.36,y,[.12,.17,.24,.09,.17][i]));
    seller.body.rotation.y=side*Math.PI/2;
    seller.body.scale.setScalar([1.02,1,.97,1.11,1.05][i]);
    scene.add(seller.body);
    return {...seller,id:"shop"+i,x:x-side*.36,y,merchant:i,name:merchants[i][0]};
  });
}
