import {cameraError,degree,distance,visible} from "./navigation.mjs";

// Unlisted exploration rewards. Only a clue goes on the illustrated map.
// No fast travel, stage stamp or quest arrow resolves a blossom.
export const cinnabar={id:"red",dye:"朱砂|Cinnabar",cloth:"#cf321c",skirt:"#9b1b21"};
export const blooms=[
  {id:"budGate",area:"main",name:"门上花|Gate flower",dye:"月白|Moonlight",cloth:"#e5e1c8",skirt:"#365066",
    pos:[0,-16.288],target:[0,-18.599,2.725],yaw:180,
    clue:"锦里最南头，回身看两只门环上方。|At the south end of Jinli, turn to look above the two door rings."},
  {id:"budWall",area:"main",name:"竹间花|Bamboo flower",dye:"竹青|Bamboo",cloth:"#167462",skirt:"#124540",
    pos:[-15.748,4.953],target:[-15.748,3.211,1.262],yaw:180,
    clue:"西边的红墙竹径，弯道前看外墙低处。|In the red lane before the bend, look low on the outer wall."},
  {id:"budMoon",area:"main",name:"窗里花|Window flower",dye:"鸢尾|Iris",cloth:"#85518b",skirt:"#492856",
    pos:[0,16.573],target:[0,14.028,2.257],yaw:180,
    clue:"绕到戏台背面，月亮窗的中央有一朵。|Go behind the stage. Search the centre of the round window."},
  {id:"budTea",area:"garden",name:"檐下花|Tea flower",dye:"杏黄|Apricot",cloth:"#df9031",skirt:"#833721",
    pos:[-5.766,-5.518],target:[-5.766,-3.763,2.971],yaw:0,
    clue:"站在白梅和茶社中间，抬头看廊檐。|Stand between the white plum and the teahouse. Look up at the eaves."},
  {id:"budQuay",area:"garden",name:"临江花|River flower",dye:"芙蓉|Hibiscus",cloth:"#dd6285",skirt:"#832446",
    pos:[.051,8.676],target:[.051,10.467,.565],yaw:0,
    clue:"从梅下走到北桥石阶前，低头看左手边的栏杆。|Just before the north bridge steps, look down to the railing on your left."},
].map(b=>({...b,kind:"bloom",title:"寻芙蓉|Hidden hibiscus"}));
export const bloomById=Object.fromEntries(blooms.map(b=>[b.id,b]));

export function nearbyBloom(zone,pos,book){
  return blooms.find(b=>b.area===zone.id&&!book.blooms.includes(b.id)&&
    distance(pos,b.pos)<2.096&&distance(pos,b.target)<3.534&&
    (pos[1]-b.target[1])*(b.yaw===0?-1:1)>.179&&visible(zone,pos,b.pos));
}
// Back the lens away from the bracket when the player is flush against a
// wall. Position and facing of the traveller remain unchanged on exit.
export function bloomEye(pos,b){
  const u=Math.max(0,1-Math.abs(pos[1]-b.target[1])/1.55);
  return pos.map((v,i)=>v+(b.pos[i]-v)*u);
}
export function findBloom(book,id){
  if(!Object.hasOwn(bloomById,id)||book.blooms.includes(id))return book;
  const found=[...book.blooms,id];
  return {...book,blooms:found,coat:id,crown:book.crown&&found.length<blooms.length,hairpin:found.length===blooms.length};
}
export function centredBloom(view,aspect,id){
  const [dx,dy]=cameraError(view,bloomById[id].target);
  const unit=Math.tan(degree*view[5]/2);
  // A circular viewfinder in screen pixels, limited by the smaller dimension.
  const radius=Math.atan(Math.min(1,aspect)*unit*.183)/degree;
  const error=Math.hypot(dx*Math.cos(view[4]*degree),dy);
  return {dx,dy,centered:error<=radius,closeness:1-Math.min(1,error/49)};
}
