import * as T from "three";
import {sculpt} from "./people.mjs";
import {rooms,rad,local,clamp,PI,yearDrum,potAt,snowAt,snowAngle,teaAt,table} from "./plan.mjs";
import {texture} from "./surface.mjs";
import {counterTop} from "./neighbours.mjs";
import {meterValue,stoneAt,dishX,serving} from "./encounters.mjs";
import {pastry,dinnerDish} from "./stalls.mjs";
import {paperArt,yearPrint,fruitInk,pigment} from "./art.mjs";
import {stagePicture,footlights} from "./playhouse.mjs";

const wood=0x943a1d,honey=0xf9ac44,red=0xe32c1a,white=0xffedca,teal=0x105754,ink=0x382522;
const inkOf=i=>pigment[i]||white;
const lerp=(a,b,k)=>a+(b-a)*k;
const range=(v,start,end)=>clamp((v-start)/(end-start),0,1);
const arc=p=>4*p*(1-p);
function mix(a,b,p,h=0) {
  return [lerp(a[0],b[0],p),lerp(a[1],b[1],p)+h*arc(p),lerp(a[2],b[2],p)];
}
function span(rod,a,b) {
  const u=new T.Vector3(...a),v=new T.Vector3(...b);
  rod.position.copy(u).lerp(v,.5);
  rod.scale.y=Math.max(.001,u.distanceTo(v));
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());
}

export function playProps(scene,cast,dispose) {
  let job,root,render,picks=[];
  function clear(){
    if(root){scene.remove(root);dispose(root);}
    root=null;render=null;picks=[];
  }
  function make(j){
    clear();job=j;
    if(!j)return;
    const b=rooms[j.id];
    const active=b&&!b.through;
    const at=active?local(b.at,b.angle,0,counterTop(b)):[0,0];
    root=new T.Group();
    root.position.set(at[0],active?1.043:0,at[1]);root.rotation.y=active?rad*b.angle:0;scene.add(root);
    // Only session-owned materials enter this group. Actor geometry stays in the cast.
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    function add(draw,place=[0,0,0],choice){
      const obj=sculpt(mat,draw);root.add(obj);obj.position.set(...place);
      if(choice!=null){picks.push(obj);obj.userData.choice=choice;}
      return obj;
    }
    function art(draw,at,width,height=width,tilt=-PI/2,choice){
      const map=texture(400,400,draw);
      const mesh=new T.Mesh(new T.PlaneGeometry(width,height),
        new T.MeshBasicMaterial({map,transparent:true,alphaTest:.12,side:T.DoubleSide}));
      root.add(mesh);mesh.position.set(...at);mesh.rotation.x=tilt;
      if(choice!=null){picks.push(mesh);mesh.userData.choice=choice;}
      return mesh;
    }
    const host=cast.locals.find(p=>p.id===j.id&&p.role!=="gate")?.actor;
    const family=j.id==="dinner"?table.map((_,i)=>cast.locals.find(p=>p.seat===i).actor):null;
    const palm=(other=false,i=1)=>{
      const who=typeof other==="object"?other:other?host:cast.player;
      const get=k=>root.worldToLocal(who.palms[k].getWorldPosition(new T.Vector3()));
      return (i===2?get(0).lerp(get(1),.5):get(i)).toArray();
    };
    const toe=(other=false)=>{
      const who=other?host:cast.player;
      return root.worldToLocal(who.model.localToWorld(new T.Vector3(-.129,.564,.427))).toArray();
    };
    const reach=(other,i,pt,weight=1)=>{
      const who=other?host:cast.player;
      who.reach(i,root.localToWorld(new T.Vector3(...pt)),weight);
    };
    const bag={j,root,add,art,palm,toe,reach,family};
    if(active && !j.beat?.gift && !j.share){
      add(a=>{
        const width=family?3.58:2.28;
        a("box",0x833522,0,.006,0,width,.014,.831);
        a("box",0xe6ab61,0,.015,0,width-.04,.008,.797);
        a("box",0xf6d6a1,0,.021,0,width-.1,.008,.744);
      });
    }
    render=build(bag);
  }
  return {
    pick(ray){
      const hit=ray.intersectObjects(picks,false)[0];
      if(!hit)return {};
      const n=hit.object.userData.choice;
      if(n==="stage")return {stageX:clamp(hit.uv.x*400,29,367)};
      return n==="paper"?{uv:hit.uv.toArray()}:{choice:n};
    },
    update(next,phase,ms,still,stageX){
      if(job!==next)make(next);
      if(!render)return;
      const p=still&&job.beat ? .56 : phase;
      render(p,Math.sin(p*PI),still?0:ms*.001,ms,still,stageX);
    },
    dispose:clear
  };
}

