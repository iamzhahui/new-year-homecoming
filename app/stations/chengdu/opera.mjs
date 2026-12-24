import {clamp,smooth} from "./daylight.mjs";

// A game of mirroring stage silhouettes. The physical mechanics of face
// changing stay offstage. A new move is appended to each successful round.
export const moves=["展扇|Fan","拂袖|Sweep","亮相|Pose"];
export const masks=[
  {color:"#cf241b",accent:"#f69d24",name:"丹霞|Vermilion"},
  {color:"#146497",accent:"#54d9d4",name:"碧波|Kingfisher"},
  {color:"#1c705a",accent:"#f5dc55",name:"竹影|Bamboo"},
  {color:"#261931",accent:"#df5241",name:"夜锦|Brocade"},
];

export function lessonStart(advanced=false,random=Math.random){
  const steps=[];
  while(steps.length<(advanced?6:4)){
    const options=[0,1,2].filter(i=>i!==steps.at(-1));
    if(steps.length===3&&new Set(steps).size<3)steps.push(options.find(i=>!steps.includes(i)));
    else steps.push(options[Math.floor(random()*options.length)]);
  }
  return {advanced,steps,round:1,size:steps.length-2,index:0,phase:"watch",age:0,
    misses:0,replays:0,shown:-1,guided:false};
}
function setPhase(run,phase,move=-1){
  run.phase=phase;
  run.age=0;
  run.shown=move;
  return phase;
}

export function answer(run,move){
  if(run.phase!=="recall"||!Number.isInteger(move)||move<0||move>=moves.length)return;
  if(move===run.steps[run.index])return setPhase(run,"match",move);
  run.misses++;
  return setPhase(run,"miss",move);
}
export function repeatLesson(run){
  if(run.phase!=="recall")return;
  run.replays++;
  run.index=0;
  return setPhase(run,"watch");
}
export function lessonDuration(run){
  if(run.phase==="watch")return run.advanced?.81:1.145;
  if(run.phase==="match")return .647;
  if(run.phase==="miss")return 1.19;
  return .986;
}
export function lessonTick(run,dt){
  if(run.phase==="recall"||run.phase==="won")return;
  run.age+=dt;
  if(run.age<lessonDuration(run))return;
  if(run.phase==="watch"){
    if(++run.index<run.size)return setPhase(run,"watch");
    run.index=0;
    return setPhase(run,"recall");
  }
  if(run.phase==="miss"){
    run.index=0;
    return setPhase(run,"watch");
  }
  if(run.phase==="match"){
    if(++run.index<run.size)return setPhase(run,"recall");
    return setPhase(run,"together",run.shown);
  }
  if(run.round===3)return setPhase(run,"won",run.shown);
  run.index=0;run.size++;run.round++;
  return setPhase(run,"watch");
}
export function lessonPose(run,still){
  if(!run)return {master:-1,guest:-1,weight:0};
  const show=run.phase==="watch";
  const together=run.phase==="together"||run.phase==="won";
  const u=clamp(run.age/lessonDuration(run));
  const weight=still||together?1:smooth(0,.238,u)*(1-smooth(.769,1,u));
  return {master:show?run.steps[run.index]:together?run.shown:-1,
    guest:show?-1:run.shown,weight};
}
export function lessonPoints(run){
  if(run.phase!=="won")return 0;
  return Math.max(40,100-run.misses*7-run.replays*3-(run.guided?15:0));
}
export function passLesson(book,run){
  const score=lessonPoints(run);
  if(!score||!book.done.includes("5"))return book;
  const key=run.advanced?"encore":"lesson";
  if(run.advanced&&!book.lesson)return book;
  return {...book,[key]:Math.max(book[key],score),crown:true,hairpin:false};
}
