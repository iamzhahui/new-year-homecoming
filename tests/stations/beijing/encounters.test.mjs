import test from "node:test";
import assert from "node:assert/strict";
import { DoubleSide,Group,PerspectiveCamera,Raycaster,Scene,Vector2,Vector3 } from "three";
import { archive,litHouses,readBook,saveKey,stampCount,valid,writeBook } from "../../../app/stations/beijing/festival.mjs";
import { bearing,distance,height,local,rad,relative,roomAt,rooms,signWalk,sites,table } from "../../../app/stations/beijing/plan.mjs";
import { lookTarget,workMark } from "../../../app/stations/beijing/neighbours.mjs";
import { exchanges,meetingYaw,pairView,tapNeighbour } from "../../../app/stations/beijing/camera.mjs";
import { free,clearLine,sight } from "../../../app/stations/beijing/walk.mjs";
import { shareTreats } from "../../../app/stations/beijing/gifts.mjs";
import { stock } from "../../../app/stations/beijing/stalls.mjs";
import { meetingPoint,offerPoint,people,sculpt } from "../../../app/stations/beijing/people.mjs";
import { pushPoles } from "../../../app/stations/beijing/rink.mjs";
import { footlights } from "../../../app/stations/beijing/playhouse.mjs";
import { playProps,roll } from "../../../app/stations/beijing/playprops.mjs";
import { startJob,cueFor,perform,afterBeat,poses,taleTime,meterValue,meterWidth,stoneAt } from "../../../app/stations/beijing/encounters.mjs";

function run(id,inputs,book={},index=0,draw=()=>{}) {
  let job=startJob(id,book,index,1200),next;
  for(const input of inputs){
    assert.ok(job,id+" ended early");
    const cue=cueFor(job,book);
    assert.ok(cue.hint.includes("|"));
    draw(job);
    next=perform(job,typeof input==="number"?{choice:input}:input,book,job.started+460,true);
    assert.notEqual(next,job,id+" refused input");
    if(next.beat){
      assert.equal(perform(next,{choice:0},book),next,"input while hands are busy");
      assert.ok(next.beat.duration>0);
      draw(next);
    }
    job=afterBeat(next,next.started+1100);
  }
  return next;
}
const gestures={
  qiao:[{dx:81},{dx:-90},1,{dy:41}],lu:[4,3,2,0,{},{dx:-150}],yan:[2,{dy:46},{},{dy:-120}],
  jian:[{},{},{}],pitch:[{},{}],snow:[{dx:81},{dx:-86},{dy:-94},4],
  fan:[{canvas:true,choice:2,dx:134},0,1],brush:[{},{}],strings:[2],cakes:[2,0,3,1],cloth:[3],
  ink:[{dx:84},{dx:-88},{dy:120}],sweet:[0,1,2,3,0,{dy:64},{dx:184}],rabbit:[1,2,4],
  home:[{},{},1,{dx:146},{}],paper:[0,3,{canvas:true,uv:[.5,.836],dx:54},1,4,3],
  dinner:[2,1,3,0],tea:[1,{},{},{},{},{}],stage:[1,0,{},...footlights.map(stageX=>({canvas:true,stageX}))],
  sound:[1,3,4,2],drum:[{stroke:1},0,1,2,0],ice:[1],lane:[2],stone:[2]
};

