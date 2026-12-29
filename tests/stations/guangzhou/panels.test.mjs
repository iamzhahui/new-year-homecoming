import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {build} from "esbuild";
import Arrival,{illustration,portrait} from "../../../app/stations/guangzhou/arrival.mjs";
import {newLamp,stages} from "../../../app/stations/guangzhou/lamp.mjs";
import {aimPitch,goalFor} from "../../../app/stations/guangzhou/sights.mjs";
import {MarketAssetError,requestMarket} from "../../../app/stations/guangzhou/walk.mjs";
import {createNavigator} from "../../../app/stations/guangzhou/navigation.mjs";
import {defaultItem,restore,stamps} from "../../../app/stations/guangzhou/story.mjs";

// Mount every panel with its real JSX and imports, including paths reached
// from the map rather than the suggested route. No DOM or WebGL is required.
const base=new URL("../../../",import.meta.url);
const zone=JSON.parse(readFileSync(new URL("public/places/guangzhou/walk.json",base))).zones[0];
const api={nav:createNavigator(zone)};
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL("app/stations/guangzhou/",base)),
    contents:["map","crafts","pastimes","keepsakes","gift","party","quest"].map(name=>
      'export * from "./'+name+'.jsx"').join("\n")},
  write:false,bundle:true,format:"esm",platform:"node",jsx:"automatic",loader:{".css":"empty"},
  plugins:[{name:"shared-react",setup(b){
    b.onResolve({filter:/^(react(\/jsx-runtime)?|react-dom|lucide-react)$/},({path})=>
      ({path:import.meta.resolve(path),external:true}));
  }}],
});
const panels=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
const activities={westgate:"Welcome",kumquat:"Kumquat",scroll:"Scroll",flower:"Bouquet",tea:"Tea",
  portrait:"Postcard",crossing:"LanternTrail",bouquet:"Bouquet",orchid:"Vase",blessing:"LuckyPairs",
  print:"Rubbing",home:"Home",photo:"Postcard",book:"Journal",gift:"Gift",guide:"Guide",party:"Party"};
const props={zone,api,pose:{pos:zone.spawn.slice(0,2),yaw:-Math.PI/2,near:"westgate"},clock:{clock:"12:00"},cards:[]};
function render(name,opts){
  return renderToStaticMarkup(createElement(panels[name],{...props,...opts}));
}
const tr=text=>text.split("|")[0];
const both={endpoint:"test",room:{seat:0,code:"TESTABCD",here:"flower",partner:{at:"flower",pos:[0,0]},
  craft:{stems:[0,1,2],vase:0,pattern:0,tied:[false,false],taken:[false,false]}}};

test("all twelve stops and the journal, map, camera, gifts and visit controls render in both languages",()=>{
  const full=restore({...defaultItem,shared:defaultItem.flowers,guest:defaultItem.paper,seals:stamps});
  for(const game of [restore(null),full])for(const language of [0,1]){
    const translate=text=>text.split("|")[language]??text;
    for(const [id,name] of Object.entries(activities)) {
      const html=render(name,{id,from:id,team:{},game,tr:translate});
      assert.ok(html.includes("<button"),name);
      assert.doesNotMatch(html,/undefined|NaN/,name);
    }
  }
});

test("the map reopens with a guided visit, dropped pin or flower slip still selected",()=>{
  const game=restore(null),pose={...props.pose,route:[[31,0],[6,0]]};
  for(const [destination,title] of [["tea","花间茶楼"],["floor","自选落脚点"],["north","灯北·木棉"],["companion","同伴的位置"]]){
    const html=render("Guide",{tr,game,pose:{...pose,destination}});
    assert.match(html,new RegExp(title));
    assert.match(html,/stroke-dasharray/);
    assert.ok(html.includes("带我去"));
  }
});

test("two assigned roles see distinct calligraphy controls and keep their own copy",()=>{
  const game=restore({...defaultItem,sharedPaper:defaultItem.paper});
  const scroll={writer:0,words:0,placed:[],side:1,seal:0,taken:[false,false]};
  for(const seat of [0,1]){
    const team={room:{seat,scroll:{...scroll},here:"scroll",partner:{at:"scroll"}}};
    const opts={team,game,tr};
    const panel=render("JointScroll",opts);
    assert.equal(panel.includes("春满人间"),seat===0);
    assert.equal(panel.includes("羊衔花"),seat===1);
    team.room.scroll.done=true;
    assert.match(render("JointScroll",opts),/收下合写挥春/);
    assert.match(render("Scroll",opts),/和同伴合写/);
    assert.match(render("Home",opts),/合写 · /);
  }
});

