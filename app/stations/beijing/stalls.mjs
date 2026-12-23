import { candyArt, dish, groupPicture, lordRabbit, paperArt, yearPrint } from "./art.mjs";
import { PI } from "./plan.mjs";

const ivory=0xffefcf,gold=0xf9bb55,red=0xc52c20,wood=0x993e25,iron=0x585b5c,blue=0x23536a;
const glaze=[red,0x226260,blue,0xd87535,0xb4415a];
const ink=[0x961c1b,0x197069,0x292329];
const plate=(a,x,z=0)=>{a("tube",ivory,x,1.065,z,.323,.064,.294);a("tube",blue,x,1.088,z,.305,.021,.279);};
const dumpling=(a,x,y,z,tilt)=>{
  a("ball",ivory,x,y,z,.101,.078,.056,0,0,tilt);
  for(let i=-2;i<=2;i++) {
    a("bud",0xfff5dc,x+i*.04*Math.cos(tilt),y+.055-Math.abs(i)*.009,z-i*.04*Math.sin(tilt),.024,.044,.019,0,0,tilt);
  }
};
function kitchen(a) {
  a("box",0xdba567,-.43,1.051,0,1.65,.038,.696);
  for(let i=0;i<4;i++)a("tube",ivory,-.81,1.089+i*.017,.094,.181,.015,.153);
  a("tube",wood,-.69,1.147,-.147,.045,1.025,.045,PI/2);
  a("tube",0xf3c281,-.69,1.147,-.147,.074,.656,.074,PI/2);
  for(const x of [-.15,.117])for(const z of [-.042,.135])dumpling(a,x,1.152,z,x);
  a("tube",0x922923,1.69,1.163,0,.299,.269,.261);
  a("tube",ivory,1.69,1.271,0,.31,.061,.272);
  a("tube",0x556e32,1.69,1.302,0,.265,.048,.233);
  for(let i=0;i<5;i++)a("bud",i%2?0xaab043:0xf4cc62,1.53+i*.08,1.328,(i%3-1)*.096,.063,.027,.061);
  a("tube",wood,1.85,1.486,0,.026,.42,.026,-.365);
  for(const x of [-1.77,.89]){
    plate(a,x);
    for(let i=0;i<6;i++)dumpling(a,x+.17*Math.sin(i),1.17,.165*Math.cos(i),i);
  }
}
function paperTools(a) {
  for(let i=0;i<4;i++)a("box",i%2?red:0xe73c29,-.87,1.056+i*.011,0,.81,.009,.584,0,0,i*.096);
  for(let i=0;i<2;i++){
    const s=i?1:-1;
    a("box",0xbbc5c3,.12,1.055+i*.022,s*.035,.421,.026,.063,0,0,s*.224);
    a("ball",red,.47,1.073,s*.104,.138,.034,.079);
    a("ball",wood,.47,1.098,s*.104,.076,.018,.043);
  }
  a("tube",gold,.27,1.095,0,.043,.047,.043);
  for(const i of [-1,1]){
    a("tube",wood,i*1.62,1.155,0,.22,.252,.196);
    for(let j=0;j<3;j++){
      const x=i*1.62+(j-1)*.147;
      a("tube",glaze[(j+(i+1))%5],x,1.462,0,.083,.687+j*.065,.074,(1-j)*.215);
      a("tube",gold,x,1.474,.001,.09,.053,.082,(1-j)*.215);
    }
  }
}
function woodblocks(a){
  for(let i=0;i<3;i++){
    const x=i*.96-.84;
    a("box",wood,x,1.083,0,.77,.112,.64);
    a("box",ink[i],x,1.149,0,.654,.028,.544);
    for(let j=0;j<6;j++)a("box",0xb17c43,x-.216+.083*j,1.172,.038*Math.cos(j),.035,.028,.24+.147*Math.sin(j));
    a("tube",ink[i],x,1.091,.357,.12,.12,.096);
  }
  for(const s of [-1,1]){
    a("tube",red,s*1.735,1.18,0,.16,.301,.153);
    a("tube",gold,s*1.735,1.28,0,.166,.045,.159);
    for(const j of [-1,0,1]){
      a("tube",0xeeaf64,s*1.735+.086*j,1.53,.022*j,.023,.57,.023,-j*.212);
      a("bud",iron,s*1.735+.153*j,1.837,.022*j,.033,.09,.031,-j*.212);
    }
  }
}
function feast(a,id) {
  a("box",red,0,1.033,0,3.95,.013,.764);
  for(let j=-2;j<=2;j++){
    const x=.78*j;plate(a,x);
    if(j===0) {
      a("ball",0xe39047,x,1.169,0,.245,.067,.135);
      a("bud",0x792915,x-.15,1.209,.08,.017);
      for(const s of [-1,1])a("bud",0xe18131,x+.22,1.162,s*.061,.103,.026,.052,0,0,-.55*s);
      for(let i=0;i<3;i++)a("box",0x689047,x+i*.072-.04,1.237,.014,.022,.012,.157,0,0,-.27);
      continue;
    }
    for(let k=0;k<6;k++){
      const u=x+.152*Math.sin(k),v=.157*Math.cos(k);
      if(j===-1)dumpling(a,u,1.183,v,k);
      else {
        const tint=j===1?0xe88b27:j===2?0x89ad5c:id==="qiao"?0xeccc68:0xd94420;
        a("bud",tint,u,1.194,v,.087,.078,.083);
        a("bud",0x6e8b32,u,1.261,v,.044,.018,.023,.42);
      }
    }
  }
}

