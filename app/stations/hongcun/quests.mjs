// Milestones, never a mutable XP balance. A replay, another room and a
// reloaded save all have the same value as the first successful action.
const step=(id,place,xp,name,hint,won)=>({id,place,xp,name,hint,won});
export const story=[
  step("letter","bridge",25,"捞起画桥下的信|A letter under the bridge",
    "阿竹的领头鱼丢了三片金鳞。桥下有只盖着五瓣红梅印的纸船，替他捞起来。|A-Zhu’s lantern lost three scales. Find the paper boat with a five-petal red seal."),
  step("wood","carving",35,"提灯寻三梅|Light up the plum carving",
    "信上写着「梅开三朵，金鳞藏木」。到承志堂，提灯照过木雕，拓下三朵五瓣梅。|“Three blossoms hide a scale.” Light up Chengzhi Hall’s carved panel. Print the three five-petal blossoms."),
  step("bells","trees",40,"听风叩铜铃|An echo in the trees",
    "书签背面刻着两只牛角。村口两棵古树正像牛角，记住风吹铃响的先后。|Twin horns are carved on the bookmark. Find the horn-like trees and echo the wind chimes."),
  step("sluice","canal",45,"分一圳春水|Share the water",
    "铃舌上刻着「八斗水，两家分」。去小巷找三只水桶，给两家各留下四斗。|The clapper reads “Eight measures for two homes.” Use three buckets to leave four measures each."),
  step("craft","lantern",35,"为金鳞扎一盏灯|Build a lantern",
    "三片金鳞齐了。阿竹在工坊等你，扎紧四处竹篾，给鱼披上喜欢的颜色。|Bring three scales to A-Zhu. Tie the four hoops and paint your fish in the studio."),
  step("moon","moon",70,"月沼点睛|Awaken the fish",
    "回到半月形的池边，把梅花、铜铃、水纹依次嵌进鱼身，再为它点睛。|Meet the crescent pond. Fit the blossom, chime and water scales in order, then paint the eye."),
];
export const sides=[
  {id:"ink",name:"书院捎福|Ink and blessings",steps:[
    step("bookplate","academy",15,"落笔写藏书笺|Write a bookplate","方先生把新年第一本书留给了你。去书院写一个字，夹进书里。|Mr Fang saved a book for you. Brush a character to tuck inside.",b=>b.bookplate!==null),
    step("couplet","paper",15,"金墨写春联|Brush a couplet","沿书院西边的巷子找红纸。蘸金墨描春联，再盖上倒福印。|Find the red paper in the lane. Trace the couplet in gold and stamp it.",b=>b.couplet!==null),
    step("post","inn",20,"把春联贴上门|Post the couplet","天井里还有一扇空门，带上春联去民宿，亲手贴好它。|The inn door looks bare. Put up the couplet you made.",b=>b.home.couplet!==null||b.journey.posted),
  ]},
  {id:"table",name:"天井团年|A table for New Year",steps:[
    step("brew","tea",15,"品两泡黄山茶|Brew two cups","汪婆婆的茶，头泡闻香，二泡回甘。去茶庄为团年宴试茶。|Brew two infusions with Granny Wang to choose a tea for the feast.",b=>b.tea!==null),
    step("shop","market",15,"十二券凑三样|Buy three treats","顺着红棚找摊主。带着十二张券，走到三个摊前买齐年货。|Look for the canopies. Spend up to twelve vouchers at three different stalls.",b=>b.done.includes("market")||b.market.length===3),
    step("serve","inn",20,"天井下摆年货|Set the table","年货要带回天井。到民宿把三样摆上桌，给来客留一席。|Bring three treats to the Skywell Inn and lay the table.",b=>b.home.basket.length===3||b.journey.served),
  ]},
  {id:"water",name:"水里的牛|The ox in the water",steps:[
    step("upstream","canal",15,"逆水找月沼|Follow the current","花瓣从哪里漂来？到水圳边，认准上游，沿两道弯找到月沼。|Where did the petals come from? Follow the bends upstream to the pond.",b=>b.water),
    step("ox","shore",15,"拼出牛形村|Find the hidden ox","展开寻牛图，读四条谜面，找出古树、月沼、水圳和南湖各像牛的哪一处。|Open the ox map. Match the four riddles to the landscape.",b=>b.ox===4),
    step("petals","moon",20,"游鱼接八瓣梅|Catch eight petals","让鱼灯顺着水圳游，单次接住八朵梅花。可以选慢流练习。|Guide a fish down the channel. Catch eight blossoms in one run. Gentle mode counts.",b=>b.blossoms>=8),
  ]},
  {id:"drums",name:"灯鼓相和|After the drum",steps:[
    step("greet","trees",15,"给村里人拜年|Bow to a neighbour","到村口给桂婶拜个年，或在路上遇见村民时停下，按「拜年」。|Bow to Aunt Gui by the trees or greet a neighbour on the way.",b=>b.journey.greeted),
    step("drum","corner",15,"辨一辨鼓声|Locate the drums","临水转角传来鼓声。辨左右、看灯穗，敲响同侧的鼓，接住三声回音。|Listen at the waterside bend. Watch the tassels and echo three beats on the matching drums.",b=>b.done.includes("corner")),
    step("parade","lantern",20,"领灯过画桥|Lead the procession","把鱼灯举起来，跟着灯队绕月沼，走到南湖画桥的另一头。|Raise your fish, circle the pond and cross the bridge with the parade.",b=>b.parade),
  ]},
];
const finale=[step("stars","shore",50,"把星光连成鱼|Join the stars",
  "阿竹留了最后一封信。南湖岸上，顺着星光从鱼嘴画到尾巴，让鱼游进夜空。|A-Zhu left a final note. Trace a fish from nose to tail in the sky over South Lake.",b=>b.journey.stars)];