test("a guest sees an invitation and cannot edit another player's home",()=>{
  const game=restore({...defaultItem,home:{left:defaultItem.tree}});
  const room={...both.room,house:{ticket:"demo",layout:game.home},incoming:{ticket:"gift",item:game.tree}};
  const opts={game,team:{...both,room},tr};
  assert.match(render("Party",opts),/去同伴家串门/);
  assert.match(render("Party",opts),/收进手账/);
  assert.match(render("Gift",opts),/赠给同游的伙伴/);
  const entry=render("GuestRoom",opts);
  assert.doesNotMatch(entry,/保存布置/);
  assert.match(entry,/在同伴家留影/);
});

test("joint workshop is accessible from the flower stall in an active visit only",()=>{
  const opts={id:"flower",game:restore(null),tr};
  assert.doesNotMatch(render("Bouquet",{...opts,team:{}}),/一起扎年花/);
  assert.match(render("Bouquet",{...opts,team:both}),/一起扎年花/);
  assert.doesNotMatch(render("Bouquet",{...opts,id:"bouquet",team:both}),/一起扎年花/);
  for(const seat of [0,1]) {
    const team={...both,room:{...both.room,seat}};
    const html=render("JointBouquet",{...opts,team});
    assert.match(html,/系上丝带/);
    assert.equal(html.includes("胭脂"),seat===0);
    assert.match(render("Party",{...opts,team}),/一起扎年花/);
  }
});

test("the arrival can paint a local illustration before JavaScript or WebGL",()=>{
  const html=renderToStaticMarkup(createElement(Arrival));
  assert.match(html,/广州 · 越秀/);
  assert.match(html,/木棉灯谜/);
  assert.match(html,/<progress[^>]*aria-label="正在布置花街"/);
  assert.match(html,/data:image\/webp;base64,/);
  assert.doesNotMatch(html,/dialog|<button/);
  for(const src of [illustration,portrait]){
    assert.ok(html.includes(src));
    const webp=readFileSync(new URL("public"+src,base));
    assert.equal(webp.toString("ascii",0,4),"RIFF");
    assert.equal(webp.toString("ascii",8,12),"WEBP");
    assert.ok(webp.length<512*1024);
  }
  const en=renderToStaticMarkup(createElement(Arrival,{en:true}));
  assert.match(en,/The Kapok Lantern/);
  assert.match(en,/Opening the market/);
});

test("each active story step renders on the street without a dialog or a photo requirement",()=>{
  for(const [stage] of stages){
    const game=restore({...defaultItem,lamp:newLamp(0,stage)});
    const goal=goalFor(game.lamp,zone);
    const pose={pos:goal.pos,yaw:goal.yaw*Math.PI/180,pitch:aimPitch(goal.id)};
    for(const i of [0,1]){
      const opts={game,pose,tr:s=>s.split("|")[i]??s};
      const log=render("QuestLog",opts);
      assert.doesNotMatch(log,/undefined|NaN/);
      if(stage==="lit"){
        assert.match(log,/再解一回|Play again/);
        continue;
      }
      const html=render("Quest",opts);
      assert.match(html,/gz-story/);
      assert.match(html,/gz-task-dock/);
      assert.doesNotMatch(html,/dialog|拍照|Photo|undefined|NaN/);
      if(stage==="gate")assert.match(html,/接过灯穗|Take the tassel/);
    }
  }
});

test("the garden gives three choices and keeps the current solution out of navigation",()=>{
  const game=restore({lamp:newLamp(0,"hunt")});
  const far=render("Quest",{game,tr});
  assert.match(far,/去中心花坛/);
  assert.doesNotMatch(far,/灯南|灯西|灯北/);
  const map=render("Guide",{game,tr});
  assert.match(map,/中心花坛/);
  assert.doesNotMatch(map,/灯南|灯西|灯北/);
  assert.equal(map.split("✿").length-1,3);
  for(const side of ["南面","西面","北面"])assert.ok(map.includes('aria-label="'+side+'"'));
  assert.equal(map.split('role="button"').length-1,15);
  const guided=render("Guide",{game,tr,pose:{...props.pose,destination:"north",route:[[31,0],[-18,6.33]]}});
  assert.doesNotMatch(guided,/灯北·木棉/);
  const pose={pos:zone.spots.find(s=>s.id==="crossing").pos,yaw:-Math.PI/2,pitch:0};
  const html=render("Quest",{game,tr,pose});
  for(const direction of ["南面","西面","北面"])assert.ok(html.includes(direction));
  assert.doesNotMatch(html,/取下花笺|gz-pointed/);
});

