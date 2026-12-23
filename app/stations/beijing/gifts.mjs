import * as T from "three";
import { sculpt } from "./people.mjs";

// Gifts stay with this family's character. The sled and the first-person lens leave both hands free.
export function carryGifts({player,mat,spot},kit) {
  const pole=sculpt(mat,a=>{
    a("tube",0x87472a,.305,1.215,-.303,.019,1.137,.019,-.401);
    a("tube",0xfaaf4b,.311,1.225,-.303,.024,.08,.024,-.401);
  });
  const wheel=new T.Mesh(kit.getObjectByName("Pinwheel_Base").geometry,
    new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  wheel.position.set(.526,1.746,-.321);wheel.scale.setScalar(.81);
  wheel.rotation.y=Math.PI;
  pole.add(wheel);
  const candy=sculpt(mat,a=>{
    for(let i=0;i<10;i++) {
      const theta=i*Math.PI/5;
      a("bud",i%2?0xfcd282:0xfca342,-.199+.054*Math.cos(theta),.749,-.321+.051*Math.sin(theta),.029,.067,.031);
    }
    a("tube",0xea2a20,-.199,.813,-.319,.024,.026,.021);
    a("box",0xf32720,-.2,.742,-.379,.153,.017,.021);
  });
  player.model.add(pole,candy);
  const handle=sculpt(mat,a=>{
    a("tube",0x6e3425,-.235,-.347,.057,.022,.424,.022,-1.67);
    a("tube",0xfba323,-.438,-.324,.057,.03,.037,.03,-1.67);
  });
  player.left.add(handle);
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
  string.position.set(-.439,-.327,.057);string.add(lamp);handle.add(string);
  return (book,t,walk,riding,still,light)=>{
    pole.visible=!!book.lu;
    candy.visible=!!book.qiao;
    handle.visible=!!book.yan&&!riding;
    if(pole.visible && !still)wheel.rotation.z=-t*3.46+Math.sin(t*3)*.211;
    if(handle.visible){
      string.rotation.x=-player.left.rotation.x+(still?0:Math.sin(t*5.2)*.117*walk);
      string.rotation.z=still?0:.097*Math.sin(t*2.49);
      halo.material.opacity=.113+.454*light;
      shell.material.color.setRGB(1.12+light,.063+.098*light,.011);
    }
  };
}
