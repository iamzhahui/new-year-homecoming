import { board } from "./scenery.mjs";
import { texture } from "./surface.mjs";
import { buildings, lane, local, distance, homes, potAt, snowAt, snowAngle, rad, teaAt, table as seats } from "./plan.mjs";
import { sculpt } from "./people.mjs";
import { snowBody,pot,shuttle } from "./playprops.mjs";
import { stoolHeight } from "./neighbours.mjs";
import { paperArt,yearPrint,pigment,emblem } from "./art.mjs";
import { stock, wallPicture } from "./stalls.mjs";
import { stagePicture } from "./playhouse.mjs";
import { wishes } from "./festival.mjs";
import { tracks } from "./listening.mjs";

export function buildDisplays(scene,cast) {
  const props=[],stocks=new Map();
  const {mat}=cast;
  // Bronze bell in the west window of the teahouse. Use the actual listening coordinates.
  const {source:[cx,cz]}=tracks.find(s=>s.site==="tea");
  const chime=sculpt(mat,a=>{
    a("tube",0x8f3021,0,.486,0,.018,.8,.018);
    a("ball",0xc88731,0,.164,0,.137,.144,.137);
    a("coat",0xdda445,0,.062,0,.174,.186,.174);
    a("tube",0xffdc7a,0,-.023,0,.186,.036,.186);
    a("ball",0x91412b,0,-.046,0,.065);
    a("tube",0x973025,0,-.166,0,.014,.204,.014);
    a("box",0xcb2516,0,-.394,0,.063,.32,.127);
    a("box",0xffc860,0,-.49,0,.068,.019,.137);
  });
  chime.geometry.translate(0,-.88,0);
  chime.position.set(cx,3.3,cz);scene.add(chime);props.push(chime);
  [44,33,21].forEach((u,i)=>{
    const map=texture(220,280,(c,w,h)=>{
      c.fillStyle=pigment[i];c.fillRect(0,0,w,h);
      c.lineWidth=5;c.strokeStyle="#f0c07b";c.strokeRect(9,9,w-18,h-18);
      c.translate(0,28);emblem(c,i,220);
    });
    props.push(board(scene,map,lane(u+2.04,-3.48),1.85,.99,1.26,30));
  });
  homes.forEach(({at,mark})=>{
    for(const side of [-1,1]){
      const map=texture(128,128,c=>{
        c.fillStyle="#57534c";c.font='bold 76px "Songti SC",serif';c.textAlign="center";c.fillText(mark,64,92);
      });
      props.push(board(scene,map,local(at,-90,1.43*side,1.085),.66,.42,.42,-90,false));
    }
  });
  for(const b of buildings.filter(b=>!b.through)) {
    const obj=sculpt(mat,a=>stock(a,b.id));
    const benches=b.id==="hall"?seats:[{id:b.id,at:local(b.at,b.angle,.29,-2.355*b.depth/6)}];
    for(const {id,at:floor} of benches){
      const h=stoolHeight(id), stool=sculpt(mat,a=>a("box",0x783f26,0,.054+h/2,0,benches.length>1?.8:.94,h,.58));
      stool.rotation.y=b.angle*Math.PI/180;stool.position.set(floor[0],0,floor[1]);scene.add(stool);props.push(stool);
    }
    const at=local(b.at,b.angle,0,-b.depth*.248);
    obj.position.set(at[0],.007,at[1]);obj.rotation.y=b.angle*Math.PI/180;
    scene.add(obj);props.push(obj);
    stocks.set(obj,({east:"paper",west:"home",hall:"dinner"})[b.id]||b.id);
  }
  const target=sculpt(mat,pot);
  target.position.set(potAt[0],.014,potAt[1]);scene.add(target);props.push(target);stocks.set(target,"pitch");
  const child=cast.locals.find(p=>p.id==="jian");
  const feather=sculpt(mat,shuttle);feather.position.set(60.65,.075,13.43);
  scene.add(feather);props.push(feather);stocks.set(feather,"jian");
  const table=sculpt(mat,a=>{
    a("tube",0x732e20,0,.452,0,.089,.78,.089);
    for(const s of [-1,1])a("box",0x833d17,0,.103,0,.635,.121,.101,0,0,s*.78);
    a("tube",0xaa6332,0,.838,0,.414,.084,.414);
    a("tube",0xe5ba70,0,.814,0,.419,.015,.419);
    a("tube",0x753c1d,0,.882,0,.359,.012,.359);
  });
  table.position.set(teaAt[0],0,teaAt[1]);scene.add(table);props.push(table);
  const decorations=new Map();
  function replace(id,value,make) {
    const before=decorations.get(id);
    if(before?.value===value)return;
    for(const p of before?.objects||[]){
      scene.remove(p);p.geometry.dispose();
      if(p.material!==mat){p.material.map?.dispose();p.material.dispose();}
    }
    const objects=value?make(value):[];
    decorations.set(id,{objects,value});
  }
  function picture(draw,at,y,w,h,angle,bg) {
    const map=texture(512,512,c=>{
      c.scale(1.28,1.28);
      if(bg){c.fillStyle=bg;c.fillRect(0,0,400,400);}
      draw(c);
    });
    return board(scene,map,at,y,w,h,angle,false);
  }
  const wing=buildings.find(b=>b.id==="east");
  const displayKeys={east:"paper",hall:"dinner",ink:"ink",sweet:"sweet",rabbit:"rabbit"};
  function decorate(book) {
    replace("snow",book.snow||true,data=>{
      const figure=sculpt(mat,a=>snowBody(a,data.color??0,data===true?1:4));
      if(data===true)figure.scale.setScalar(.47);
      figure.position.set(snowAt[0],.014,snowAt[1]);figure.rotation.y=snowAngle*rad;scene.add(figure);return [figure];
    });
    replace("stage",book.stage||true,data=>[-1,1].map(s=>
      picture(c=>stagePicture(c,data===true?{scene:1,tint:1}:data),[29+s*2.68,-11.6],1.974,2.38,2.37,0)));
    replace("tea",book.tea||true,data=>[picture(c=>stagePicture(c,{scene:data.story?2:1,tint:2}),
      [-2.1,5.9],2.18,2.21,1.78,90)]);
    for(const b of buildings.filter(b=>!b.through)){
      const value=book[displayKeys[b.id]]||b;
      const key="wall-"+b.id;
      replace(key,value,()=>[picture(c=>wallPicture(c,b,value===b?null:value),
        local(b.at,b.angle,0,-b.depth*.433),1.985,b.width*.166,1.408,b.angle)]);
    }
    replace("paper",book.paper,data=>[-1,1].flatMap(s=>{
      const front=local(wing.at,wing.angle,s*2.52,2.69);
      const inner=local(wing.at,wing.angle,s*2.52,2.39);
      return [picture(c=>paperArt(c,data),front,1.92,1.37,1.37,-90),
        picture(c=>paperArt(c,data),inner,1.92,1.37,1.37,90)];
    }));
    replace("ink",book.ink,data=>[-1,1].map(s=>
      picture(c=>yearPrint(c,{...data,mirror:s>0}),[38+s*1.93,17.36],1.74,.75,.97,0,"#f8d9a0")));
    replace("rabbit",book.rabbit,({paints})=>{
      const [flag,coat,base]=paints.map(i=>parseInt(pigment[i].slice(1),16));
      const item=sculpt(mat,a=>{
        a("box",base,0,.11,0,.69,.23,.54);
        a("coat",coat,0,.414,0,.234,.45,.214);
        a("tube",0xdda550,0,.56,0,.242,.099,.222);
        a("tube",0x8f5015,.274,.71,-.1,.025,1,.025);
        a("box",flag,.412,1.06,-.1,.282,.322,.043);
        a("ball",0xffefd6,0,.759,0,.227,.211,.214);
        a("tube",0xfcc141,0,.914,0,.206,.067,.212);
        for(const side of [-1,1]) {
          a("ball",0xffefd6,side*.096,1.026,0,.07,.194,.072,side*-.21);
          a("bud",0x4c2221,side*.079,.764,.201,.019,.026,.013);
        }
      });
      item.position.set(29.42,1.044,-1.02);scene.add(item);
      return [item];
    });
    for(const h of homes)replace(h.id,book[h.id],data=>{
      const w=wishes[data.couplet];
      return [-1,1,0].map(s=>{
        const words=w[s===1?1:s===-1?2:3];
        const map=texture(s?96:448,s?658:106,(c,width,height)=>{
          c.fillStyle="#b42216";c.fillRect(0,0,width,height);
          c.strokeStyle="#ffc976";c.lineWidth=4;c.strokeRect(4,4,width-8,height-8);
          c.fillStyle=data.tone?"#281c18":"#ffda84";c.font='bold 75px "STKaiti","Songti SC",serif';
          c.textAlign="center";c.textBaseline="middle";
          [...words].forEach((ch,i)=>c.fillText(ch,s?width/2:65+106*i,s?59+91*i:57));
        });
        // Keep the lowest glyph above the round stone in front of the post.
        return board(scene,map,local(h.at,-90,s*1.152,.341),s?1.76:2.509,s?.286:1.86,s?1.49:.36,-90,false);
      });
    });
  }
  let previous;
  return (pos,book,time,active)=>{
    if(previous!==book){previous=book;decorate(book);}
    chime.rotation.x=Math.sin(time*3.02)*.053+Math.cos(time*2.4)*.031;
    if(active!=="jian"&&child.actor.model.visible){
      if(child.practice==null)child.actor.palms[0].getWorldPosition(feather.position);
      else{
        child.actor.model.localToWorld(feather.position.set(-.129,.564,.427));
        feather.position.y+=(1-child.practice)*1.16;
      }
      feather.rotation.z=.26*Math.sin(time*4);
    }
    for(const [id,{objects}] of decorations)for(const obj of objects)
      obj.visible=!(active===id&&["snow","stage"].includes(id))&&distance(pos,[obj.position.x,obj.position.z])<28;
    props.forEach(p=>{p.visible=!(p===feather&&child.treat)&&(!active||stocks.get(p)!==active)&&distance(pos,[p.position.x,p.position.z])<24;});
  };
}