test("All three households have distinct actions. Sharing, leaving and returning do not overwrite old gifts",t=>{
  const prev=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  t.after(()=>{if(prev)Object.defineProperty(globalThis,"localStorage",prev);else delete globalThis.localStorage;});
  let text=JSON.stringify({qiao:{couplet:0,tone:1,gift:0,visits:4},lu:{couplet:1,gift:2},
    yan:{couplet:2,gift:0},home:{stuffing:0,cooked:true},sweet:{fruit:[0,2,0,1,3],spin:100},
    snow:{done:true,color:5}});
  const store={getItem:k=>k===saveKey?text:null,setItem(k,v){assert.equal(k,saveKey);text=v;}};
  Object.defineProperty(globalThis,"localStorage",{value:store,configurable:true});
  let book=readBook();
  assert.equal(litHouses(book),3);
  assert.equal(book.snow,undefined);
  assert.equal(book.qiao.tone,1);
  const endings=[];
  for(const [id,gift] of [["qiao",1],["lu",2],["yan",0]]){
    const entry=startJob(id,book);
    assert.equal(entry.share,true);
    assert.equal(perform(entry,{canvas:true},book),entry);
    const partial=run(id,[gift,gestures[id][0]],book);
    assert.equal(partial.result,undefined);
    assert.deepEqual(readBook(),book);
    const job=run(id,[gift,...gestures[id]],book);
    assert.equal(job.result.gift,gift);
    assert.equal(afterBeat(job,0),null);
    assert.equal(valid(id,job.result),true);
    endings.push(job.beat.action);
    book=archive(book,id,job.result);
    assert.ok(writeBook(book));
    assert.deepEqual(readBook(),book);
  }
  assert.deepEqual(endings,["hammer","paint","catch"]);
  assert.equal(book.qiao.visits,5);
  assert.deepEqual(book.lu.parts,[4,3,2,0]);
  assert.deepEqual(book.yan.parts,[2]);
  assert.equal(perform(startJob("yan",{sweet:book.sweet}),{choice:1},{sweet:book.sweet}).gift,2);
  assert.equal(valid("lu",{...book.lu,parts:[0,1,2]}),false);
  for(const id of ["jian","pitch","snow","fan","cloth","strings","cakes","brush"]){
    book=archive(book,id,run(id,gestures[id]).result);
    assert.ok(book[id].done);
  }
  assert.ok(writeBook(book));assert.deepEqual(readBook(),book);
  assert.equal(stampCount(book),5);
  assert.equal(book.snow.color,4);
  assert.equal(run("dinner",gestures.dinner,book).result.garment,3);
});

test("Timing, swipes and world-space targets reject misses, preserve progress and allow recovery",()=>{
  for(const id of ["pitch","jian"]){
    const j=startJob(id,{},0,500);
    assert.equal(meterValue(j,500,false),0);
    const miss=perform(j,{}, {},500);
    assert.equal(miss.step,0);assert.equal(miss.beat.miss,true);
    const again=afterBeat(miss,1024);
    assert.ok(meterWidth(again)>meterWidth(j));
    assert.equal(meterValue(again,1024,true),.5);
    assert.equal(perform(again,{}, {},1024+(id==="jian"?462.5:545)).step,1);
  }
  for(const [id,seq] of [["ink",[{dx:-97}]],["qiao",[{dy:89}]],["yan",[3,{dy:-131}]],
    ["snow",[{},{},{dy:69}]],["sweet",[0,1,0,2,1,{dy:-90}]],["dinner",[0]],["lane",[1]],
    ["stone",[2]],["fan",[1,1]],["stage",[1,1,{},{stageX:299,canvas:true}]]]){
    const miss=run(id,seq);
    assert.ok(miss.beat.miss,id);assert.equal(miss.step,seq.length-1,id);
    assert.equal(miss.result,undefined);
  }
  for(const id of ["ink","drum","stage","paper","fan","rabbit","dinner","cakes","strings","sound"]){
    const job=startJob(id);
    if(id!=="ink")assert.equal(perform(job,{canvas:true}),job);
  }
  const first=afterBeat(run("cakes",[2]),1200);
  assert.equal(perform(first,{choice:2}),first);
  assert.deepEqual(run("drum",gestures.drum).route,{task:"drum",value:[1,0,1]});
  assert.deepEqual(run("drum",[1,0,0,1]).parts,[]);
  assert.equal(run("ice",[0]).launch,0);assert.equal(run("sound",[0]).walk,true);
  for(const id of ["lane","stone"])for(let i=0;i<2;i++)
    assert.deepEqual(run(id,[i],{},i).route,{task:id,value:i+1});
  assert.deepEqual(run("paper",gestures.paper).result.cuts,[[134,0,1]]);
  const folded=afterBeat(run("paper",[1,2]),123);
  assert.equal(perform(folded,{choice:3}),folded);
  assert.equal(perform(folded,{choice:4}),folded);
  assert.deepEqual(run("home",gestures.home).result,run("home",[{},{},1,{},{},{},{},{},{}]).result);
  for(const en of [true,false])for(let s=2;s<=5;s++){
    const j={...startJob("tea",{tea:{story:0}}),step:s};
    assert.ok(cueFor(j).listen&&taleTime(j,en)>=4.5);
    assert.equal(j.story,1);assert.ok(poses(j,0,false,1.76).reply);
  }
  assert.equal(startJob("bridge"),null);
});

