import {useEffect,useState} from "react";
import {teaNames} from "./pigments.mjs";
import {CupSoda} from "lucide-react";

export function TeaRitual({t,sound,done,finish,reduce}){
  const [round,next]=useState(0),[phase,set]=useState("leaves"),[level,fill]=useState(0);
  const [flavours,taste]=useState([]);
  const pouring=phase==="pour",drinking=phase==="sip",ready=phase==="ready";
  useEffect(()=>{
    if(!pouring)return;
    const timer=setInterval(()=>fill(v=>Math.min(100,v+2)),reduce?12:36);
    return ()=>clearInterval(timer);
  },[pouring,reduce]);
  useEffect(()=>{
    if(level<100||!pouring)return;
    const timer=setTimeout(()=>set("ready"),30);
    return ()=>clearTimeout(timer);
  },[level,pouring]);
  useEffect(()=>{
    if(!drinking)return;
    const empty=setTimeout(()=>{fill(0);sound("cup");},reduce?60:1020);
    const end=setTimeout(()=>{set(round?"finish":"water");next(round+1);},reduce?360:1760);
    return ()=>{clearTimeout(empty);clearTimeout(end);};
  },[drinking,round,sound,reduce]);
  function pour(){
    if(!["water","ready"].includes(phase)||level>=100)return;
    set("pour");sound("water");
  }
  function sip(){
    if(!ready||level<25)return;
    taste([...flavours,level<66?0:1]);set("sip");sound("cup");
  }
  const tea=level<66?"#d6b941":"#c2791e";
  const instruction=phase==="leaves"?"点茶荷，把一撮茶叶拨入青瓷盏。|Tap the scoop to add leaves.":
    phase==="finish"?"两泡都尝过了，带走哪一种回甘？|Which flavour stays with you?":
    drinking?"茶盏轻抬，慢慢啜一口。|Take a sip.":
    ready&&level===100?"盏已满，点茶盏尝一口。|Full bowl. Tap to sip.":
    ready&&level>=25?"点茶盏喝茶，也可以继续添水。|Tap the bowl to sip, or add water.":
    round?"二泡 · 再提壶，试试更浓一点的茶。|Second infusion. Try a deeper brew.":
    "头泡 · 点壶注水，喜欢清淡就中途收水。|Tap the pot. Stop early for a lighter brew.";
  const action=(label,fn)=>({role:"button",tabIndex:0,"aria-label":t(label),onClick:fn,onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn();}}});
  const drop=()=>{sound("paper");set("water");};
  const stop=()=>{set("ready");sound("tap");};
  const kettle=()=>pouring?stop():pour();
  return <>
    <svg viewBox="0 0 800 480" aria-label={t("青瓷茶席|Celadon tea service")}>
      <defs>
        <linearGradient id="hc-pot"><stop stopColor="#163d37"/><stop offset=".35" stopColor="#80baa3"/><stop offset=".55" stopColor="#5b9687"/><stop offset="1" stopColor="#173e3a"/></linearGradient>
        <linearGradient id="hc-glaze"><stop stopColor="#80a18e"/><stop offset=".3" stopColor="#fffde0"/><stop offset=".72" stopColor="#d8ebcf"/><stop offset="1" stopColor="#759382"/></linearGradient>
        <linearGradient id="hc-tray" x2="0" y2="1"><stop stopColor="#834727"/><stop offset="1" stopColor="#421f14"/></linearGradient>
        <pattern id="hc-bamboo" width="10" height="8" patternUnits="userSpaceOnUse"><rect width="10" height="8" fill="#b8874c"/><path d="M0 0H10M0 5H10" stroke="#724529"/><path d="M0 2H10" stroke="#f7cf80"/></pattern>
      </defs>
      <ellipse cx="399" cy="408" rx="368" ry="43" fill="#1e0b08" opacity=".55"/>
      <path d="M88 251H708L773 414Q773 449 734 449H68Q28 448 28 414Z" fill="#37190d"/>
      <path d="M106 238H688Q712 238 719 253L772 406Q779 425 741 426H61Q21 425 29 405L81 253Q87 238 106 238Z" fill="url(#hc-tray)" stroke="#d19752" strokeWidth="4"/>
      <path d="M99 256H699L744 406H55Z" fill="url(#hc-bamboo)" stroke="#381e14" strokeWidth="6"/>
      <ellipse cx="238" cy="323" rx="144" ry="25" fill="#260d08" opacity={pouring?.16:.53}/>
      <g {...(phase==="leaves"?action("茶荷 · 投茶|Scoop leaves",drop):{})} style={{transform:phase==="leaves"?undefined:"translate(0,20px)",transition:"transform .6s"}}>
        <path d="M100 368Q115 328 224 352L367 380Q396 396 359 398L182 388Q87 395 100 368" fill="#e3b470" stroke="#714519" strokeWidth="5"/>
        <ellipse cx="176" cy="369" rx="60" ry="13" fill="#996127"/>
        {Array.from({length:phase==="leaves"?29:6},(_,i)=><path key={i} transform={`translate(${140+i*17%75} ${356+i*9%20}) rotate(${i*29})`} d="M-14 0Q-5-9 15 0Q0 6-14 0" fill={i%2?"#54602b":"#304726"}/>)}
      </g>
      <g {...(phase==="water"||ready||pouring?action("紫青壶|Teapot",kettle):{})}>
        <g className="hc-tea-pot" style={{transform:pouring?"translate(95px,-84px) rotate(29deg)":"none",transformOrigin:"242px 237px"}}>
          <path d="M158 171C39 112 42 289 159 289" stroke="#183833" strokeWidth="30" fill="none"/>
          <path d="M158 168C45 112 48 281 147 281" stroke="#70aa95" strokeWidth="9" fill="none"/>
          <path d="M296 196Q378 208 393 125L421 126C391 184 409 236 314 272" fill="#478675" stroke="#173934" strokeWidth="5"/>
          <ellipse cx="406" cy="126" rx="15" ry="5" fill="#1b342e" stroke="#ddbf82" strokeWidth="3"/>
          <path d="M169 144C86 194 90 299 164 318Q213 333 281 317C349 299 373 206 289 144Z" fill="url(#hc-pot)" stroke="#1a4338" strokeWidth="5"/>
          <ellipse cx="229" cy="145" rx="73" ry="14" fill="#22443c" stroke="#ebc173" strokeWidth="5"/>
          <path d="M151 140Q174 84 229 92Q290 91 305 140Q239 163 151 140" fill="url(#hc-pot)" stroke="#16423c" strokeWidth="4"/>
          <ellipse cx="228" cy="90" rx="21" ry="16" fill="#285248" stroke="#e1b771" strokeWidth="4"/>
          <path d="M150 211Q153 185 178 170M166 306Q225 321 277 306" stroke="#f9ebbc" fill="none" strokeWidth="6" opacity=".65" strokeLinecap="round"/>
          <path d="M195 278Q233 253 269 199L251 222L280 226M223 253L211 215" stroke="#d5b86e" fill="none" strokeWidth="3"/>
          {[ [211,213],[268,198],[280,225],[240,237] ].map(([x,y])=><g key={x} transform={`translate(${x} ${y})`}>{[0,72,144,216,288].map(a=><ellipse key={a} transform={`rotate(${a})`} cy="-8" rx="5" ry="7" fill="#f2d6a2"/>)}</g>)}
        </g>
      </g>
      <ellipse cx="570" cy="360" rx="145" ry="32" fill="#301c14" opacity=".5"/>
      <ellipse cx="570" cy="349" rx="132" ry="29" fill="url(#hc-glaze)" stroke="#b77a30" strokeWidth="4"/>
      <ellipse cx="570" cy="349" rx="96" ry="19" fill="#476256"/>
      <g {...(ready&&level>=25?action("端杯品茶|Drink from bowl",sip):{})}>
        <g className={"hc-tea-bowl"+(drinking?" sipping":"")}>
          <path d="M448 255Q462 352 536 356H604Q680 347 692 255" fill="url(#hc-glaze)" stroke="#426852" strokeWidth="4"/>
          <path d="M471 311Q561 345 669 311M478 322Q567 355 663 322" fill="none" stroke="#447866" strokeWidth="4"/>
          <ellipse cx="570" cy="255" rx="122" ry="40" fill="#f5efce" stroke="#daae62" strokeWidth="5"/>
          <ellipse cx="570" cy="256" rx="111" ry="32" fill={level?tea:"#bec9af"} opacity={level?.44+.0055*level:1}/>
          {!!level&&<ellipse cx="568" cy="256" rx={36+level*.51} ry={10+level*.15} fill="none" stroke="#fff5c0" opacity=".7" strokeWidth="2"/>}
          {phase!=="leaves"&&<g className="hc-tea-drop">{[0,1,2,3,4,5,6].map(i=><path key={i} d="M-18 0Q0-12 19 0Q6 9-18 0" fill={i%2?"#475f23":"#697637"} transform={`translate(${538+i*15+Math.cos(i+level*.057)*19} ${250+Math.sin(i*6.92+level*.05)*13}) rotate(${57*i+.54*level})`}/>)}</g>}
          {level>0&&[0,1,2].map(i=><path key={i} d={`M${540+32*i} 225q20 -25 0 -47t4 -54`} className="hc-tea-mist" stroke="#fff9dd" strokeWidth="6" fill="none" style={{animationDelay:-i*.65+"s"}}/>)}
        </g>
      </g>
      {pouring&&<g style={{animation:"hc-water-in .46s both"}}><path d="M534 136Q554 145 556 253" stroke="#d9ebd7aa" strokeWidth="12" fill="none"/><path className="hc-tea-stream" d="M534 136Q554 145 556 253" stroke="#fff9cd" strokeWidth="4" fill="none"/></g>}
    </svg>
    {!done&&<footer><p role="status">{round>0&&<small>{flavours.map(i=>t(teaNames[i])).join(" · ")}</small>}{t(instruction)}</p><div>
      {phase==="leaves"?<button className="hc-primary" onClick={drop}>{t("拨茶入盏|Add tea")}</button>:
        phase==="finish"?teaNames.map((name,i)=><button key={i} onClick={()=>finish({tea:i})}>{t(name)}</button>):
        <><button disabled={drinking||level===100} onClick={kettle}>{t(pouring?"收水|Stop":level?"添水|Refill":"提壶注水|Pour")}</button>
          <button className="hc-primary" disabled={!ready||level<25} onClick={sip}><CupSoda/>{t(round?"喝第二泡|Second sip":"喝头泡|First sip")}</button></>}
    </div></footer>}
  </>;
}
