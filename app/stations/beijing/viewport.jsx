"use client";
import { useEffect, useRef } from "react";

export default function Viewport({config,api,events}) {
  const canvas=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    const callbacks=new Proxy({}, {get:(_,name)=>(...args)=>events.current[name]?.(...args)});
    import("./scene.mjs").then(({roam})=>roam(canvas.current,controller.signal,config,callbacks))
      .then(controllerApi=>{ if(!controller.signal.aborted)api.current=controllerApi; })
      .catch(err=>{ if(!controller.signal.aborted) { console.error(err);callbacks.lost(err); } });
    return ()=>{controller.abort();api.current=null;};
  },[api,config,events]);
  return <canvas ref={canvas} className="bj-view" aria-label="北京什刹海 · Shichahai" />;
}