function mockCanvas(t){
  // Real Three.js scene, skeletons, materials and prop coordinates. Textures are not rasterised in Node.
  const noop=()=>{},context=Object.fromEntries("arc beginPath clearRect ellipse fill fillRect fillText restore rotate save scale stroke strokeRect translate".split(" ").map(k=>[k,noop]));
  context.createRadialGradient=()=>({addColorStop:noop});
  const doc={createElement:()=>({getContext:()=>context})};
  for(const [k,value] of [["document",doc],["Path2D",class {}]]){
    const old=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value});
    t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k];});
  }
}

test("Tapping a visible resident reaches that person, not someone else at the same map pin",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),ray=new Raycaster();
  for(const who of cast.locals){
    const point=meetingPoint(sites.drum.at,who);
    assert.ok(free(point)&&sight(point,who.at),who.name);
    assert.ok(distance(point,who.at)<3.72);
    if(who.role==="gate"){
      assert.equal(roomAt(point),undefined);
      assert.equal(roomAt(meetingPoint(point,cast.locals.find(p=>p.id===who.id&&p.role==="host"))),rooms[who.id]);
    }
    if(who.route){
      const face=bearing(point,who.at);
      assert.equal(meetingYaw(point,who,.46,5.38,true),face);
      for(const aspect of [.46,1.78])assert.ok(Math.abs(meetingYaw(point,who,aspect,5.38,false)-face)>.4,who.name);
    }
  }
  const yard=sites.jian.at,host=cast.locals.find(p=>p.id==="qiao"&&p.role==="host");
  cast.update(yard,2,false,false);
  scene.updateMatrixWorld();
  const cam=new PerspectiveCamera(61,1280/720,.055,286),ndc=new Vector2();
  const tap=(x,y,z,h=1.51)=>{
    cam.position.set(x,y,z);
    cam.lookAt(host.at[0],host.actor.model.position.y+h*host.scale,host.at[1]);
    cam.updateMatrixWorld();ray.setFromCamera(ndc,cam);
    return tapNeighbour(cast.locals,cam,ray,ndc,1280,720);
  };
  assert.equal(tap(56.48,2.03,14)?.name,host.name);
  // Touch the bun at close range, well beyond the old 40 px disc.
  assert.equal(tap(66.42,2,14,1.81)?.name,host.name);
  assert.equal(tap(62,1.9,19),undefined,"a wall blocks the greeting");
  host.actor.model.visible=false;
  assert.notEqual(tap(56.48,2.03,14),host);
  const walker=cast.locals.find(p=>p.route);
  const start=walker.at;
  const mark=meetingPoint(sites.lane.at,walker);
  cast.update(mark,3,false,false,.05,null,null,mark,walker);
  assert.equal(distance(start,walker.at),0);
  cast.update(mark,3.05,false,false,.05);
  assert.ok(distance(start,walker.at)>0);
});