// Coordinates are relative to each counter. Every shop is baked into one mesh.
export function stock(a,id) {
  if(id==="west")return kitchen(a);
  if(id==="east")return paperTools(a);
  if(id==="ink" || id==="brush")return woodblocks(a);
  if(["hall","lu","yan","qiao"].includes(id))return feast(a,id);
  for(let i=-2;i<=2;i++){
    const x=i*.756,tint=glaze[i+2];
    if(id==="rabbit") {
      a("coat",tint,x,1.235,0,.23,.378,.18);
      a("ball",ivory,x,1.545,0,.178,.185,.155);
      for(const s of [-1,1]) {
        a("bud",0xffe4d7,x+s*.088,1.75,0,.057,.197,.068,-s*.16);
        a("bud",0x311c1d,x+s*.075,1.526,.15,.017,.024,.012);
        a("bud",gold,x+s*.19,1.33,0,.074,.09,.103);
      }
      a("tube",gold,x,1.64,0,.179,.069,.173);
    } else if(id==="sweet") {
      a("tube",0x91371a,x,1.158,0,.157,.238,.145);
      a("tube",gold,x+.116,1.522,0,.018,.816,.018,-.31);
      for(let j=0;j<4;j++){
        const s=j*.055;
        a("bud",i===1?0xea962c:red,x+s,1.323+j*.143,0,.086);
        a("bud",0xffd176,x+s-.03,1.362+j*.143,.072,.015);
      }
    } else if(id==="cloth"){
      for(let j=0;j<4;j++)a("box",glaze[(j+i+2)%5],x,1.106+.123*j,0,.648,.119,.57);
      a("box",gold,x-.169,1.277,0,.035,.499,.58);
    } else if(id==="strings" || id==="fan"){
      a("coat",tint,x,1.164,0,.163,.259,.156);
      a("tube",wood,x,1.47,0,.018,.416,.018);
      for(let j=0;j<6;j++) {
        const phi=j*Math.PI/3+i*.89,u=x-.132*Math.sin(phi),v=1.692+.132*Math.cos(phi);
        if(id==="fan")a("box",glaze[(j+2+i)%5],u,v,0,.134,.215,.03,phi,.49);
        else a("bud",tint,u,v,0,.086,.125,.053,phi);
      }
      a("ball",gold,x,1.692,.048,.064);
    } else {
      plate(a,x);
      for(let j=0;j<6;j++)a("tube",j%2?0xe7a150:0xbb5728,x+.162*Math.sin(j),1.15,.158*Math.cos(j),.078,.081,.077);
    }
  }
}

const posters={
  rabbit:c=>lordRabbit(c,{paints:[2,0,3]}),
  east:c=>paperArt(c,{pattern:1,color:0,cuts:[[91,.366,2],[138,.389,1]],trim:true}),
  sweet:c=>candyArt(c,{spin:100,fruit:[0,0,2,0,0]}),
  west:c=>dish(c,2,200,200,174),
  ink:c=>yearPrint(c,{plates:[[0,0],[0,0],[0,0]]}),
  lu:c=>dish(c,0),qiao:c=>paperArt(c,{pattern:1}),yan:c=>paperArt(c,{pattern:2})
};
export function wallPicture(c,b,data){
  const {id}=b;
  if(id==="east" && data)return paperArt(c,data);
  if(id==="hall" && data)return groupPicture(c,data);
  if(id==="ink" && data)return yearPrint(c,data);
  if(id==="rabbit" && data)return lordRabbit(c,data);
  if(id==="sweet" && data)return candyArt(c,data);
  if(posters[id])return posters[id](c);
  c.fillStyle="#9a281d";c.font='bold 222px "STKaiti","Songti SC",serif';c.textAlign="center";
  c.fillText(id==="hall"?"福":b.title[0],200,267);
  c.strokeStyle="#b26232";c.lineWidth=6;c.strokeRect(14,14,372,372);
  c.fillStyle="#b72318";c.fillRect(321,301,47,55);
  c.font='bold 33px serif';c.fillStyle="#ffe8ac";c.fillText("京",344,341);
}
