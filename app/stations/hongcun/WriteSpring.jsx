import {useState,useRef} from "react";
import {Stamp} from "lucide-react";
import {couplets} from "./pigments.mjs";

export function CoupletPreview({pair}) {
  if(!couplets[pair])return null;
  const [a,b,c]=couplets[pair];
  return <div className="hc-door" lang="zh-CN">
    <div><b>{c}</b><span>{b}</span><span>{a}</span><i><em>福</em></i></div>
  </div>;
}

// Hand-drawn centre lines on a hundred-unit practice grid. The current
// stroke follows a pointer or a keyboard press, without a font download.
const strokes={
  春:["M19 22L81 19","M23 34L76 31","M9 46L92 42","M51 8Q45 54 8 71","M59 45Q74 63 93 68","M32 60L33 93","M33 60L67 57L66 92","M34 75L64 73","M34 90L65 88"],
  福:["M18 8L26 16","M8 30L34 26Q24 48 6 63","M23 46L22 92","M26 49L37 58","M40 15L91 11","M49 27L50 45","M49 27L83 24L82 44","M50 43L81 41","M42 55L43 93","M42 55L90 51L88 92","M65 55L65 88","M44 73L88 70","M44 90L88 87"],
  安:["M43 7L52 16","M18 22L11 36","M18 26L87 21L81 33","M47 34L29 64Q67 71 86 90","M70 44Q65 84 15 92","M7 51L93 46"],
  灯:["M11 32L8 48","M43 28L32 42","M26 15Q30 70 8 88","M26 61L42 77","M46 23L93 19","M72 23L71 84Q71 95 58 84"],
};
const glyphs=Object.keys(strokes);
const letters=pair=>[...couplets[pair][0],...couplets[pair][1],...couplets[pair][2]].map((char,i)=>({
  char,x:i<7?550:i<14?230:306+(i-14)*56,y:i<14?54+i%7*64:121,
}));
const brush=(x,y)=> <g pointerEvents="none" transform={`translate(${x} ${y}) rotate(${Math.max(32,85-y*.29)})`}>
  <path d="M-5-218H5L8-46H-8Z" fill="#b77534" stroke="#432810" strokeWidth="3"/>
  <rect x="-8" width="16" height="29" y="-76" fill="#241913"/>
  <path d="M-8-72H8M-8-53H8" stroke="#f8d47c" strokeWidth="3"/>
  <path d="M-8-46Q-15-28 0 0Q15-32 8-46Z" fill="#f7dfaa"/>
  <path d="M-9-28Q-5-20 9-30L0 1Q-9-13-9-28" fill="#251410"/>
</g>;