test("Animate every prop with actual mittens, both turn orders, and reduced motion",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),base=scene.children.length;
  const props=playProps(scene,cast,group=>group.traverse(o=>o.geometry?.dispose()));
  function draw(job){
    const {id,index}=job;
    const pos=id==="lane"?signWalk[index]:id==="stone"?stoneAt(index):workMark(id);
    for(const [phase,still] of [[0,false],[.25,false],[.51,false],[.75,false],[1,false],[.5,true]]){
      const motion=poses(job,phase,still,phase*1.24);
      const heading=bearing(pos,lookTarget(id));
      cast.update(pos,2,still,false,.016,null,motion);
      cast.player.model.position.set(pos[0],.016,pos[1]);
      cast.player.pose(2,1.4,heading,0,0,false,motion.player);
      props.update(job,phase,1823,still);
      scene.updateMatrixWorld();
      assert.equal(scene.children.length,base+1);
      const root=scene.children.at(-1);
      root.traverse(obj=>{
        assert.ok(obj.matrixWorld.elements.every(Number.isFinite),id+" · "+job.step+" invalid matrix");
      });
      for(const actor of [cast.player,cast.locals.find(p=>p.id===id&&p.role!=="gate").actor]){
        for(const palm of actor.palms)assert.ok(palm.matrixWorld.elements.every(Number.isFinite),id);
      }
      if(id==="snow"&&job.beat?.action==="roll"&&!still){
        const r=roll(job.step,phase,true,job.beat.dx);
        assert.ok(Math.abs(root.children[0].position.y-.39*r.radius-.014)<1e-6);
        if(phase===.25||phase===.75)
          assert.equal(motion.reply.weight>motion.player.weight,r.offset>0);
      }
    }
  }
  for(const id of Object.keys(sites)){
    if(id==="bridge")continue;
    const last=run(id,gestures[id],{},id==="lane"||id==="stone"?2:0,draw);
    if(!last.route&&last.launch==null)assert.ok(valid(id,last.result),id);
    assert.equal(afterBeat(last,0),null);
  }
  run("qiao",[1],{home:{cooked:true}},0,draw);
  run("pitch",[{},{choice:1}],{},0,draw);
  props.update(null);assert.equal(scene.children.length,base);
  props.dispose();
  const chair=new Group();chair.add(new Group(),new Group());scene.add(chair);
  for(const actor of [cast.player,cast.guest(2,.78),cast.guest(4,.95),cast.guest(6,.87)]){
    const child=actor.model.scale.x===.78;
    chair.scale.setScalar(child?.87:1);
    actor.model.position.set(13.5,child?-.31:-.296,32);
    chair.position.set(13.5,-.236,32);
    for(const a of [-.46,0,.27,.5]){
      chair.rotation.y=Math.PI-a;
      actor.pose(2,.33,a,.9,0,true);pushPoles(actor,chair,a);
      for(let i=0;i<2;i++){
        const handle=chair.children[i].getWorldPosition(new Vector3());
        const hand=actor.palms[i].getWorldPosition(new Vector3());
        assert.ok(hand.distanceTo(handle)<.004,"pole separated from hand");
        assert.ok(Math.abs(chair.children[i].localToWorld(new Vector3(0,-.95,0)).y+.21)<.002);
      }
    }
  }
});