function build(kit){
  const {j,add,palm}=kit;
  const {id,step,parts,beat:b}=j;
  if(j.share||b?.gift){
    const skewer=j.share?j.fruit:b.gift===2?j.fruit:null;
    const plate=j.share?j.dumplings:b.gift===1;
    const tray=add(a=>{
      a("tube",teal,0,0,0,.24,.044,.22);
      a("tube",white,0,.023,0,.226,.018,.204);
      if(skewer){
        const z=plate?.088:0;
        a("tube",honey,0,.081,z,.009,.527,.009,PI/2);
        skewer.forEach((n,i)=>{
          a("ball",fruitInk[n],.082*i-.136,.091,z,.046);
          a("bud",white,.082*i-.116,.123,z+.019,.01);
        });
      }
      if(plate)for(let i=-1;i<=1;i++)dumpling(a,i*.122,.081,skewer?-.082:0,.51);
    });
    return p=>{
      const slide=b?.gift?range(p,.21,.78):.42;
      const pt=mix(palm(false,2),palm(true,2),slide);
      tray.position.set(pt[0],.037+Math.max(0,pt[1]-.063)*(1-arc(slide)),clamp(pt[2]*.62,-.24,.24));
    };
  }
  if(id==="qiao")return candy(kit);
  if(id==="lu"||id==="fan")return pinwheel(kit);
  if(id==="yan")return lantern(kit);
  if(id==="pitch"||id==="jian"||id==="snow")return yard(kit);
  if(id==="drum"&&step<=3){
    const mallet=add(a=>{
      a("tube",wood,0,0,0,.026,1,.026);
      a("tube",honey,0,.33,0,.028,.05,.028);
    });
    const tip=add(a=>a("ball",red,0,0,0,.086));
    return (p,k)=>{
      const hand=palm(false,b?.side??step%2);
      const d=yearDrum;
      const relative=local(d.at,d.angle,b?.rim ? .57 : -.1,d.face+.076);
      const dest=[relative[0],d.y+(b?.rim ? .127 : 0),relative[1]];
      const pt=mix([hand[0],hand[1]+.39,hand[2]-.24],dest,b?.action==="drum"?k:0);
      span(mallet,hand,pt);tip.position.set(...pt);
    };
  }
  if(id==="stone"){
    const [x,z]=stoneAt(j.index);
    const brush=add(a=>{a("tube",wood,0,0,0,.018,1,.018);});
    const pad=add(a=>a("ball",b?.miss?red:ink,0,0,0,.081));
    return (p,k)=>{
      const u=palm(false,1);
      const v=mix([u[0]+.19,u[1]+.15,u[2]],[x+.79,.67+.13*Math.sin(p*PI*3),z],k);
      span(brush,u,v);pad.position.set(...v);
    };
  }
  if(id==="tea"||id==="stage")return theatre(kit);
  if(id==="home"||id==="sweet"||id==="dinner"||id==="cakes")return food(kit);
  if(id==="paper"||id==="ink"||id==="brush")return print(kit);
  if(id==="rabbit"||id==="strings"||id==="cloth")return wardrobe(kit);
  if(id==="sound"&&j.mix){
    const beats=parts.map(v=>add(a=>a("ball",inkOf(v),0,0,0,.071)));
    return (p,k,t)=>beats.forEach((o,i)=>o.position.set(-26.33+.19*i,1.6+.06*Math.sin(3*t+i),23.36));
  }
}

function candy({j,add,palm,reach}){
  const {step,parts,beat:b}=j;
  const flavor=parts[0]||0;
  const dough=add(a=>{
    for(let i=0;i<11;i++){
      const t=i*PI*2/11;
      a("ball",i%2?0xffda87:honey,.098*Math.cos(t),0,.092*Math.sin(t),.068,.158,.067);
    }
    for(let i=0;i<28;i++){
      const t=i*1.37;
      a("bud",[0x97501f,0xff9c1c,0xffe8a1][flavor],Math.sin(t)*.136,Math.cos(5*t)*.074,Math.cos(t)*.142,.013,.021,.01,t);
    }
    a("tube",red,0,.131,0,.047,.053,.047);
  });
  const threads=Array.from({length:6},(_,i)=>Array.from({length:7},()=>
    add(a=>a("tube",i%3===0?0xf7b355:i%3===1?0xffdb8a:0xffedb7,0,0,0,.017,1.18,.017))));
  for(let i=0;i<3;i++)add(a=>{
    a("coat",teal,0,.062,0,.122,.093,.122);
    for(let n=0;n<11;n++)a("bud",[0x9d4d18,honey,white][i],.061*Math.cos(n),.113,.062*Math.sin(n),.038);
  },[-.78,0,(i-1)*.266],i);
  return (p,k,t)=>{
    dough.visible=step>2;
    const u=b?.action==="stir"?.32*Math.sin(p*PI*3):0;
    dough.position.set(u,.19-.052*(step===4?k:0),.04);
    dough.scale.set(1,step===4?1-.33*k:1,1);
    dough.rotation.z=-u*3.4;
    if(step>=3){
      reach(false,1,[u-.094,.276-.08*k,.154]);
      reach(true,0,[u+.069,.206,-.091]);
      reach(false,0,[u+.081,.254-.08*k,.162],k);
    }
    for(const [i,strand] of threads.entries()){
      const side=i%2,a=palm(false,side),d=palm(true,1-side);
      const looseness=.089-.047*k;
      let prev=a;
      for(const [n,o] of strand.entries()){
        o.visible=step<=2;
        if(!o.visible)continue;
        const u=(n+1)/strand.length;
        const q=mix(a,d,u,-looseness);
        const twist=PI*2*(u+i/3)+t*.53;
        q[0]+=.028*Math.sin(twist)*arc(u);
        q[1]=Math.max(.051,q[1]+.026*Math.cos(twist)*arc(u));
        span(o,prev,q);prev=q;
      }
    }
  };
}

