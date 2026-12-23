import {useState} from "react";
import {Camera, Check, Clipboard, DoorOpen, Footprints, Hand, UsersRound} from "lucide-react";
import {byId} from "./village.mjs";
import {distance} from "./walk.mjs";
import {mark} from "./journal.mjs";

const reasons={
  busy:"客房暂时已满。|All guest rooms are occupied.",
  expired:"房间已结束。可以再开一间。|This room has ended. Open a new one.",
  full:"这间房已有两人。|There are already two visitors in this room.",
  invalid:"请检查八位房间码。|Check the eight-character room code.",
  network:"未能连到本地房间。|The local room is unavailable.",
  position:"请先走到民宿院心再布置。|Step into the courtyard to decorate.",
};

export function Pair({t,book,save,show,visit,photo,connection,client,connect,status,api,sound,temporary}){
  const {room,problem,pending}=connection;
  const [entry,type]=useState(client.invite);
  const [copied,note]=useState(false),[saved,signed]=useState(false);
  const peer=room?.partner, distanceTo=peer?distance(peer.pos,status.pos):Infinity;
  const shared=room?.home, at=status.near;
  const invite=room?location.origin+"/stations/hongcun?guest=1#with="+room.code:"";
  const together=peer&&!peer.away&&peer.near===at&&["moon","bridge","inn","trees"].includes(at);
  const wave=()=>{client.send({type:"wave"});api.current?.wave();show(null);};
  return <>
    <div className="hc-kicker">{t("宏村 · 双人同游|Hongcun · A walk for two")}</div>
    <h2>{t(room?(room.host?"我的小院|My courtyard":"来院里做客|Visiting a friend"):"约在古树下|Meet by the old trees")}</h2>
    {problem&&<p role="alert">{t(reasons[problem]||reasons.network)} {room&&t("正在重连…|Reconnecting…")}</p>}
    {room?<><div className="hc-code">
      <strong>{room.code}</strong>
      <button onClick={async()=>{
        try{await navigator.clipboard.writeText(invite);note(true);}catch{note("manual");}
      }}>{copied===true?<Check/>:<Clipboard/>}{t(copied===true?"已复制|Copied":"复制邀请|Copy invite")}</button>
    </div>
    {copied==="manual"&&<input className="hc-entry" aria-label={t("邀请链接|Invite link")} value={invite} readOnly onFocus={e=>e.target.select()}/>}
    <p role="status">{!peer?t("等同伴来。可在本机另一个窗口打开邀请链接。|Waiting. Open the invitation in another window on this computer."):
      peer.away?t("同伴暂离，给对方留着位置。|Your friend is away. Their place is saved."):
      <>{t("同伴在|Friend at ")}{t(byId[peer.near]?.name||"村巷|the lanes")} · {Math.round(distanceTo)} m
        {peer.lamp&&" · "+t("正提灯|Carrying a fish")}{peer.writing&&" · "+t("已备春联|Couplets ready")}</>}</p>
    <div className="hc-row">
      {room.meet&&<button className="hc-primary" onClick={()=>visit(room.meet)}><Footprints/>{t("相约|Meet at ")}{t(byId[room.meet].name)}</button>}
      {peer&&!peer.away&&<>
        <button onClick={()=>{show(null);api.current?.findFriend(peer.pos);}}>{t("找同伴|Walk to friend")}</button>
        <button onClick={wave}><Hand/>{t("招手|Wave")}</button>
      </>}
      {together&&<button onClick={()=>photo(at==="inn"?"home":at)}><Camera/>{t("一起合影|Take a portrait")}</button>}
    </div>
    <h3>{t("两个人的年夜|Decorate together")}</h3>
    <p>{t("一人做灯，一人写联。在天井民宿挂好后，到门口、古树、月沼或画桥同框。|Make a lantern and a pair of couplets. Dress the inn and pose together there, at the trees, pond or bridge.")}</p>
    <div className="hc-row">
      <button onClick={()=>visit("lantern")}>{shared.lamp&&<Check/>}{t("扎鱼灯|Lantern")}</button>
      <button onClick={()=>visit("paper")}>{shared.couplet!==null&&<Check/>}{t("写春联|Couplets")}</button>
      <button onClick={()=>visit("inn")}>{t("去民宿|Inn")}</button>
    </div>
    <div className="hc-row">
      {room.host&&(shared.lamp||shared.couplet!==null||shared.basket.length>0)&&
        <button className="hc-primary" onClick={()=>{
          save(b=>mark(b,"inn",{home:structuredClone(shared)}));signed(true);sound("seal");
        }}>{t(saved&&JSON.stringify(book.home)===JSON.stringify(shared)?"已存到我的民宿|Saved at home":"保留这份布置|Keep this arrangement")}</button>}
      <button onClick={()=>{client.leave();show(null);}}><DoorOpen/>{t(room.host?"结束同游|End visit":"离开小院|Leave")}</button>
    </div>
    <p className="hc-dim">{t(room.host?"房间关闭前，主人可以把布置留在自己的民宿。|The host can save the arrangement before closing.":"访客用临时手账，照片请在离开前下载。|Guests have a temporary journal. Download shots before leaving.")}</p>
    </>:<>
      <p>{t("开一间小院，邀请一个人来串门。两人能看见彼此、互相招手，一起挂灯贴春联。|Invite one friend to see each other in the village, wave and dress the inn together.")}</p>
      <div className="hc-row">
        {!temporary&&<button className="hc-primary" disabled={pending} onClick={()=>connect("")}><UsersRound/>{t("开一间小院|Open a room")}</button>}
        {temporary&&<a className="hc-download" href="/stations/hongcun">{t("返回个人手账|Personal visit")}</a>}
      </div>
      <h3>{t("凭房间码串门|Visit by code")}</h3>
      <form className="hc-code" onSubmit={e=>{e.preventDefault();if(!pending&&entry.length===8)connect(entry);}}>
        <input className="hc-entry" autoComplete="off" value={entry} placeholder={t("八位房间码|Room code")} aria-label={t("房间码|Room code")}
          onChange={e=>type(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8))}/>
        <button type="submit" disabled={pending||entry.length!==8}>{t(pending?"连接中|Joining":"加入|Join")}</button>
      </form>
      <p className="hc-dim">{t("本地试玩限本机两个窗口。房间同步虚拟位置、鱼灯、会合点和小院布置。访客使用临时手账，照片各自保存。|This preview connects two windows on this computer. It shares game positions, lanterns, meeting point and decorations. Guest journals are temporary. Photos stay private.")}</p>
    </>}
  </>;
}
