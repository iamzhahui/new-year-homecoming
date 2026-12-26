import * as T from "three";
import { sculpt } from "./people.mjs";
import { clamp } from "./plan.mjs";
import { pigment,fruitInk } from "./art.mjs";
import { flower } from "./playprops.mjs";

// Gifts stay with this family's character. The sled and the first-person lens leave both hands free.
export function carryGifts({player,mat,spot},kit) {
  const pole=sculpt(mat,a=>{
    a("tube",0x87472a,.305,1.215,-.303,.019,1.137,.019,-.401);
    a("tube",0xfaaf4b,.311,1.225,-.303,.024,.08,.024,-.401);
  });
  const wheel=new T.Group();
  wheel.position.set(.526,1.746,-.321);
  wheel.rotation.y=Math.PI;
  const blades=Array.from({length:4},(_,i)=>{
    const blade=sculpt(new T.MeshLambertMaterial(),a=>{
      a("box",0xffffff,.042,.128,0,.144,.219,.02,-.37,.48);
      a("box",0xffffff,-.039,.142,.012,.059,.18,.019,.59,-.46);
    });
    blade.rotation.z=i*Math.PI*.5;wheel.add(blade);return blade;
  });
  const centre=sculpt(mat,a=>{
    a("ball",0xffbd3a,0,0,.023,.049);
    for(let i=0;i<4;i++)a("bud",0xffedca,.19*Math.cos(i*Math.PI/2+1.22),.19*Math.sin(i*Math.PI/2+1.22),.023,.021);
  });
  wheel.add(centre);
  let colours;
  pole.add(wheel);
  const candy=sculpt(mat,a=>{
    for(let i=0;i<10;i++) {
      const theta=i*Math.PI/5;
      a("bud",i%2?0xfcd282:0xfca342,-.199+.054*Math.cos(theta),.749,-.321+.051*Math.sin(theta),.029,.067,.031);
    }
    a("tube",0xea2a20,-.199,.813,-.319,.024,.026,.021);
    a("box",0xf32720,-.2,.742,-.379,.153,.017,.021);
  });
  player.body.add(pole,candy);
  const scarf=sculpt(new T.MeshLambertMaterial(),a=>{
    a("ball",0xffffff,0,1.148,.012,.277,.109,.241);
    a("box",0xffffff,-.107,1.025,.213,.119,.249,.057,.12,.05);
    a("box",0xffffff,.164,1.043,-.205,.139,.343,.067,.34,.2);
  });
  player.body.add(scarf);
  const blossom=sculpt(new T.MeshLambertMaterial(),a=>flower(a,0xffffff));
  blossom.position.set(.232,.192,.176);blossom.rotation.y=.83;blossom.scale.setScalar(.59);
  player.head.add(blossom);
  const handle=sculpt(mat,a=>{
    a("tube",0x6e3425,-.146,.014,.026,.022,.424,.022,-1.67);
    a("tube",0xfba323,-.347,.037,.026,.03,.037,.03,-1.67);
  });
  player.palms[0].add(handle);
  const lamp=new T.Group();
  const shell=new T.Mesh(kit.getObjectByName("Lantern_Paper").geometry,
    new T.MeshBasicMaterial({color:0xff421b}));
  lamp.add(shell,new T.Mesh(kit.getObjectByName("Lantern_Base").geometry,mat));
  lamp.scale.setScalar(.411);
  const halo=new T.Sprite(new T.SpriteMaterial({map:spot,blending:T.AdditiveBlending,
    transparent:true,opacity:0,color:0xff982e,depthWrite:false}));
  halo.scale.setScalar(2.44);lamp.add(halo);
  lamp.position.set(0,-.339,0);
  const string=new T.Group();
  string.position.set(-.348,.035,.026);string.add(lamp);handle.add(string);
  return (book,t,walk,riding,still,light,handsBusy=false,tight=false)=>{
    pole.visible=!!book.lu&&!tight&&!handsBusy&&!riding;
    candy.visible=!!book.qiao;
    blossom.visible=!!book.strings;scarf.visible=!!book.cloth;
    if(scarf.visible)scarf.material.color.set(pigment[book.cloth.color]);
    if(blossom.visible)blossom.material.color.set(pigment[book.strings.color]);
    handle.visible=!!book.yan&&!riding&&!handsBusy&&!tight;
    if(pole.visible && colours!==book.lu){
      colours=book.lu;
      blades.forEach((v,i)=>v.material.color.set(pigment[colours.parts?.[i]??i]));
    }
    if(pole.visible && !still)wheel.rotation.z=-t*3.46+Math.sin(t*3)*.211;
    if(handle.visible){
      string.rotation.x=(still?0:Math.sin(t*5.2)*.117*walk);
      string.rotation.z=still?0:.097*Math.sin(t*2.49);
      halo.material.opacity=.113+.454*light;
      shell.material.color.set(pigment[book.yan.parts?.[0]??0]).multiplyScalar(1.98+light);
    }
  };
}
// One skewer travels between the actual mitten joints. Passers-by keep it while walking.
export function shareTreats(scene,{mat,player}){
  const treats=new Map(),a=new T.Vector3(),b=new T.Vector3(),contact=new T.Vector3();
  return (social,ms,fruit,busy)=>{
    const who=social?.who,p=social?.pass;
    if(p!=null && fruit){
      if(!treats.has(who)){
        const stick=sculpt(mat,add=>{
          add("tube",0xf5b562,0,.194,0,.011,.548,.011);
          fruit.forEach((n,i)=>{
            const h=.13+i*.085;
            add("ball",fruitInk[n],0,h,0,.05);
            add("bud",0xffefac,.02,h+.021,.037,.011);
          });
        });
        scene.add(stick);treats.set(who,stick);
      }
      const receiver=who.actor;
      const start=player.model.position,end=receiver.model.position;
      const yaw=player.model.rotation.y;
      contact.copy(start).lerp(end,.95/(.95+who.scale));
      contact.x+=.191*Math.cos(yaw);contact.z-=.191*Math.sin(yaw);
      contact.y+=.561*(.95+who.scale)-.135;
      const take=clamp((p-.08)/.33,0,1),release=clamp((p-.59)/.31,0,1);
      player.reach(1,a.copy(contact),take*(1-release));
      contact.y+=.117;
      receiver.reach(0,b.copy(contact),clamp((p-.21)/.22,0,1)*(1-release));
      if(p>=.52 && !who.treat)who.treat=ms+21000;
    }
    for(const [person,item] of treats){
      const passing=who===person&&p!=null;
      if(!passing && !(person.treat>ms)){
        scene.remove(item);item.geometry.dispose();treats.delete(person);person.treat=0;
        continue;
      }
      item.visible=person.actor.model.visible && !busy && (passing||who!==person);
      if(!item.visible)continue;
      person.actor.palms[0].getWorldPosition(b);
      if(passing){
        player.palms[1].getWorldPosition(a);
        item.position.copy(a).lerp(b,clamp((p-.44)/.14,0,1));
        item.scale.setScalar(clamp(p*6,.035,1));
      }else{
        item.position.copy(b);item.scale.setScalar(1);
      }
      item.rotation.set(.13,person.actor.model.rotation.y,passing?.53:.25,"YXZ");
    }
  };
}