function palette(add){
  for(let i=0;i<5;i++)add(a=>{
    a("tube",white,0,0,0,.102,.055,.102);
    a("tube",inkOf(i),0,.032,0,.089,.019,.089);
  },[-.985+i*.221,.059,.239],i);
}
function pinwheel({j,root,add,palm,reach}){
  const fan=j.id==="fan";
  const wheels=[];
  if(!fan)palette(add);
  for(const x of fan?[-.67,0,.67]:[0]){
    const rotor=new T.Group(),stand=new T.Group();
    root.add(stand);stand.add(rotor);
    stand.rotation.y=.92;stand.position.set(x,fan?.384:.435,-.027);
    if(fan){
      rotor.scale.setScalar(.78);
      const hit=add(a=>a("ball",white,0,0,0,.286,.282,.036),[0,0,0],wheels.length);
      hit.visible=false;stand.add(hit);
    }
    add(a=>{
      a("tube",wood,x,.237,-.027,.026,.403,.026);
      a("tube",teal,x,.071,-.027,.17,.093,.17);
      a("tube",honey,x,.126,-.027,.094,.039,.094);
    });
    for(let i=0;i<4;i++){
      const tint=fan?inkOf((i+wheels.length)%5):inkOf(j.parts[i]);
      const blade=add(a=>{
        a("box",tint,.059,.163,0,.181,.284,.028,-.37,.48);
        a("box",j.parts[i]!=null||fan?honey:0xd9b781,-.048,.199,.014,.075,.249,.023,.59,-.46);
        a("bud",white,.08,.221,.052,.025);
      });
      blade.rotation.z=PI*.5*i;rotor.add(blade);
    }
    rotor.add(add(a=>a("ball",fan||j.step>=5?red:honey,0,0,.046,.065)));
    wheels.push(rotor);
  }
  const speed=j.beat?.spin||0;
  const tool=!fan && j.beat?.action==="hammer"?add(a=>a("tube",wood,0,0,0,.019,1,.019)):null;
  const mallet=tool&&add(a=>a("tube",honey,0,0,0,.047,.131,.047,-.82));
  return (p,k,t)=>{
    wheels.forEach((w,i)=>{
      const active=fan&&i===j.beat?.wheel;
      const speedUp=fan?(active?speed:0):speed;
      w.rotation.z=speedUp*PI*2.35*(1-(1-p)**2)+(fan&&j.parts.includes(i)?t*2.32:0);
      if(active)reach(false,0,[(i-1)*.67,.412,.187],k);
      if(j.beat?.action==="cut"){
        const vane=w.children[j.step-1],pt=w.worldToLocal(root.localToWorld(new T.Vector3(...palm(false,0))));
        // Fold a loose coloured vane from the visitor's mitten to the hub.
        const amount=range(p,.08,.64);
        vane.position.copy(pt).multiplyScalar(1-amount);
        vane.scale.y=.53+.47*amount;
      }
    });
    if(tool){
      const hand=palm(false,1);
      const tip=mix([hand[0],hand[1]+.37,hand[2]],[.082,.468,.022],k);
      span(tool,hand,tip);mallet.position.set(...tip);
    }
  };
}
function lantern({j,add,root,palm}){
  palette(add);
  const lamp=new T.Group();root.add(lamp);
  const {step,parts}=j;
  const paper=add(a=>{
    for(let i=0;i<12;i++){
      const v=PI*i/6;
      a("ball",inkOf(parts[0]),.153*Math.cos(v),0,.153*Math.sin(v),.078,.206,.078);
    }
  });
  lamp.add(paper);
  lamp.add(add(a=>{
    for(let i=0;i<12;i++){
      const v=PI*i/6;
      a("bud",honey,.208*Math.cos(v),0,.208*Math.sin(v),.013,.168,.014);
    }
    for(const s of [-1,1]){
      a("tube",honey,0,s*.181,0,.151,.049,.151);
      a("tube",wood,0,s*.213,0,.108,.026,.108);
    }
    if(step>=2)for(let i=-2;i<=2;i++)a("tube",i%2?red:honey,i*.016,-.274,0,.011,.146,.011);
    a("tube",red,0,.274,0,.011,.14,.011);
  }));
  const stick=add(a=>a("tube",wood,0,0,0,.014,1,.014));
  const loop=add(a=>a("tube",honey,0,0,0,.009,1,.009));
  const grip=add(a=>a("tube",honey,0,0,0,.017,1,.017));
  grip.visible=step===4;
  stick.visible=loop.visible=step>=2;
  if(step>=3){
    const tint=new T.Color(inkOf(parts[0]));
    paper.material=new T.MeshLambertMaterial({vertexColors:true,emissive:tint.multiplyScalar(.78)});
    const glow=new T.PointLight(0xffb250,1.05,2.85,1.5);
    lamp.add(glow);
  }
  return (p,k,t)=>{
    const hand=step===4?mix(palm(true,2),palm(false,2),range(p,.16,.9)):palm(true,2);
    const z=step===4?hand[2]:step===3?-.18:0;
    const y=step>=3?.366+k*.098:.233+(step===2?.11:0);
    lamp.position.set(step===4?hand[0]*.7:0,y+.011*Math.sin(3*t),z);
    lamp.rotation.z=.064*Math.sin(t*2.2);
    if(stick.visible){
      const to=[lamp.position.x,y+.367,z];
      // The receiving hand closes around the handle before the other hand lets go.
      const source=palm(true,1),visitor=palm(false,0);
      span(stick,step===4?mix(source,to,range(p,.51,.77)):source,to);
      if(step===4){
        span(grip,mix(to,visitor,range(p,.25,.49)),to);
        grip.visible=p>.25;stick.visible=p<.77;
      }
      span(loop,to,[lamp.position.x,lamp.position.y+.205,z]);
    }
    paper.scale.x=step===1&&j.beat?.action==="pull"?.5+.5*range(p,0,.53):1;
  };
}