const world=o=>o.getWorldPosition(new Vector3());
test("Hold the sugar skewer until actual handoff and let the neighbour carry it away",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),give=shareTreats(scene,cast);
  const base=scene.children.length,fruit=[2,1,3,0,2],gate=sites.lu.at;
  const host=cast.locals.find(p=>p.id==="lu"&&p.role==="host");
  const who=cast.locals.find(p=>p.id==="lu"&&p.role==="gate");
  assert.equal(offerPoint(workMark("lu"),host),null);
  assert.equal(offerPoint(sites.drum.at,who),null);
  const pos=offerPoint(gate,who);
  assert.ok(pos&&clearLine(gate,pos)&&clearLine(pos,gate));
  function pass(k){
    const social={who,...exchanges("give",k*2.34,false,distance(pos,who.at)/(.95+who.scale))};
    cast.update(pos,1,false,false,.016,social);
    cast.player.model.position.set(pos[0],height(pos)+.016,pos[1]);
    cast.player.pose(1,1,bearing(pos,who.at),0,0,false,social.player);
    give(social,k*2340,fruit,false);
    return scene.children.at(-1);
  }
  const start=pass(.36);
  assert.ok(world(start).distanceTo(world(cast.player.palms[1]))<.001);
  give(null,845,fruit,false);
  assert.equal(scene.children.length,base);
  assert.ok(!who.treat);
  const middle=pass(.51);
  assert.ok(world(middle).distanceTo(world(cast.player.palms[1]))<.116);
  assert.ok(world(middle).distanceTo(world(who.actor.palms[0]))<.116);
  assert.ok(world(cast.player.head).distanceTo(world(who.actor.head))>.64);
  const end=pass(.78);
  assert.ok(who.treat>21000);
  assert.equal(offerPoint(gate,who),null);
  cast.update(gate,4,false,false);
  give(null,4000,fruit,false);
  assert.ok(world(end).distanceTo(world(who.actor.palms[0]))<.001);
  give(null,4010,fruit,true);assert.equal(end.visible,false);
  give(null,4020,fruit,false);assert.equal(end.visible,true);
  give(null,who.treat+1,fruit,false);
  assert.equal(scene.children.length,base);
  assert.deepEqual(offerPoint(gate,who),pos);
});

test("The person waving at dinner receives and holds that dish, then returns to work",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),pos=workMark("dinner");
  const props=playProps(scene,cast,()=>{});
  const family=table.map(seat=>cast.locals.find(p=>p.role==="host"&&p.id===seat.id));
  const homes=family.map(p=>p.at);
  const gate=cast.locals.find(p=>p.id==="yan"&&p.role==="gate"),before=gate.at;
  let job=startJob("dinner");
  for(const dish of [2,1,3,0]){
    const ask=poses(job,0,false,.65);
    assert.deepEqual(ask.family.map((pose,i)=>pose.action==="wave"?i:-1).filter(i=>i>=0),[dish]);
    assert.equal(cueFor(job).person,family[dish].name);
    job=perform(job,{choice:dish});
    for(const phase of [0,.29,.5,.7,.89,1]){
      const motion=poses(job,phase,false);
      cast.update(pos,1,false,false,.016,null,motion);
      const x=pos[0]+(rooms.dinner.at[0]+motion.servingX-pos[0])*motion.step;
      assert.ok(free([x,pos[1]]));
      cast.player.model.position.set(x,.059,pos[1]);
      cast.player.pose(1,0,bearing(pos,lookTarget("dinner"))*(1-motion.step),0,0,false,motion.player);
      props.update(job,phase,2345,false);
      assert.equal(gate.at,before);
      assert.ok(family.every((p,i)=>p.atTable && p.at===table[i].at));
      if(phase===1){
        assert.equal(motion.step,0);
        const plates=scene.children.at(-1).children.slice(-4);
        for(const i of job.parts){
          const [left,right]=family[i].actor.palms;
          const centre=world(left).lerp(world(right),.5);
          const offset=world(plates[i]).sub(centre);
          assert.ok(Math.hypot(offset.x,offset.z)<.001);
          assert.ok(offset.y>.074&&offset.y<.107);
          assert.ok(plates[i].visible);
        }
      }
    }
    if(job.result)assert.deepEqual(job.result.dishes,[2,1,3,0]);
    job=afterBeat(job,2000);
  }
  assert.equal(job,null);
  props.update(null);
  for(const [i,p] of family.entries()){
    if(p.id==="dinner")continue;
    cast.update(workMark(p.id),2,false,false);
    assert.ok(!p.atTable&&p.actor.model.visible);
    assert.equal(p.at,homes[i]);assert.equal(cast.nearest(workMark(p.id)),p);
  }
});