export function InkDesk({id,t,sound,done,finish}){
  const red=id==="paper";
  const [choice,pick]=useState(0),[n,write]=useState(0),[tip,move]=useState(null);
  const [progress,trace]=useState(0),path=useRef(null);
  const glyph=glyphs[choice],lines=strokes[glyph],words=red?letters(choice):[];
  const count=red?words.length:lines.length,full=n===count;
  const select=i=>{trace(0);pick(i);write(0);move(null);sound("paper");};
  const step=()=>{if(!full&&!done){trace(0);write(v=>Math.min(count,v+1));sound("ink");move(null);}};
  function draw(e){
    const svg=e.currentTarget;
    if(!svg.hasPointerCapture(e.pointerId)||full||done)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    move([p.x,p.y]);
    if(red){
      const found=words.findIndex(w=>Math.abs(p.x-w.x)<46&&Math.abs(p.y-w.y)<33);
      if(found>=n&&Math.floor(found/7)===Math.floor(n/7)&&found-n<3){
        write(found+1);sound("ink");
      }
    }else if(path.current){
      const ref=path.current,local=new DOMPoint(e.clientX,e.clientY).matrixTransform(ref.getScreenCTM().inverse());
      let at=0;
      const length=ref.getTotalLength();
      for(let k=0;k<=24;k++){
        const sample=ref.getPointAtLength(length*k/24);
        if(Math.hypot(sample.x-local.x,sample.y-local.y)<7)at=Math.max(at,k);
      }
      if(at>progress&&at<=progress+12){if(at>=22){step();}else trace(at);}
    }
  }
  const start=!red&&!full?lines[n].slice(1).split(/[LQ]/)[0].split(" ").map(Number):null;
  const next=words[n];
  const loc=tip||(red?[next?.x||648,next?.y||386]:start?[226+3.28*start[0],74+3.28*start[1]]:[608,377]);
  const seal=()=>finish(red?{couplet:choice}:{bookplate:glyph});
  return <>
    <svg viewBox="0 0 780 500" className="hc-desk" onPointerDown={e=>{if(!done){trace(0);e.currentTarget.setPointerCapture(e.pointerId);draw(e);}}}
      onPointerMove={draw} onLostPointerCapture={()=>{move(null);trace(0);}} aria-label={t("笔墨与宣纸|Ink and paper")}>
      <defs>
        <linearGradient id="hc-paper"><stop stopColor="#dbb773"/><stop offset=".08" stopColor="#f3dba3"/><stop offset=".94" stopColor="#fff0c8"/><stop offset="1" stopColor="#dfb77c"/></linearGradient>
        <linearGradient id="hc-cinnabar"><stop stopColor="#851607"/><stop offset=".5" stopColor="#cc3923"/><stop offset="1" stopColor="#941e0c"/></linearGradient>
        <pattern id="hc-sprinkles" width="66" height="72" patternUnits="userSpaceOnUse"><path d="M9 8l4-2 1 4ZM39 40l2-1 2 2-3 1ZM6 53l1-1 2 2Z" fill="#ffdb79" opacity=".51"/></pattern>
      </defs>
      <rect x="33" y="19" width="714" height="467" rx="6" fill="#251710" opacity=".64"/>
      <rect x="28" y="10" width="714" height="465" rx="5" fill="#20443b" stroke="#a87549" strokeWidth="4"/>
      <rect x="37" y="19" width="695" height="447" fill="none" stroke="#c39356"/>
      <g transform="translate(112 202) rotate(-9)">
        <rect x="-47" y="-81" width="94" height="162" rx="33" fill="#151718" stroke="#6e6656" strokeWidth="5"/>
        <ellipse rx="36" ry="49" cy="-14" fill={red?"#d69d44":"#090d0d"} stroke="#44433c" strokeWidth="4"/>
        <path d="M-27-14Q-26-48-9-52" stroke="#fff4c7" opacity=".5" fill="none" strokeWidth="4"/>
      </g>
      <g transform="translate(656 362) rotate(9)"><rect x="-36" y="-36" width="72" height="72" rx="7" stroke="#e7b979" strokeWidth="4" fill="#872509"/><text textAnchor="middle" y="18" fontSize="53" fill="#ffcf95">印</text></g>
      {red?<g>
        {[[189,17,82,459],[509,17,82,459],[277,84,226,74]].map(([x,y,w,h],i)=><g key={i}>
          <rect {...{x,y,width:w,height:h}} fill="url(#hc-cinnabar)" stroke="#eaad62" strokeWidth="3"/>
          <rect {...{x,y,width:w,height:h}} fill="url(#hc-sprinkles)"/>
        </g>)}
        {words.map(({char,x,y},i)=><text key={i} x={x} y={y} fontSize={i>=14?47:53} fontWeight="bold" fontFamily="STKaiti,KaiTi,serif" fill={i<n?"#ffe298":"#ffe0a03d"} textAnchor="middle" dominantBaseline="central">{char}</text>)}
        {next&&<circle cx={next.x} cy={next.y} r="31" stroke="#ffe59f" strokeDasharray="4 5" strokeWidth="2" fill="none"/>}
        <g transform="translate(390 290)"><rect transform="rotate(45)" x="-71" y="-71" width="142" height="142" fill="#a02515" stroke="#edbe6f" strokeWidth="4"/>
          <text transform="rotate(180)" textAnchor="middle" dominantBaseline="central" fontSize="96" fontWeight="bold" fill="#ffe0a2" fontFamily="STKaiti,serif">福</text></g>
      </g>:<g>
        <rect x="184" y="28" width="411" height="432" fill="url(#hc-paper)"/>
        <rect x="198" y="42" width="383" height="404" fill="none" stroke="#b25933" strokeWidth="3"/>
        <g transform="translate(226 74) scale(3.28)">
          <path d="M0 0H100V100H0ZM50 0V100M0 50H100M0 0L100 100M0 100L100 0" stroke="#ae65375c" strokeDasharray="2 1" strokeWidth=".46" fill="none"/>
          {lines.map((d,i)=><path key={i} d={d} pathLength="24" fill="none" stroke={i<n?"#27211b":"#b06f493f"} strokeLinecap="round" strokeLinejoin="round" strokeWidth={i%2?6.4:5.6}/>)}
          {!full&&<><path d={lines[n]} ref={path} stroke="#db602f" strokeWidth="1.4" strokeDasharray="2 2" fill="none"/>
            <path d={lines[n]} pathLength="24" stroke="#24190f" strokeWidth="6" strokeDasharray={`${progress} 25`} fill="none"/>
            <circle cx={start[0]} cy={start[1]} r="3.6" fill="#b53c1c"/></>}
        </g>
        <text x="221" y="430" fontSize="21" fill="#833816" letterSpacing="8">南湖书院</text>
      </g>}
      {done?<g transform={red?"translate(372 392)":"translate(520 393)"}><g className="hc-ink-print">
        <rect width="43" height="43" rx="5" fill="#b62314" stroke="#f3c878" strokeWidth="2"/><text x="22" y="34" textAnchor="middle" fontSize="32" fill="#ffde9c">春</text>
      </g></g>:brush(...loc)}
    </svg>
    {!done&&<footer>
      <p role="status">{t(full?"墨已干，落一枚春印。|The ink has dried. Seal it.":red?n<7?"沿右侧金圈往下写上联。|Brush down the right strip.":n<14?"再从上往下写左边的下联。|Brush down the left strip.":"从左到右，写上横批。|Brush the heading left to right.":"按住红点，顺着虚线运笔。|Follow the dotted stroke from the red dot.")}　{n}/{count}</p>
      <div>{(red?couplets.map(a=>a[2]):glyphs).map((c,i)=><button key={c} aria-pressed={i===choice} onClick={()=>select(i)}>{c}</button>)}</div>
      <div><button onClick={()=>select(choice)}>{t("重写|Reset")}</button>
        {full?<button className="hc-primary" onClick={seal}><Stamp/>{t("钤印收好|Seal and keep")}</button>:<button className="hc-primary" onClick={step}>{t(red?"代写一字|Help with one character":"示范一笔|Show next stroke")}</button>}
      </div>
    </footer>}
  </>;
}