export function snowBody(a,color,part=4){
  a("ball",0xe1f5ff,0,.39,0,.391,.393,.39);
  if(part<2)return;
  for(let j=0;j<3;j++)a("bud",ink,-.13,.55-j*.138,.351,.029);
  if(part<3)return;
  snowHead(a);
  snowArms(a);
  if(part===3)return;
  snowScarf(a,color);
  snowHat(a,color);
}
function snowArms(a){
  for(const s of [-1,1])a("tube",wood,s*.402,.571,0,.023,.369,.023,-s*.91);
}
function snowHead(a){
  a("ball",0xfff9ec,0,.891,0,.28,.289,.28);
  for(const s of [-1,1]){
    a("ball",ink,s*.088,.919,.26,.024);
    a("bud",0xf89476,s*.15,.852,.225,.046,.027,.019);
  }
  a("coat",0xff812b,0,.875,.332,.044,.17,.044,0,1.57);
}
function snowScarf(a,color){
  a("tube",inkOf(color),0,.691,0,.286,.092,.286);
  a("box",inkOf(color),.134,.552,.306,.12,.31,.055,.35,.39);
}
function snowHat(a,color){
  a("ball",inkOf(color),0,1.092,0,.232,.136,.232);
  a("tube",honey,0,1.066,0,.245,.049,.245);
  a("bud",white,0,1.24,0,.076);
}
export function pot(a){
  a("tube",teal,0,.103,0,.182,.149,.182);
  a("ball",0x27675f,0,.288,0,.26,.217,.26);
  a("tube",teal,0,.544,0,.133,.252,.133);
  for(const [y,r] of [[.065,.19],[.29,.267],[.547,.14],[.685,.162]])
    a("tube",honey,0,y,0,r,.037,r);
  a("tube",ink,0,.712,0,.127,.019,.127);
  for(const s of [-1,1])a("tube",honey,s*.179,.57,0,.068,.15,.065);
}
export function shuttle(a){
  a("tube",red,0,0,0,.071,.051,.071);a("tube",honey,0,.031,0,.058,.026,.058);
  for(let i=-2;i<=2;i++)a("ball",i%2?0xffcb56:i?0xd8331e:0x21827b,i*.047,.146,0,.034,.132,.029,-i*.36,0,i);
}

// Rotation is about the ball centre. Ground contact is independent of the roll angle.
const sizes=[.47,.73,1,1,1];
export function roll(step,p,rolling,dx=0){
  const active=rolling && step>0 && step<=2;
  const radius=active?lerp(sizes[step-1],sizes[step],range(p,.05,.93)):sizes[step];
  const offset=active?(.388-.113*radius)*Math.sin(p*PI*2)*(dx<0?-1:1):0;
  return {offset,radius,angle:-offset/(.39*radius)};
}
function yard({j,root,add,palm,toe,reach}){
  const {id,step,beat:b}=j;
  if(id==="snow"){
    const pile=add(a=>snowBody(a,null,Math.min(2,step)));
    pile.geometry.translate(0,-.39,0);
    root.position.set(snowAt[0],0,snowAt[1]);root.rotation.y=snowAngle*rad;
    const layer=(draw,y)=>{
      const prop=add(a=>draw(a,j.parts[0]),[0,.014+y,0]);
      prop.geometry.translate(0,-y,0);
      return prop;
    };
    const head=step>=2&&b?.action!=="roll"?layer(snowHead,.891):null;
    const sticks=step>=3?layer(snowArms,.57):null;
    const scarf=step===4?layer(snowScarf,.691):null,hat=step===4?layer(snowHat,1.092):null;
    const wool=scarf?add(a=>a("box",inkOf(j.parts[0]),0,0,0,.077,.107,.266)):null;
    return p=>{
      const {offset,radius,angle}=roll(step,p,b?.action==="roll",b?.dx);
      const r=.39*radius;
      pile.scale.setScalar(radius);
      pile.position.set(offset,.014+r,0);
      pile.rotation.z=angle;
      if(b?.action==="roll"){
        for(const helper of [false,true]){
          const s=helper?1:-1;
          const press=clamp(s*offset*4.54,0,1);
          for(const i of [0,1]){
            const side=(i?1:-1)*s*.12;
            const extent=Math.sqrt((r+(helper?.06:.076))**2-.12**2-(r*.66)**2);
            reach(helper,i,[offset+s*extent,.014+r*1.66,side],press);
          }
        }
      }
      if(head && step<=3){
        const up=step===2?0:b?.action==="catch"?range(p,.088,.765):1;
        head.position.set(...mix([.357,.865,.324],[0,.905,0],up,.134));
        // Keep both of Xue's mittens under the head until the visitor steadies it.
        for(const i of [0,1]){
          const side=i?.144:-.144;
          reach(true,i,[head.position.x+.253,head.position.y-.155,head.position.z+side],1-range(up,.78,1));
          reach(false,i,[head.position.x-.306,head.position.y-.067,head.position.z-side],range(up,.2,.67)*(1-range(p,.762,.91)));
        }
        if(sticks)sticks.scale.setScalar(Math.max(.001,range(up,.61,1)));
      }
      if(scarf && hat){
        // The child flips the hat up. Both mittens release below the chin.
        const dress=range(p,.14,.81),wrap=range(p,.485,.786);
        hat.position.set(...mix([.437,.809,.328],[0,1.106,0],dress,.393));
        hat.scale.setScalar(.74+dress*.26);
        const edge=mix([-.597,.766,.065],[-.305,.696,0],range(p,.098,.583),.028);
        for(const i of [0,1]){
          const side=i?.117:-.117;
          reach(true,i,[hat.position.x+.156,Math.min(.894,hat.position.y-.091),hat.position.z+side],1-range(dress,.122,.32));
          reach(false,i,[edge[0]-.073,edge[1]+.03,edge[2]-side],1-range(p,.669,.888));
        }
        const hand=palm(false,2);
        wool.position.set(hand[0]+.061,hand[1]-.016,hand[2]);
        wool.scale.setScalar(Math.max(.001,1-wrap));
        // Unroll the knitted band round the neck. The loose end drops last.
        scarf.visible=wrap>0;
        scarf.rotation.y=-PI*.5*(1-wrap);
        scarf.geometry.setDrawRange(0,wrap===1?Infinity:Math.round(10*wrap)*6);
      }
    };
  }
  if(id==="pitch"){
    const [x,z]=potAt;
    add(pot,[x,.014,z]);
    const arrow=(x,z)=>add(a=>{
      a("tube",wood,0,0,0,.019,.78,.019);
      a("bud",honey,0,-.38,0,.031,.069,.032);
      a("box",red,0,.295,0,.098,.168,.031);
    },[x,.939,z]);
    for(let i=0;i<step-Number(!!b&&!b.miss);i++)arrow(x-.029+i*.067,z).rotation.z=i?-.197:.137;
    const dart=arrow(0,0);
    return (p,k,t,ms,still)=>{
      const power=b?.power??meterValue(j,ms,still);
      const f=range(p,.27,.89),hand=palm(false,1);
      const end=b?.miss?(power<.5?-.57:.54):0;
      const dx=x-59.16,dz=z-1.29;
      const u=mix([59.16,1.33,1.29],[x+end,b?.miss?.055:.93,z+end*dz/dx],f,1.07);
      dart.position.set(...mix(hand,u,range(p,.19,.3)));
      const pitch=Math.atan2(Math.hypot(dx,dz),4.28*(f*2-1)+.4);
      dart.rotation.set(0,-Math.atan2(dz,dx),
        lerp((power-.5)*.67+1.83,lerp(pitch,b?.miss?1.57:.103,range(f,.76,1)),range(p,.18,.37)),"YXZ");
    };
  }
  const bird=add(shuttle);
  add(a=>{
    for(let i=0;i<14;i++)a("bud",honey,.24*Math.cos(i*PI/7),.031,.24*Math.sin(i*PI/7),.047,.013,.047);
  },[59.28,0,14.26]);
  return (p,k,t,ms,still)=>{
    const u=toe(),v=toe(true);
    const d=Math.abs(meterValue(j,ms,still)-.5)*2;
    let pt;
    if(!b)pt=mix(u,v,d*.46,1.25);
    else if(b.miss)pt=[59.26+.32*k,.105+.32*(1-p),14.66];
    else pt=p<=.73?mix(u,v,range(p,.237,.73),1.45):mix(v,u,range(p,.73,1),1.18);
    bird.position.set(...pt);bird.rotation.z=.23*Math.sin(t*4)+p*PI*2;
  };
}