export const chapters=[
  {id:"main",name:"鱼灯寻月|The missing scales",steps:story},...sides,
  {id:"night",name:"星河入湖|A river of stars",steps:finale},
];
export const levels=[
  [0,"初来客|Wayfarer","寻灯信|Lantern letter"],
  [25,"寻灯人|Light seeker","金鱼引路|Golden trail fish"],
  [95,"听泉客|Spring listener","月白灯彩|Moon-white dye"],
  [145,"掌灯人|Light keeper","金鳞相框|Golden scale frame"],
  [250,"引灯使|Lantern guide","星月流苏|Starlight tassel"],
  [420,"守岁人|Night guardian","萤火相随|Firefly companions"],
];
export const fieldIds=["letter","bells","sluice","moon","stars","drum","post","serve"];
export const freshJourney=()=>({chapter:0,greeted:false,served:false,posted:false,stars:false,pin:"main"});
export function readJourney(b,data){
  const j=freshJourney();
  j.posted=b.home.couplet!==null;
  j.served=b.home.basket.length===3;
  if(!data)return j;
  if(Number.isInteger(data.chapter)&&data.chapter>=0&&data.chapter<=story.length){
    j.chapter=Math.min(data.chapter,b.lamp?story.length:story.length-2);
  }
  for(const id of ["greeted","served","posted"])j[id]||=data[id]===true;
  j.stars=j.chapter===story.length&&data.stars===true;
  if(chapters.some(c=>c.id===data.pin)&&(data.pin!=="night"||j.chapter===story.length))j.pin=data.pin;
  return j;
}
export function complete(b,id){
  const {journey:j}=b;
  if(id==="greet")return j.greeted?b:{...b,journey:{...j,greeted:true}};
  if(id==="stars")return j.chapter===story.length&&!j.stars?{...b,journey:{...j,stars:true}}:b;
  if(!id||story[j.chapter]?.id!==id||(id==="craft"&&!b.lamp))return b;
  return {...b,journey:{...j,chapter:j.chapter+1}};
}
export function progress(b){
  let xp=0;
  const paths=chapters.map(c=>{
    const steps=c.steps.map((v,i)=>{
      const done=c.id==="main"?i<b.journey.chapter:v.won(b);
      if(done)xp+=v.xp;
      return {...v,done,index:i,path:c.id};
    });
    return {...c,steps,goal:steps.find(s=>!s.done),count:steps.filter(s=>s.done).length,
      locked:c.id==="night"&&b.journey.chapter<story.length};
  });
  const level=levels.filter(([n])=>xp>=n).length;
  const next=levels[level],floor=levels[level-1][0];
  const current=paths.find(c=>c.id===b.journey.pin&&c.goal&&!c.locked)||
    paths.find(c=>c.id==="night"&&c.goal&&!c.locked)||paths.find(c=>c.goal);
  return {xp,level,next,floor,paths,current,goal:current?.goal,title:levels[level-1][1]};
}
// Dependencies are actual objects. A player may have refunded the third
// treat, or started a side story without having made a lantern yet.
export function destination(goal,b){
  if(!goal)return null;
  if(["parade","petals"].includes(goal.id)&&!b.lamp)return {...story[4],xp:0,helper:true,
    name:"先扎一盏鱼灯|Make a lantern first",hint:"到工坊扎好鱼灯，就能带它出发了。|Make a fish light to take along."};
  if(goal.id==="post"&&b.couplet===null)return {...sides[0].steps[1],xp:0,helper:true};
  if(goal.id==="serve"&&b.market.length!==3)return {...sides[1].steps[1],xp:0,helper:true};
  return goal;
}
