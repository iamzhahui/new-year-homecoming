// Local-only UI regression against an isolated, headless Chromium DevTools instance.
// node scripts/check-hangzhou-browser.mjs <loopback-devtools-port> [desktop|mobile|coop|dragon|look]
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const port = Number(process.argv[2]), mode = process.argv[3] || "desktop";
const devtools = "http://127.0.0.1:" + port;
const base = new URL(process.env.HZ_PREVIEW_URL || "http://127.0.0.1:4398").origin;
assert.match(base,/^http:\/\/127\.0\.0\.1(?::[0-9]+)?$/);
assert(port >= 1024 && port <= 65535);
assert(["desktop", "mobile", "coop", "dragon", "look"].includes(mode));
const mobile = mode !== "desktop";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const folder = process.env.HZ_SCREENSHOTS;
if (folder) await mkdir(folder,{recursive:true});
async function open(url) {
  const res = await fetch(devtools+"/json/new?about:blank",{method:"PUT"});
  const target = await res.json(), socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no;});
  let id=0; const pending=new Map(), faults=[];
  socket.onmessage = evt=>{
    const d=JSON.parse(evt.data);
    if(d.id){
      const done=pending.get(d.id);if(!done)return;
      clearTimeout(done.timer);pending.delete(d.id);
      if(d.error)done.no(new Error(d.error.message));else done.ok(d.result);
    }else if(d.method==="Runtime.exceptionThrown") faults.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if(d.method==="Log.entryAdded" && d.params.entry.level==="error" &&
      (d.params.entry.source==="rendering" || /shader|GL_INVALID|West Lake render/i.test(d.params.entry.text))) faults.push(d.params.entry.text);
  };
  function rpc(method,params={}) {
    const key=++id;
    return new Promise((ok,no)=>{
      const timer=setTimeout(()=>{pending.delete(key);no(new Error(method+" timed out"));},25000);
      pending.set(key,{ok,no,timer});socket.send(JSON.stringify({id:key,method,params}));
    });
  }
  async function js(expression) {
    const d=await rpc("Runtime.evaluate",{expression,returnByValue:true,userGesture:true});
    if(d.exceptionDetails) throw new Error(d.exceptionDetails.exception?.description || d.exceptionDetails.text);
    return d.result.value;
  }
  async function wait(expression, timeout=22000) {
    await rpc("Page.bringToFront");
    const start=Date.now();
    while(Date.now()-start<timeout){
      let out;
      try {out=await js(expression);} catch(err){if(!/execution context/i.test(err.message))throw err;}
      if(out)return out;
      await sleep(130);
    }
    throw new Error("Not observed: "+expression+"; faults: "+JSON.stringify(faults)+"; "+await js("document.body.innerText.slice(-650)"));
  }
  async function click(text, scope="body") {
    await wait(`(()=>{ const b=[...document.querySelectorAll(${JSON.stringify(scope+" button")})].find(b=>b.textContent.trim().startsWith(${JSON.stringify(text)}) && !b.disabled);if(!b)return false;b.click();return true;})()`);
    await sleep(240);
  }
  const shot=async name=>{
    if (!folder) return;
    const {data}=await rpc("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
    await writeFile(folder+"/"+mode+"-"+name+".png",Buffer.from(data,"base64"));
  };
  await rpc("Page.enable");await rpc("Runtime.enable");await rpc("Log.enable");
  if(mobile)await rpc("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  else await rpc("Emulation.setDeviceMetricsOverride",{width:1200,height:780,deviceScaleFactor:1,mobile:false});
  await rpc("Emulation.setFocusEmulationEnabled",{enabled:true});
  await rpc("Page.bringToFront");
  if(url===base)await rpc("Page.addScriptToEvaluateOnNewDocument",{source:`if(location.origin===${JSON.stringify(base)})localStorage.removeItem('west-lake-ten-seals-v1');`});
  await rpc("Page.navigate",{url});
  return {target,socket,rpc,js,wait,click,shot,faults,close:async()=>{socket.close();await fetch(devtools+"/json/close/"+target.id);}};
}
const desktop=await open(base), pages=[desktop];
try {
  const {js,wait,click,shot}=desktop;
  await wait("document.querySelectorAll('.journey-stops li').length===9");
  await wait("document.querySelector('.journey-stops button') !== null");
  await wait("(()=>{if(document.querySelector('.hz-guides'))return true;document.querySelector('.journey-stops button')?.click();return false;})()");
  await wait("document.querySelectorAll('.hz-region li').length===10");
  const loaded="!!document.querySelector('.hz-scene-view canvas')&&!document.querySelector('.hz-load')&&!!document.querySelector('.hz-controls button:not([disabled])')";
  async function scene(name) {
    await click(name,".hz-region");await wait(loaded);
    assert.equal(await js(`document.querySelector('.hz-place h2').textContent===${JSON.stringify(name)}`),true);
    assert.equal(await js("document.querySelector('.hz-shell').scrollWidth<=innerWidth+1 && Math.abs(document.querySelector('.hz-shell').getBoundingClientRect().width-innerWidth)<2"),true);
  }
  const steps={
    "断桥残雪":["走上桥坡","走到桥脊","桥坡与湖面同框","拍明信片"],
    "平湖秋月":["走到滨水观景位","倒影", "记录月影|记录山影"],
    "苏堤春晓":["走第一段堤岸","走第二段堤岸","在桥头交年笺"],
    "曲院风荷":["放荷梗","放荷叶","放荷瓣"],
    "双峰插云":["两峰同框","等雾带移过","记录两峰"],
    "花港观鱼":["沿栏走到观鱼位","红白相间","制作拓印卡"],
    "三潭印月":["划一桨","划一桨","划一桨","挂上春节灯","三座石塔与倒影","记录三塔"],
    "雷峰夕照":["沿夕照山外步道前行","到户外观景位","塔影与湖山","收进手账"],
    "南屏晚钟":["聆听钟声演绎","等钟声淡去","@wish","写下祝愿"],
    "柳浪闻莺":["辨方向","@side","翻看灯签"]
  };
  if(mode==="look"){
    for(const [i,name,phase] of [[1,"平湖秋月","夜景"],[2,"双峰插云","昼景"],[3,"南屏晚钟","暮景"],[4,"雷峰夕照","暮景"]]){
      await scene(name);await click(phase,".hz-phases");await wait(loaded);
      if(name==="双峰插云"){await click("两峰同框",".hz-controls");await click("等雾带移过",".hz-controls");await sleep(650);}
      await shot(i);
      await click("返回十景",".hz-top");
    }
    console.log("PASS targeted narrow-screen lighting and framing");
  } else if(mode==="dragon"){
    await scene("三潭印月");await click("组队乘龙舟",".hz-feed");
    const invite=await wait("document.querySelector('.hz-invite input')?.value");assert.match(invite,/westLakeRoom=d-/);
    pages.push(await open(invite));pages.push(await open(invite));
    for(const p of pages)await p.wait("document.querySelector('.hz-boat')?.textContent.includes('龙舟 3/4')&&!document.querySelector('.hz-load')");
    for(let leg=0;leg<3;leg++){
      for(let i=0;i<3;i++){
        await pages[i].click(["应鼓发令","左桨就位","右桨就位"][i],".hz-boat");
        const marker=i===2?(leg+1)+"/3 段":"本段准备 "+(i+1)+"/3";
        for(const p of pages)await p.wait(`document.querySelector('.hz-boat')?.textContent.includes(${JSON.stringify(marker)})`);
      }
    }
    await click("拍龙舟纪念照",".hz-boat");await wait("!!document.querySelector('.hz-boat .hz-postcard')");
    await shot("arrival");console.log("PASS synchronized dragon cruise with three browser clients");
  } else if(mode==="coop"){
    await scene("三潭印月");await click("邀请同游",".hz-feed");
    const invite=await wait("document.querySelector('.hz-invite input')?.value");
    const second=await open(invite);pages.push(second);
    for(const page of pages) await page.wait("document.querySelector('.hz-boat')?.textContent.includes('同游 2/2')");
    await desktop.rpc("Page.reload");
    await desktop.wait("document.querySelector('.hz-boat')?.textContent.includes('你负责划桨')");
    await second.wait("document.querySelector('.hz-boat')?.textContent.includes('你负责挂灯')");
    for(let i=1;i<=3;i++){
      await click("划一桨",".hz-controls");
      await second.wait(`document.querySelector('.hz-boat')?.textContent.includes('${i}/3 桨')`);
    }
    await second.click("挂上春节灯",".hz-controls");
    await wait("document.querySelector('.hz-boat')?.textContent.includes('灯已挂好')");
    for(const page of pages){
      await page.click("三座石塔与倒影",".hz-controls");await page.click("记录三塔",".hz-controls");
      await page.wait("!!document.querySelector('.hz-feed strong')");await page.shot(page===desktop?"row":"lamp");
    }
    console.log("PASS distinct contexts synchronized hand-skiff roles, strokes, lamp, seal");
  } else {
    let count=0;
    for(const [name,actions] of Object.entries(steps)){
      await scene(name);
      await click("昼景",".hz-phases");await wait(loaded);await shot("scene-"+String(count+1).padStart(2,"0"));
      for(let step of actions){
        if(step==="@wish"){ await js("(()=>{const i=document.querySelector('.hz-wish input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'新年平安');i.dispatchEvent(new Event('input',{bubbles:true}));})()");continue; }
        if(step==="@side")step=await js("document.querySelector('.hz-feed p').textContent.includes('左侧')?'向左沿柳岸':'向右沿柳岸'");
        if(step.includes("|"))step=await js("Array.from(document.querySelectorAll('.hz-controls button')).find(b=>b.textContent.startsWith('记录')).textContent");
        await click(step,".hz-controls");
      }
      await wait("!!document.querySelector('.hz-feed strong')");
      await click("返回十景",".hz-top");
      assert.equal(await js("document.querySelector('.hz-count').textContent.includes('"+(++count)+"/10')"),true);
      console.log("PASS",mode,name);
    }
    await click("灯船同游",".hz-top");
    await wait("!document.querySelector('.hz-shell') && !!document.querySelector('.place')");
    console.log("PASS legacy boat entry");
  }
  assert.deepEqual(pages.flatMap(p=>p.faults),[]);
} finally {for (const page of pages) await page.close();}