function theatre({j,add,art,palm}){
  const {parts,step,beat}=j;
  if(j.id==="tea"){
    const cup=add(a=>{
      a("tube",teal,0,0,0,.18,.026,.18);
      a("coat",white,0,.079,0,.113,.128,.113,0,PI);
      a("tube",honey,0,.146,0,.118,.021,.118);
      a("tube",wood,0,.152,0,.099,.016,.099);
    });
    // Slide the saucer along the table, even while the storyteller gestures.
    const block=add(a=>{
      a("box",wood,0,0,0,.176,.086,.113);
      a("box",honey,0,.04,0,.147,.009,.054);
    });
    const kettle=add(a=>{
      a("ball",0x994022,0,0,0,.117,.112,.12);
      a("tube",wood,0,.088,0,.095,.036,.095);
      a("bud",honey,0,.123,0,.031);
      a("tube",wood,-.127,.044,0,.035,.169,.025,.98);
      for(let i=0;i<9;i++)a("bud",wood,.1+.072*Math.sin(i*PI/8),.067*Math.cos(i*PI/8),0,.022);
    });
    const stream=add(a=>a("tube",0xe08c39,0,0,0,.007,1,.007));
    return p=>{
      const passing=step===2&&beat;
      const side=step<2?1:passing?1-2*range(p,.07,.54):-1;
      const x=teaAt[0]+.162*side,z=teaAt[1]+.201*side;
      cup.position.set(x,.901,z);
      const tap=step===1||step===4?Math.sin(Math.PI*p):0;
      block.position.set(teaAt[0]-.275,.931+tap*.19,teaAt[1]+.079);
      const pour=passing?Math.sin(PI*range(p,.38,.99)):0;
      const hand=palm(true,0);
      kettle.position.set(hand[0]+.107,hand[1]+.035,hand[2]+.109);
      kettle.rotation.set(0,2.38,.09+.775*pour,"YXZ");
      kettle.visible=!!passing && p>.38 && p<.99;
      stream.visible=pour>.46;
      if(stream.visible){
        const spout=kettle.localToWorld(new T.Vector3(-.198,.085,0));
        span(stream,spout.toArray(),[x,1.055,z]);
      }
    };
  }
  const picture=art(()=>{},[28.71,2.011,-10.973],2.74,2.44,0,"stage");
  const baton=add(a=>a("tube",wood,0,0,0,.023,1,.023));
  const head=add(a=>a("ball",red,0,0,0,.088));
  const rod=add(a=>a("tube",ink,0,0,0,.009,1,.009));
  const playing=step>3||step===3&&(!beat||beat.miss);
  head.visible=!playing;rod.visible=playing;
  let previous="";
  return (p,k,t,ms,still,dragX)=>{
    const count=Math.max(0,step-3);
    const stepLight=playing&&beat?range(p,0,.77):1;
    const from=beat?.stageX??footlights[count-2]??40;
    const end=footlights[count-1]??40;
    const x=Math.round(dragX??lerp(from,end,stepLight));
    const lit=count-Number(!beat?.miss && stepLight<1);
    const pos=palm(false,1);
    if(playing){
      // Rods stay in both actors' hands. Their far ends follow the same UV as the puppet.
      const tip=28.71+(x/400-.5)*2.74;
      span(baton,pos,[tip-.08,1.42,-10.96]);
      span(rod,palm(true,0),[tip+.18,1.79,-10.96]);
    }else{
      const dest=mix([pos[0]-.19,pos[1]+.28,pos[2]-.176],[26.413,1.29,-9.415],step===3?k:0);
      span(baton,pos,dest);head.position.set(...dest);
    }
    const key=x+":"+lit;
    if(previous===key)return;
    previous=key;
    const map=picture.material.map,c=map.image.getContext("2d");
    c.clearRect(0,0,400,400);
    stagePicture(c,{scene:parts[0]??1,tint:parts[1]??1,spots:lit,guide:playing,player:x,lean:Math.sin(x*.12)});
    map.needsUpdate=true;
  };
}