test("the pocket clues match the tea, blossom, glaze and stamp for each replay",()=>{
  const expected=[
    ["茶票，青底两字","粉红五瓣花样","荔枝皮般的红釉","双羊 · 左下"],
    ["茶票，棕底三字","朱红五瓣花样","青绿的釉色","卷角羊 · 右下"],
    ["茶票，红底两字","金黄细瓣花样","荔枝肉般的白釉","羊衔花 · 右下"],
  ];
  for(const [run,answers] of expected.entries()){
    for(const [i,stage] of ["tea","bud","glaze","stamp"].entries()){
      const game=restore({...defaultItem,lamp:newLamp(run,stage)});
      const clue='aria-label="'+answers[i]+'"';
      assert.ok(render("Quest",{game,tr}).includes(clue));
      assert.ok(render("QuestLog",{game,tr}).includes(clue));
      if(stage==="stamp"){
        game.lamp.cursor=1;
        const next=render("Quest",{game,tr});
        assert.ok(!next.includes(clue));
        assert.match(next,/还记得纸样/);
      }
    }
  }
});

test("the clay pot stays in frame and the stream meets both the lip and the tea surface",()=>{
  for(const [fill,label] of [[0,"0%"],[.639,"63%"],[.64,"64% · 花城"],[.84,"84% · 花城"],[.841,"85%"],[1,"100%"]]){
    for(const on of [true,false]){
      const svg=render("TeaSet",{tea:0,tr,letters:"花城",on,fill});
      assert.ok(svg.includes('aria-label="普洱 '+label+'"'));
      const [left,top,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
      const [tx,ty,deg]=svg.match(/transform="translate\(([\d-]+) ([\d-]+)\) rotate\((\d+)\)"/).slice(1).map(Number);
      const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
      const pot=(x,y)=>[tx+x*c-y*s,ty+x*s+y*c];
      // Knob, handle, foot and spout, including the stroke.
      for(const [x,y] of [pot(0,-42),pot(-65,-20),pot(22,31),pot(84,-18)]){
        assert.ok(x>left&&x<left+w&&y>top&&y<top+h,"cropped pot");
      }
      const stream=svg.match(/d="M([\d.]+) ([\d.]+)Q179 24 179 ([\d.]+)"/);
      assert.equal(!!stream,on);
      if(on){
        const [x,y]=pot(82,-16);
        assert.ok(Math.hypot(x-stream[1],y-stream[2])<1);
        assert.ok(svg.includes('<rect x="76" y="'+stream[3]+'"'));
      }
    }
  }
});

test("the arrival retries a transient response once but never repeats a 404 or cancelled download",async()=>{
  const controller=new AbortController(),signal=controller.signal;
  const requests=[];
  const get=async(url,opts)=>{
    assert.equal(opts.signal,signal);
    requests.push(url);
    return new Response("test",{status:requests.length===1?503:200});
  };
  const model=await requestMarket("main.bin",signal,{request:get});
  assert.equal(await model.text(),"test");
  assert.deepEqual(requests,["/places/guangzhou/main.bin","/places/guangzhou/main.bin"]);
  let count=0;
  await assert.rejects(requestMarket("walk.json",signal,{request:async()=>{
    count++;return new Response(null,{status:404});
  }}),error=>error instanceof MarketAssetError&&/404/.test(error.message));
  assert.equal(count,1);
  controller.abort();
  await assert.rejects(requestMarket("main.bin",signal,{request:get}),{name:"AbortError"});
  assert.equal(requests.length,2);
});

test("a broken download keeps the portrait, retry and exit without blaming the graphics driver",async()=>{
  const {signal}=new AbortController();
  let calls=0;
  await assert.rejects(requestMarket("main.bin",signal,{
    request:async()=>{calls++;throw new TypeError("network");}
  }),error=>error instanceof MarketAssetError&&error.cause instanceof TypeError);
  assert.equal(calls,2);
  let reads=0;
  await assert.rejects(requestMarket("walk.json",signal,{
    request:async()=>new Response('{"truncated":'),
    read:r=>{reads++;return r.json();}
  }),error=>error instanceof MarketAssetError&&error.cause instanceof SyntaxError);
  assert.equal(reads,1);
  for(const en of [false,true]){
    const html=renderToStaticMarkup(createElement(Arrival,{en,onRetry:()=>{},onBack:()=>{}}));
    assert.ok(html.includes(illustration)&&html.includes(portrait));
    assert.ok(html.includes(en?"Check your connection":"检查网络"));
    assert.ok(html.includes(en?"Retry":"重新入街"));
    assert.ok(html.includes(en?"Back to China":"返回九站"));
    assert.match(html,/role="alert"/);
    assert.doesNotMatch(html,/<progress|dialog|WebGL/);
  }
});
