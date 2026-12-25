import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import "../../globals.css";
import ChengduStation from "./index.jsx";

function Preview(){
  const options=new URL(location.href).searchParams;
  const [open,setOpen]=useState(true),[mute,onMute]=useState(options.get("mute")==="1");
  const en=options.get("en")==="1";
  return open?<ChengduStation close={()=>setOpen(false)} mute={mute} onMute={onMute} en={en}
    low={options.get("low")==="1"} still={options.get("still")==="1"}/>:
    <main style={{padding:24}}><h1>{en?"Chengdu":"成都站预览"}</h1>
      <button onClick={()=>setOpen(true)}>{en?"Return to Chengdu":"重新进入成都"}</button>
    </main>;
}
createRoot(document.getElementById("root")).render(<Preview/>);