function dumpling(a,x,y,z,size){
  a("ball",white,x,y,z,.239*size,.137*size,.119*size);
  for(let i=-2;i<=2;i++)a("bud",0xfff5da,x+i*.075*size,y+(.128-.015*Math.abs(i))*size,z,.043*size,.064*size,.053*size);
}
function food({j,add,palm,reach,family}){
  const {id,step,parts,beat}=j;
  if(id==="home"){
    const dough=add(a=>{
      if(step<4){
        a("tube",white,0,.04,0,.31,.042,.31);
        if(step===3)for(let i=0;i<11;i++)a("bud",[0x8da63d,0xd3825a,0x827237][parts[0]],.11*Math.cos(i),.094,.09*Math.sin(i),.069);
      } else {
        a("ball",white,0,.16,0,.339,.167,.154);
      }
    });
    const folds=Array.from({length:Math.max(0,Math.min(5,step-3))},(_,i)=>{
      const pleat=add(a=>a("bud",0xfff9e3,(i-2)*.116,.319-.022*Math.abs(i-2),0,.066,.081,.06));
      dough.add(pleat);
      return pleat;
    });
    const rolling=add(a=>{
      a("tube",wood,0,0,0,.04,.95,.04,PI/2);
      a("tube",honey,0,0,0,.076,.694,.076,PI/2);
    });
    const vapor=add(a=>{
      a("coat",teal,0,.119,0,.272,.166,.272,0,PI);
      a("tube",white,0,.21,0,.287,.038,.287);
      for(let i=-1;i<2;i++)dumpling(a,.126*i,.249,.067*i,.56);
    },[.823,0,-.08]);
    return (p,k)=>{
      const from=step===0?.48:step===1?.74:1;
      const r=beat&&step<=2?from-.26*(1-range(p,.07,.84)):from;
      dough.scale.set(r,1,r);
      rolling.visible=step<3;
      const other=step===2;
      const progress=beat?range(p,.09,.92):1;
      const side=step===0?.235:(other?1:-1)*.235*(progress*2-1);
      const cx=side*-.45;
      rolling.position.set(cx,.161,side);
      rolling.rotation.x=side/.076;
      if(rolling.visible) {
        // Each person receives the roller by its handles on their own half of the board.
        for(let i=0;i<2;i++){
          const s=i===0?1:-1;
          reach(false,i,[cx+.316*s,.222,side+.049],clamp(.72+side*2.7,0,1));
          reach(true,i,[cx-.316*s,.224,side-.049],clamp(.72-side*2.7,0,1));
        }
      }
      if(step>2&&step<=8){
        const folding=beat?.folds||0;
        const at=clamp(step-3-folding*(1-p),0,4);
        if(folding)folds.forEach((o,i)=>{o.visible=i<Math.round(step-3-folding*(1-p));});
        const dx=(at-2)*.112;
        reach(false,0,[dx+.094,.297,.112]);
        reach(false,1,[dx-.068,.338-.083*k,.124]);
        reach(true,0,[dx-.064,.257,-.104]);
      }
      dough.position.y=step===9?k*.3:0;
      if(step===9){dough.position.x=.84*p;dough.scale.setScalar(1-p*.73);vapor.position.y=.038*k;}
    };
  }
  if(id==="sweet"){
    const syrup=add(a=>{
      a("coat",0x482621,0,.124,0,.51,.198,.236,0,PI);
      a("tube",honey,0,.225,0,.539,.037,.262);
      a("tube",0xe98825,0,.249,0,.515,.032,.241);
    },[.555,0,.108]);
    const threads=step===7?[1,3].map(()=>add(a=>a("tube",0xffce58,0,0,0,.007,1,.007))):[];
    const stick=add(a=>a("tube",honey,0,0,0,.014,1,.014));
    const tongs=add(a=>a("tube",wood,0,0,0,.012,1,.012));
    tongs.visible=!!beat&&step<=5;
    const berries=parts.map(v=>add(a=>{
      a("ball",fruitInk[v],0,0,0,.086);
      a("bud",white,.046,.032,.066,.016);
      if(step===7)a("tube",honey,0,-.021,0,.089,.012,.089);
    }));
    const bowls=fruitInk.map((color,i)=>add(a=>{
      a("tube",teal,0,.05,0,.112,.046,.112);
      a("ball",color,0,.127,0,.077);
    },[-.935+(i%2)*.251,0,i<2?-.137:.149],i));
    return (p,k,t)=>{
      const dipping=step===6&&beat&&!beat.miss;
      const dip=dipping?range(p,.04,.68):step>=6?1:0;
      const roll=step===7?range(p,.04,.84):0;
      const rise=range(roll,.6,1);
      const lift=.208*arc(dip)+.239*rise;
      const aim=mix([-.264,.189,.431],[-.112,.371,.355],dip);
      aim[1]+=lift;
      reach(false,0,aim);
      const grip=palm(false,0);
      const tip=mix([.143,.238,-.425],[1.002,.286,-.114],dip);
      tip[1]+=lift+.021*arc(roll);
      span(stick,grip,tip);
      const source=bowls[parts.at(-1)]?.position;
      berries.forEach((fruit,i)=>{
        const target=mix(tip,grip,.119+.143*(4-i));
        if(beat&&i===parts.length-1&&step<=5){
          const pt=mix([source.x,.15,source.z],target,range(p,0,.87),.154);
          const hand=palm(true,0);
          span(tongs,hand,pt);
          fruit.position.set(...pt);
        }else fruit.position.set(...target);
        fruit.rotation.set(.38,dip*1.6,roll*2*PI);
      });
      threads.forEach((thread,i)=>{
        const {x,y,z}=berries[i?3:1].position;
        thread.visible=rise>.22&&p<.98;
        if(thread.visible)span(thread,[x,y-.052,z],[x+.016,.264+range(p,.836,.98)*(y-.317),z]);
      });
      syrup.rotation.y=.49+.02*Math.sin(t*2.2);
    };
  }
  if(id==="cakes"){
    add(a=>{
      a("box",red,0,.091,0,1.267,.132,.654);
      a("box",honey,0,.156,0,1.237,.033,.616);
      for(let i=0;i<4;i++)for(const z of [-.143,.143]){
        const x=(i-1.5)*.312;
        a("box",wood,x,.183,z,.271,.04,.249);
      }
    });
    const pairs=parts.map(id=>add(a=>{
      for(const z of [-.143,.143])pastry(a,id,0,0,z);
    }));
    const tool=add(a=>a("tube",wood,0,0,0,.014,1,.014));
    tool.visible=!!beat;
    return p=>pairs.forEach((pair,i)=>{
      const at=[(i-1.5)*.312,.246,0];
      if(beat&&i===pairs.length-1){
        const left=palm(true,0),target=mix([left[0],left[1]+.06,left[2]],at,range(p,.06,.76),.219);
        span(tool,left,mix(target,left,range(p,.79,1)));
        pair.position.set(...target);
        reach(false,0,[at[0],.288,.198],Math.sin(PI*p));
      }else pair.position.set(...at);
    });
  }
  const start=i=>[dishX[i],.047,.112];
  const items=dishX.map((_,i)=>add(a=>dinnerDish(a,i),start(i),parts.includes(i)?null:i));
  return (phase,k,time,ms,still)=>{
    const {t,index,give}=serving(j,phase,still);
    items.forEach((plate,i)=>{
      if(!parts.includes(i))return;
      const dest=palm(family[i],2);
      dest[1]=Math.max(dest[1]+.09,.097);
      if(i===index && t){
        const from=start(i),pt=mix(from,dest,give,.062);
        const contact=range(t,.205,.364)*(1-range(t,.436,.644));
        for(const side of [0,1])reach(false,side,[pt[0]+(side?-.124:.124),pt[1]+.084,pt[2]+.202],contact);
        plate.position.set(...pt);
      }else plate.position.set(...dest);
    });
  };
}

