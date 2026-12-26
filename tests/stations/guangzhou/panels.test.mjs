import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {build} from "esbuild";
import {createNavigator} from "../../../app/stations/guangzhou/navigation.mjs";
import {defaultItem,restore,stamps} from "../../../app/stations/guangzhou/story.mjs";

// Mount every panel with its real JSX and imports, including paths reached
// from the map rather than the suggested route. No DOM or WebGL is required.
const base=new URL("../../../",import.meta.url);
const zone=JSON.parse(readFileSync(new URL("public/places/guangzhou/walk.json",base))).zones[0];
const api={nav:createNavigator(zone)};
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL("app/stations/guangzhou/",base)),
    contents:["map","crafts","pastimes","keepsakes","gift","party"].map(name=>
      'export * from "./'+name+'.jsx"').join("\n")},
  write:false,bundle:true,format:"esm",platform:"node",jsx:"automatic",loader:{".css":"empty"},
  plugins:[{name:"shared-react",setup(b){
    b.onResolve({filter:/^(react(\/jsx-runtime)?|lucide-react)$/},({path})=>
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
