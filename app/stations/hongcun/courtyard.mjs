import * as T from "three";
import {canvasMap,vec} from "./matter.mjs";
import {disposeGroup,sculpt} from "./models.mjs";
import {couplets} from "./pigments.mjs";
import {court} from "./encounters.mjs";

export function writing(scene,content,x,y,z,w,h,horizontal=false) {
  const map=canvasMap(horizontal?512:96,(ctx,n,d)=>{
    ctx.fillStyle="#a71f16";
    ctx.fillRect(0,0,n,d);
    ctx.lineWidth=4;
    ctx.strokeStyle="#ffbe59";
    ctx.strokeRect(5,5,n-10,d-10);
    ctx.fillStyle="#ffe093";
    ctx.font=`bold ${horizontal?76:68}px "STKaiti","KaiTi",serif`;
    ctx.textAlign="center";ctx.textBaseline="middle";
    [...content].forEach((c,i)=>ctx.fillText(c,horizontal?n*(i+.5)/content.length:n/2,
      horizontal?d/2:d*(i+.5)/content.length));
  },horizontal?96:768);
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  sign.position.copy(vec(x,y,z));
  scene.add(sign);
  return sign;
}

// The baked table has a clay jar and three closed porcelain cup meshes.
// Add the surface of the tea and a folded embroidered cloth below them.
function teaSetting(){
  return sculpt(({rod,hoop,orb,block})=>{
    block(0x922e23,0,.004,0,1.62,.008,1.49);
    for(const d of [-1,1]){
      for(const j of [0,.027]){
        block(0xeaac5a,0,.009,(.724-j)*d,1.57,.002,.008);
        block(0xeaac5a,(.782-j)*d,.009,0,.008,.002,1.45);
      }
      for(let k=-4;k<=4;k++){
        block(0xe5b45c,d*.701,.011,k*.15,.045,.003,.045,0,.785);
        block(0xb33221,d*.701,.013,k*.15,.025,.003,.025,0,.785);
      }
    }
    for(const x of [-.42,0,.42]){
      rod(0x315e5b,x,.122,.32,.142,.012,.142);
      hoop(0xdbab4c,x,.131,.32,.133,.15,.133,0,0,Math.PI/2);
      rod(0x946515,x,.133,.32,.121,.005,.121);
      for(let j=0;j<3;j++)orb(0x6d8124,x-.041+.027*j,.136,.322+.034*j,.031,.003,.009,0,.82+j*.32);
      orb(0xffdfa0,x+.056,.137,.267,.036,.003,.01,0,.46);
    }
    for(const y of [.116,.15,.243])hoop(0xc89552,0,y,-.22,y>.2?.149:.182,.12,y>.2?.149:.182,0,0,Math.PI/2);
    rod(0x291d17,0,.345,-.22,.109,.022,.109);
    orb(0xe6b056,0,.381,-.22,.034,.037,.034);
  });
}

// One group per serving. Its saucer stays on the table as the treat lands.
function porcelain(i){
  return sculpt(({rod,hoop,orb})=>{
    const tint=[0x366463,0xa13721,0x366463][i];
    rod(0x3e3427,0,-.014,0,.154,.012,.154);
    rod(0xe1dec5,0,.004,0,.164,.029,.164);
    for(const [r,h,c] of [[.15,.02,tint],[.161,.028,0xfff2cc],[.172,.038,tint],[.18,.041,0xe5b560]])
      hoop(c,0,h,0,r,.11,r,0,0,Math.PI/2);
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4;
      orb(tint,.123*Math.cos(a),.019,.123*Math.sin(a),.012,.002,.012);
    }
  });
}
function treats(kind){
  return sculpt(({orb,rod,block})=>{
    if(kind===4){
      for(let j=-2;j<=2;j++){
        const h=.051+.016*(j%2===0?1:0),u=j*.039;
        block(j%2?0xb37339:0xe5aa5b,u,h,0,.036,.03,.21,0,.05*j);
        for(let n=-1;n<=1;n++)block(0xf7d391,u+.05*j*n*.058,h+.017,n*.058,.032,.004,.009,0,.05*j);
      }
      block(0xdb4427,0,.091,0,.208,.017,.038);
      block(0xedb044,0,.101,0,.208,.002,.009);
      return;
    }
    for(let j=0;j<4;j++){
      const a=j*2.094,x=j===3?0:Math.sin(a)*.078,z=j===3?0:Math.cos(a)*.078;
      const y=j===3?.134:.075;
      if(kind===1){
        orb(j%2?0xf59719:0xff7612,x,y,z,.069,.061,.069);
        orb(0x34703c,x+.024,y+.06,z,.037,.01,.019,.23,j);
        rod(0x6a542c,x,y+.06,z,.006,.022,.006);
      }else if(kind===2){
        const c=[0xcb291e,0x338787,0xe7982b,0xcf476d][j];
        orb(c,x,y,z,.048,.036,.05);
        rod(0xffde95,x,y,z,.05,.016,.052,.15);
        for(const d of [-1,1])orb(c,x+.062*d,y,z,.023,.039,.035,.59*d);
      }else{
        const cake=kind===0,h=j===3?.105:.049;
        if(cake)rod(0x466b42,x,h-.026,z,.069,.009,.069);
        rod(cake?(j%2?0xffe6a8:0xfffcde):0xb45727,x,h,z,.061,.05,.061);
        if(!cake)orb(0xe9a347,x,h+.017,z,.06,.017,.06);
        for(let k=0;k<7;k++)orb(cake?0xda6a23:0xffe3a1,x+.038*Math.sin(k*4),h+(cake?.026:.031),
          z+.033*Math.cos(k*1.84),.006,.003,.009,0,k);
      }
    }
  });
}

// Use the same finished models during placement, regular play and photos.
export function decorate(root,id,content){
  if(id==="serve"){
    const table=teaSetting();
    table.position.copy(vec(-12.3,-5.2,1));
    root.add(table);
  }
  return court[id].anchors.map((pos,i)=>{
    if(id==="post"){
      const text=couplets[content][[1,2,0][i]];
      return writing(root,text,...pos,i===1?2.3:.308,i===1?.372:2.23,i===1);
    }
    const dish=porcelain(i),food=treats(content[i]);
    dish.position.copy(vec(...pos));
    food.position.copy(dish.position);
    root.add(dish,food);
    return food;
  });
}

export function placeGoods(world,{id,content}){
  const root=new T.Group();
  const parts=decorate(root,id,content);
  const started=[];
  world.add(root);
  return {
    dispose:()=>disposeGroup(root),
    update(time,still,{step,order}){
      parts.forEach((part,i)=>{
        part.visible=order.indexOf(i)<step;
        if(!part.visible)return;
        started[i]??=time;
        const remaining=still?0:Math.max(0,1-(time-started[i])*1.9)**2;
        const [,y,h]=court[id].anchors[i];
        if(id==="post"){
          part.scale[i===1?"x":"y"]=1-remaining*.98;
          if(i!==1)part.position.y=h+1.09*remaining;
          part.position.z=-y+.24*remaining;
        }else{
          part.position.y=h+.32*remaining;
          part.position.z=-y+.31*remaining;
          part.rotation.y=remaining*.63;
        }
      });
    },
  };
}