function print({j,add,art,palm}){
  const {id,parts,step,beat}=j;
  const slope=.31,level=.196,yaw=1.01;
  const support=add(a=>{
    a("box",wood,0,0,0,.853,.035,.842);
    a("box",honey,0,.017,0,.82,.009,.82);
  },[0,level-.026,-.032]);
  support.rotation.set(slope,yaw,0,"YXZ");
  const sheet=art(c=>{
    if(id==="paper")paperArt(c,{pattern:parts[0]??0,color:parts[1]??0,cuts:j.cuts,trim:j.trim});
    else if(id==="ink"){
      c.fillStyle="#ffedb8";c.fillRect(0,0,400,400);
      yearPrint(c,{plates:beat&&!beat.miss?parts.slice(0,-1):parts});
    }else{
      c.fillStyle="#c62d22";c.fillRect(0,0,400,400);
      c.strokeStyle="#ffbf70";c.lineWidth=6;c.strokeRect(12,12,376,376);
    }
  },[0,level,-.032],.785,.785,-PI/2+slope,id==="paper"?"paper":null);
  sheet.rotation.order="YXZ";sheet.rotation.y=yaw;
  if(id==="brush"){
    const imprint=art(c=>{
      c.fillStyle="#ffdc86";c.font="bold 299px STKaiti,serif";c.textAlign="center";c.textBaseline="middle";
      c.fillText("福",200,208);
    },[0,level+.006,-.032],.785,.785,-PI/2+slope);
    imprint.rotation.copy(sheet.rotation);
    const stamp=add(a=>{
      a("box",wood,0,0,0,.288,.19,.288);a("box",honey,0,-.064,0,.291,.022,.291);
      a("tube",red,0,.119,0,.06,.091,.06);
    });
    const handle=add(a=>a("tube",wood,0,0,0,.018,1,.018));
    add(a=>{
      a("tube",teal,0,.068,0,.231,.083,.231);
      a("tube",honey,0,.106,0,.235,.025,.235);
      a("tube",red,0,.115,0,.208,.024,.208);
    },[-.782,0,.01]);
    return p=>{
      const hand=palm(false,0);
      const press=beat?Math.sin(PI*range(p,.04,.83))**2:0;
      const ink=step<2;
      const end=ink?[-.782,.222,.01]:[.025,level+.096,-.016];
      const spot=mix([hand[0]-.18,Math.max(.436,hand[1]+.049),hand[2]-.12],end,press);
      stamp.position.set(...spot);
      stamp.rotation.set(ink?0:slope*press,yaw,0,"YXZ");
      span(handle,hand,[spot[0],spot[1]+.109,spot[2]]);
      imprint.visible=!ink && p>=.424;
    };
  }
  if(id==="ink"){
    const block=add(a=>{
      a("box",wood,0,0,0,.736,.083,.734);
      a("tube",honey,0,.066,0,.065,.4,.065,PI/2);
      a("box",[red,teal,ink][Math.max(0,step-1)],0,-.047,0,.69,.016,.68);
    });
    const handle=add(a=>a("tube",wood,0,0,0,.024,1,.024));
    let transferred=false;
    return (p,k)=>{
      if(!transferred && p>=.455 && !beat?.miss){
        const map=sheet.material.map,c=map.image.getContext("2d");
        c.fillStyle="#ffedb8";c.fillRect(0,0,400,400);
        yearPrint(c,{plates:parts});map.needsUpdate=true;
        transferred=true;
      }
      const pressure=beat&&!beat.miss?k:0,hand=palm(false,1);
      const x=-.823*(1-pressure);
      const y=.123+pressure*(level-.063)+.312*arc(pressure);
      block.position.set(x,y,-.019);
      block.rotation.set(slope*pressure,yaw,0,"YXZ");
      block.scale.setScalar(.71+.29*pressure);
      span(handle,hand,[x,y+.074,-.019]);
    };
  }
  const scissors=add(a=>{
    for(let i=-1;i<=1;i+=2){
      a("box",0xd4dede,0,0,.143,.043,.028,.34,0,0,i*.16);
      a("bud",red,i*.073,0,-.056,.071,.032,.089);
    }
    a("bud",honey,0,.022,.114,.032);
  });
  return (p,k)=>{
    const u=palm(false,1);
    scissors.position.set(u[0],Math.max(.192,u[1]),u[2]);
    scissors.rotation.y=PI-.46+.42*k;
    if(beat?.action==="pull")sheet.scale.x=.43+.57*range(p,.18,.62);
    if(j.result){sheet.position.y=level+.427*k;sheet.rotation.x=-PI/2+slope+1.17*k;}
  };
}