test("The child and visitor use their mittens, not their faces, to roll and stack the snow",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),props=playProps(scene,cast,()=>{});
  const helper=cast.locals.find(p=>p.id==="snow").actor;
  const pos=workMark("snow");
  let job=startJob("snow");
  for(const input of [{dx:86},{dx:-78},{dy:-73},{choice:3}]){
    job=perform(job,input);
    const gap=[Infinity,Infinity];
    for(let k=0;k<=40;k++){
      const phase=k/40,motion=poses(job,phase,false);
      cast.update(pos,2,false,false,.016,null,motion);
      cast.player.model.position.set(pos[0],.016,pos[1]);
      cast.player.pose(2,0,bearing(pos,lookTarget("snow")),0,0,false,motion.player);
      props.update(job,phase,1111,false);
      const [pile,head]=scene.children.at(-1).children;
      const ball=world(head||pile),r=head?.28:pile.scale.x*.39;
      for(const [i,actor] of [cast.player,helper].entries()){
        const hat=actor.head.localToWorld(new Vector3(0,.076,0));
        const chin=actor.head.localToWorld(new Vector3(0,-.093,.16)),s=actor.model.scale.x;
        assert.ok(hat.distanceTo(ball)>r+.29*s);
        assert.ok(chin.distanceTo(ball)>r+.144*s);
        for(const palm of actor.palms){
          assert.ok(world(palm).distanceTo(hat)>.39*s);
          gap[i]=Math.min(gap[i],world(palm).distanceTo(ball)-r-.088*s);
        }
      }
    }
    if(job.step<=3)for(const g of gap)assert.ok(g>-.036&&g<.065,"mitten clearance "+g);
    job=afterBeat(job,421);
  }
});
test("Waves and bows stay above the counter with the actual merchandise in place",t=>{
  mockCanvas(t);
  const scene=new Scene(),cast=people(scene),ray=new Raycaster();
  cast.mat.side=DoubleSide;
  for(const [id,b] of Object.entries(rooms)){
    if(b.through)continue;
    const shelf=sculpt(cast.mat,a=>stock(a,b.id));
    const at=local(b.at,b.angle,0,-b.depth*.248);
    shelf.position.set(at[0],.007,at[1]);shelf.rotation.y=b.angle*rad;shelf.updateMatrixWorld();
    for(const pos of [workMark(id),b.at]){
      cast.update(pos,1,false,false);
      const who=cast.nearest(pos);
      assert.ok(who&&(who.atTable||who.id===id),id);
      for(const kind of ["wave","bow"])for(const aspect of [390/844,1280/720]){
        const v=pairView(pos,who.at,-b.angle*rad,aspect,kind);
        assert.ok(v,id);
        const eye=new Vector3(v.eye[0],v.y,v.eye[1]);
        for(const t of [.72,.97,1.12,1.34]){
          const greeting={who,...exchanges(kind,t,false,distance(pos,who.at)/(.95+who.scale))};
          for(const m of [greeting.player,greeting.reply])m.counter=m.rest=true;
          cast.update(pos,1,false,false,.016,greeting);
          cast.player.model.position.set(pos[0],.059,pos[1]);
          cast.player.pose(1,1,bearing(pos,who.at),0,0,false,greeting.player);
          for(const actor of [who.actor,cast.player]){
            const hands=kind==="wave"?actor.palms.slice(1):actor.palms;
            for(const joint of [actor.head,...hands]){
              const point=world(joint);
              ray.far=eye.distanceTo(point)-.04;
              ray.set(eye,point.clone().sub(eye).normalize());
              assert.equal(ray.intersectObject(shelf,false).length,0,id+" "+kind+" obscured");
              if(joint===actor.head)continue;
              const s=actor.model.scale.x;
              assert.ok(point.distanceTo(world(actor.head))>.337*s,id+" hat");
              const [,depth]=relative([point.x,point.z],b);
              if(Math.abs(depth+1.47*b.depth/6)<.53*b.depth/6+.078)
                assert.ok(point.y>1.05+.085*s,id+" counter");
            }
          }
        }
      }
    }
    shelf.geometry.dispose();
  }
});
