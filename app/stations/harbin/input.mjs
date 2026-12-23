export function bind(canvas,game,display,signal,callbacks) {
  const on=(obj,event,fn)=>obj.addEventListener(event,fn,{signal});
  const active=new Map();
  on(window,"blur",()=>{active.clear();game.release();});
  on(document,"visibilitychange",()=>{game.release();game.audio.setLevels();});
  on(canvas,"pointerdown",e=>{
    if (e.button!==0 || game.paused) return;
    game.audio.resume();
    canvas.setPointerCapture(e.pointerId);
    active.set(e.pointerId,{x:e.clientX,y:e.clientY,startY:e.clientY,dist:0,turn:0,t:performance.now()});
  });
  on(canvas,"pointermove",e=>{
    const p=active.get(e.pointerId);
    if (!p) return;
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    p.dist+=Math.hypot(dx,dy);p.turn+=dx;
    p.x=e.clientX;p.y=e.clientY;
    const s=game.round;
    if (!s) game.drag(dx,dy);
    if (s?.id==="fish" || s?.id==="wheel") game.change("pan",s.angle-dx*.0046);
    if (s?.id==="tree" && Math.abs(p.turn)>32) {
      game.change("turn",Math.sign(p.turn));p.turn=0;
    }
    if (s?.id==="house" && s.stage==="shell" && Math.abs(p.turn)>26) {
      game.change("knock",[0,1,2,3,4].find(n=>!s.cracks.includes(n)));p.turn=0;
    }
  });

  on(canvas,"pointerup",e=>{
    const p=active.get(e.pointerId);
    if (!p) return;
    active.delete(e.pointerId);
    const s=game.round;
    if (s?.id==="frost" && (p.startY-e.clientY>24 || Math.abs(p.turn)>36)) {
      const side=p.turn<0?-1:1;
      const length=Math.hypot(p.turn,p.startY-e.clientY);
      game.change("throw",side*(.74+length/Math.min(canvas.clientWidth,canvas.clientHeight)*.83));
    } else if (s?.id==="top" && Math.abs(p.turn)>13) {
      const rate=p.turn/Math.max(55,performance.now()-p.t);
      game.change("flick",Math.sign(rate)*Math.max(.41,Math.abs(rate)*1.36));
    } else if (p.dist<8) {
      if (!s) display.point(e.clientX,e.clientY);
      else if (s.id==="river") game.change("haul");
      else if (s.id==="top") game.change("flick",s.sign);
      else if (s.id==="tree") game.change("turn",1);
      else if (s.id==="house" && s.stage==="shell")
        game.change("knock",[0,1,2,3,4].find(n=>!s.cracks.includes(n)));
    }
  });
  on(canvas,"lostpointercapture",e=>active.delete(e.pointerId));
  on(window,"keyup",e=>{
    game.keys.delete(e.code);
    if (["KeyA","KeyL"].includes(e.code)) game.change("release",Number(e.code==="KeyL"));
  });
  on(window,"keydown",e=>{
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.code==="Escape") {e.preventDefault();callbacks.back();return;}
    if (game.paused || e.target?.matches("input,select,textarea")) return;
    if (e.code==="Space" && e.target?.matches("button")) return;
    if (e.repeat) return;
    game.audio.resume();
    const s=game.round, n=Number(e.key)-1;
    if (!s) {
      if (e.code==="KeyM") return callbacks.map();
      if (e.code==="KeyP") return callbacks.shot();
      if (e.code==="KeyF" && game.near) return game.begin(game.near);
      game.keys.add(e.code);
      return;
    }
    if (s.done) { if(e.code==="KeyF") game.leave();return; }
    if (s.id==="bells" && n>=0 && n<7) game.change("note",n);
    if (s.id==="stage" && n>=0 && n<3) game.change("pad",n);
    if (s.id==="tree" && e.code==="KeyF") game.change("ignite");
    if (s.id==="tree" && ["ArrowLeft","ArrowRight"].includes(e.code))
      game.change("turn",e.code==="ArrowLeft"?-1:1);
    if (e.code==="Space") {
      e.preventDefault();
      if (s.id==="frost") {if(s.mist>=.15)callbacks.shot();else game.change("throw");}
      if (s.id==="top") game.change("flick",s.sign);
      if (s.id==="river") game.change("haul");
      if (s.id==="slide") game.change("push",0);
      if (s.id==="wheel" || s.id==="fish") callbacks.shot();
    }
    if (["KeyA","KeyL"].includes(e.code)) {
      game.change(s.id==="slide"?"push":"hold",Number(e.code==="KeyL"));
    }
  });
}