export function flower(a,tint){
  for(let i=0;i<8;i++)a("ball",tint,.114*Math.cos(i*PI/4),.114*Math.sin(i*PI/4),0,.093,.074,.068,PI*i/4);
  a("ball",honey,0,0,.054,.094);
}
function wardrobe({j,add,palm,reach}){
  palette(add);
  const {id,parts}=j;
  if(id==="rabbit"){
    const pet=add(a=>{
      a("box",inkOf(parts[2]),0,.097,0,.437,.137,.309);
      a("coat",inkOf(parts[1]),0,.283,0,.197,.31,.152);
      a("tube",honey,0,.335,0,.19,.061,.158);
      a("ball",white,0,.513,0,.16,.147,.134);
      for(const s of [-1,1]){
        a("bud",white,s*.073,.68,0,.04,.128,.042,-s*.17);
        a("bud",ink,s*.06,.529,.128,.017);
        a("bud",0xf68572,s*.091,.488,.116,.023,.018,.016);
      }
      a("tube",honey,0,.611,0,.142,.055,.137);
      a("tube",wood,.21,.419,-.056,.014,.718,.014);
      a("box",inkOf(parts[0]),.317,.646,-.055,.205,.231,.027);
      a("bud",honey,.315,.646,-.03,.061,.061,.017);
    },[.088,0,.003]);
    const brush=add(a=>a("tube",wood,0,0,0,.014,1,.014));
    const nib=add(a=>a("bud",inkOf(parts.at(-1)),0,0,0,.029));
    return (p,k)=>{
      pet.rotation.y=1.05-.12*k;
      const hand=palm(false,1),pt=mix([hand[0],hand[1]+.39,hand[2]],[[.263,.621,-.21],[.227,.321,.105],[.199,.119,.09]][Math.max(0,parts.length-1)],k);
      span(brush,hand,pt);nib.position.set(...pt);
    };
  }
  const tint=inkOf(parts[0]??0);
  const piece=add(a=>{
    if(id==="strings")flower(a,tint);
    else {
      for(let i=0;i<3;i++)a("box",tint,0,.042*i,0,.453,.041,.232);
      a("box",honey,.148,.041,0,.029,.133,.237);
    }
  });
  const tray=add(a=>{
    a("box",wood,0,0,0,.545,.039,.394);
    a("box",honey,0,.016,0,.531,.016,.369);
    a("box",red,0,.026,0,.513,.012,.359);
  });
  return p=>{
    // They slide the tray over the counter. The guest lifts the gift at their side.
    const side=range(p,.07,.7);
    const here=mix([.169,.051,-.19],[-.206,.051,.202],side);
    tray.position.set(...here);
    reach(true,0,[here[0]-.146,.154,here[2]-.16],1-side);
    reach(false,0,[here[0]+.134,.164,here[2]+.157],side);
    const hand=palm(false,2);
    const pin=id==="strings";
    const pt=mix([here[0],pin?.139:.104,here[2]],[hand[0],hand[1]+.054,hand[2]],range(p,.63,.95),.047);
    piece.position.set(...pt);
    piece.rotation.set(pin?1.24*(1-range(p,.64,.93)):0,pin?.88:0,0,"YXZ");
    piece.scale.setScalar(pin?.77:.93);
  };
}
