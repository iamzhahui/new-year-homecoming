import { WALK_KEYS, editableOrModified, travelAction } from "../../station-ui/travel-controls.mjs";
import { moonPoint, onLamp, bellHit, closest, cups, drums, gripsRope, shelfDrop } from "./touch.mjs";
import { ready } from "./quest.mjs";
import { matched } from "./play.mjs";

export function bind(canvas,game,display,signal,callbacks) {
  const on=(obj,event,fn)=>obj.addEventListener(event,fn,{signal});
  const active=new Map();
  const {project}=display;
  const act=game.change;
  const rect=()=>canvas.getBoundingClientRect();
  function clear() {active.clear();game.release();}
  on(window,"blur",clear);
  on(document,"visibilitychange",()=>{clear();game.audio.setLevels();});

  function touch(p,x,y) {
    const s=game.round,{width:w,height:h}=rect();
    if(s.id==="moon")act("star",moonPoint(x,y,w,h));
    if(s.id==="bells" && s.stage==="choose") {
      const note=bellHit(x,y,w,h);
      if(note>=0 && note!==p.note)act("note",note);
      p.note=note;
    }
  }
  on(canvas,"pointerdown",e=>{
    if (e.button!==0 || game.paused) return;
    game.audio.resume();
    canvas.setPointerCapture(e.pointerId);
    const s=game.round;
    const {left,top,width:w,height:h}=rect();
    const x=e.clientX-left,y=e.clientY-top;
    const p={x,y,startY:y,dist:0,turn:0,t:performance.now(),round:s,stage:s?.stage,side:Number(x>w/2)};
    active.set(e.pointerId,p);
    if(!s){
      p.grip=display.onGrip(x,y,w,h);
      if(p.grip){
        p.canCast=game.book.reunited && game.book.done.includes("waltz");
        return;
      }
      const spirit=game.spirit;
      if(spirit && closest([spirit.at],project,e.clientX,e.clientY,Math.max(36,Math.min(w,h)*.23))===0)
        p.focus=game.focus(spirit.id);
      return;
    }
    if(s.done)return;
    p.lamp=onLamp(x,y,w,h,s.id==="gate");
    if(s.id==="river")p.rope=gripsRope(s,e.clientX,e.clientY,project,Math.max(38,Math.min(w,h)*.091));
    if(s.id==="house")p.fruit=closest([[-68,25.59,1.92-.38*s.dip]],project,e.clientX,e.clientY,
      Math.max(44,Math.min(w,h)*.22))===0;
    if(s.id==="stage"){
      const pad=closest(drums,project,e.clientX,e.clientY,Math.max(38,Math.min(w,h)*.158));
      if(pad>=0)act(s.stage==="choose"?"listen":"pad",pad);
    }
    if(s.id==="slide" && s.stage==="sliding")act("push",s.duo?p.side:0);
    touch(p,x,y);
  });
  on(canvas,"pointermove",e=>{
    const p=active.get(e.pointerId);
    if (!p || game.paused || p.round!==game.round) return;
    const {left,top,width:w,height:h}=rect();
    const x=e.clientX-left,y=e.clientY-top;
    const dx=x-p.x, dy=y-p.y, length=Math.hypot(dx,dy);
    if(p.focus) {
      if(length<=16)return;
      game.unlight();
      p.focus=false;
    }
    p.dist+=length;p.turn+=dx;
    const s=game.round;
    if(!s && p.canCast){p.x=x;p.y=y;return;}
    if (!s)game.drag(dx,dy);
    else if(!s.done){
      const size=Math.min(w,h);
      if(s.id==="bells" || s.id==="moon"){
        // Coalesced events should not leap over a string or a star.
        const count=Math.min(80,Math.ceil(length/9));
        for(let i=1;i<=count;i++)touch(p,p.x+dx*i/count,p.y+dy*i/count);
      }
      if(s.id==="gate" && p.lamp && s.selected==null)act("lift",(p.startY-y)/(.19*size));
      if(s.id==="gift") {
        if(s.stage==="shelf"){
          act("carry",shelfDrop(e.clientX,e.clientY,project).t);
        } else if(p.lamp)act("turn",s.turn+dx*.009);
      }
      if((s.id==="fish" && !s.ram) || s.id==="wheel")act("pan",s.angle-dx*.0046);
      if(s.id==="tree" && Math.abs(p.turn)>32) {
        act("turn",Math.sign(p.turn));p.turn=0;
      }
      if(s.id==="river" && p.rope && !p.hauled){
        const amount=(y-p.startY)/(.16*size);
        act("tension",amount);
        if(amount>=1)p.hauled=true;
      }
      if(s.id==="waltz" && s.stage==="skate")act("glide",[s.duo?p.side:0,length/(.59*size)]);
      if(s.id==="house" && p.fruit){
        if(p.stage==="choose")act("lower",(y-p.startY)/(.14*size));
        if(p.stage==="shell" && p.dist>size*.067) {
          act("knock",[0,1,2,3,4].find(n=>!s.cracks.includes(n)));p.dist=0;
          p.chipped=true;
        }
      }
    }
    p.x=x;p.y=y;
  });

  on(canvas,"pointerup",e=>{
    const p=active.get(e.pointerId);
    if (!p) return;
    active.delete(e.pointerId);
    if(p.focus){game.unlight();return;}
    const s=game.round;
    if(p.round!==s || game.paused || s?.done)return;
    const {top,width:w,height:h}=rect();
    const y=e.clientY-top;
    const tap=p.dist<8;
    if(!s){
      if(p.canCast && p.startY-y>.12*Math.min(w,h))game.raiseLamp(true);
      else if(tap && p.grip)game.raiseLamp();
      else if(tap)display.point(e.clientX,e.clientY);
      return;
    }
    switch(s.id){
      case "gift":
        if(s.stage==="shelf"){
          const {slot}=shelfDrop(e.clientX,e.clientY,project);
          act("carry",null);
          if(slot>=0){act("shelf",slot);act("place");}else act("miss");
        } else if(tap && p.lamp){
          if(s.tied)act("setDown");else act("stick");
        }
        break;
      case "gate":
        if(tap && p.lamp)act("stick");
        act("lift",0);break;
      case "river":
        if(!p.rope)act("miss");
        act("tension",0);break;
      case "tree":
        if(matched(s) && tap)act("ignite");
        else if(tap)act("turn",1);
        break;
      case "bells":
        if(s.notes.length===7 && p.startY-y>40)act("listen");break;
      case "house":
        if(p.stage==="choose")act("lower",0);
        else if(p.stage==="shell" && p.fruit && !p.chipped && tap) {
          const centre=project([-68,25.59,1.54]);
          const pick=Math.floor((Math.atan2(e.clientY-centre.y,e.clientX-centre.x)+Math.PI)*5/(2*Math.PI))%5;
          act("knock",[0,1,2,3,4].map(i=>(i+pick)%5).find(n=>!s.cracks.includes(n)));
        } else if(p.stage==="serve") {
          const drink=closest(cups,project,e.clientX,e.clientY,Math.max(32,h*.103));
          if(drink>=0)act("pour",drink);
        }
        break;
      case "frost":
        if(p.startY-y>24 || Math.abs(p.turn)>36){
          const side=p.turn<0?-1:1;
          const length=Math.hypot(p.turn,p.startY-y);
          act("throw",side*(.74+length/Math.min(w,h)*.83));
        }
        break;
      case "top":
        if (Math.abs(p.turn)>13) {
          const rate=p.turn/Math.max(55,performance.now()-p.t);
          act("flick",Math.sign(rate)*Math.max(.41,Math.abs(rate)*1.36));
        } else if(tap)act("flick",s.sign);
        break;
      case "slide":if(s.stage==="choose" && p.startY-y>30)act("start");break;
      case "waltz":if(s.stage==="choose" && p.dist>30)act("start");break;
    }
  });
  on(canvas,"lostpointercapture",e=>{
    const p=active.get(e.pointerId);
    if(!p)return;
    if(p.focus)game.unlight();
    if(p.round===game.round) {
      act("lift",0);act("tension",0);act("lower",0);act("carry",null);
    }
    active.delete(e.pointerId);
  });
  on(window,"keyup",e=>{
    game.keys.delete(e.code);
    if(e.code==="KeyF"||e.code==="KeyE")game.unlight();
    if (["KeyA","KeyL"].includes(e.code)) act("release",Number(e.code==="KeyL"));
  });
  on(window,"keydown",e=>{
    if (e.defaultPrevented || editableOrModified(e)) return;
    if (travelAction(e,{back:callbacks.back})) return;
    if (game.paused || e.target?.matches("input,select,textarea")) return;
    if (["Space","Enter"].includes(e.code) && e.target?.matches("button"))return;
    if (e.repeat) return;
    game.audio.resume();
    const s=game.round, n=Number(e.key)-1;
    if (!s) {
      const interact=()=>{
        if(game.spirit)return game.focus(game.spirit.id);
        if(game.near==="tree" && ready(game.book) && !game.book.reunited)return game.begin("moon");
        if(game.near)return game.begin(game.near);
      };
      if(travelAction(e,{interact,companion:interact,map:callbacks.map,journal:callbacks.book,photo:callbacks.shot}))return;
      if(e.code==="KeyL")return game.raiseLamp(e.shiftKey);
      if(WALK_KEYS.includes(e.code))e.preventDefault();
      else if(e.code!=="ShiftLeft"&&e.code!=="ShiftRight")return;
      game.keys.add(e.code);
      return;
    }
    if (s.done) { if(e.code==="KeyF")game.leave();return; }
    if(s.id==="gate"){
      if(n===0||n===1)act("paper",n);
      if(e.code==="ArrowUp" || e.code==="KeyW")act("take");
    }
    if(s.id==="gift" && n>=0 && n<3)act(s.stage==="shelf"?"shelf":s.affixed?"wish":"cut",n);
    if(s.id==="gift" && e.code==="KeyF")act(s.stage==="shelf"?"place":"setDown");
    if(s.id==="moon" && ["KeyF","Space"].includes(e.code))act("trace");
    if(s.id==="house" && e.code==="KeyF"){
      if(s.stage==="choose")act("dip");
      if(s.stage==="shell")act("knock",[0,1,2,3,4].find(i=>!s.cracks.includes(i)));
    }
    if(s.id==="house" && s.stage==="serve" && (n===0 || n===1))act("pour",n);
    if (s.id==="bells" && n>=0 && n<7) act("note",n);
    if (s.id==="bells" && e.code==="ArrowUp")act("listen");
    if (s.id==="fish" && !s.ram && ["ArrowLeft","ArrowRight"].includes(e.code))
      act("pan",s.angle+(e.code==="ArrowLeft"?.08:-.08));
    if (e.code==="KeyF"){
      if(s.id==="stage")act("listen");
      if(s.id==="waltz" || s.id==="slide" || s.id==="finale")act("start");
    }
    if (s.id==="stage" && n>=0 && n<3) act("pad",n);
    if (s.id==="tree" && e.code==="KeyF")act("ignite");
    if (s.id==="tree" && ["ArrowLeft","ArrowRight"].includes(e.code))
      act("turn",e.code==="ArrowLeft"?-1:1);
    if (e.code==="Space") {
      e.preventDefault();
      if (s.id==="frost") {if(s.mist>=.15)callbacks.shot();else act("throw");}
      if (s.id==="top")act("flick",s.sign);
      if (s.id==="river")act("haul");
      if (s.id==="slide")act("push",0);
      if (s.id==="wheel" || s.id==="fish")callbacks.shot();
    }
    if (["KeyA","KeyL"].includes(e.code))act(s.id==="slide"?"push":"hold",Number(e.code==="KeyL"));
  });
}
