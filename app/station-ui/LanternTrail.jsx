"use client";
import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft, ArrowRight, Check, Footprints, List, MapPin, Navigation, RotateCcw, Sparkles, X} from 'lucide-react';
import {arrivals} from './arrivals.mjs';
import {lanternStories, lanternRoutes, lightLantern, nextLantern, readLit, sealThreshold} from './lantern-trail.mjs';
import {lanternTitle} from './lantern-play.mjs';
import {LanternPlay} from './LanternPlay.jsx';

function Lamp({lit=false}) {
  return <svg className="lt-lamp" viewBox="0 0 32 38" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d="M16 1v4M10 6h12M10 29h12M16 29v7m-3-4v3m6-3v3"/>
    <rect x="3" y="8" width="26" height="19" rx="8.5" fill={lit?'#ffc466':'#cf442b'}/>
    <ellipse cx="16" cy="17.5" rx="7" ry="9.5"/><path d="M16 8v19M4 14h24M4 21h24" opacity=".55"/>
  </svg>;
}

function LanternDialog({label, close, en, children}) {
  const dialog=useRef(null);
  useEffect(()=>{
    const node=dialog.current;
    // Clear held movement and pointer state before handing focus to the puzzle.
    window.dispatchEvent(new Event('blur'));
    node.showModal();
    return ()=>node.close();
  },[]);
  return createPortal(<dialog className="lt-dialog" ref={dialog} aria-label={label}
    lang={en?'en':'zh-CN'} onCancel={e=>{e.preventDefault();close();}}
    onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
    onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)close();}}>
    <div className="lt-paper">
      <button type="button" className="lt-close" aria-label={en?'Close':'关闭'} onClick={close}><X size={19}/></button>
      {children}
    </div>
  </dialog>, document.body);
}

function Letter({city, en, total, count, reward}) {
  const [mark,title,story,verse]=lanternStories[city];
  const t=s=>s.split('|')[+en];
  const unlocked=count>=sealThreshold;
  return <div className="lt-letter" style={{backgroundImage:'linear-gradient(90deg,#102a32ef 0%,#14252e99 64%,#14253230),url('+arrivals[city].art+')'}}>
    <div className="lt-overline">{t(arrivals[city].city)}　·　{en?'Lights':'点亮'} {count} / {total}</div>
    <h2>{t(title)}</h2>
    <div className="lt-story">{t(reward&&unlocked?verse:story)}</div>
    <div className={'lt-stamp'+(unlocked?' is-lit':'')} title={en?'City seal':'城市灯印'}>{mark}</div>
    <div className="lt-dots">{Array.from({length:sealThreshold},(_,i)=><i className={count>i?'is-lit':''} key={i}/>)}
      {count===total?(en?'All lights lit':'全城灯火已亮'):unlocked?(en?'City seal collected':'已获得城市灯印'):
      (en?'Light '+(sealThreshold-count)+' more for a city seal':'再点 '+(sealThreshold-count)+' 盏，收下城市灯印')}</div>
  </div>;
}

export function LanternTrail({trail, en}) {
  const {city,here,stops,guide,jump,canWalk,regions,area}=trail;
  const [lit,setLit]=useState(()=>readLit(city));
  const [page,setPage]=useState(null);
  const [selected,select]=useState(null);
  const [won,setWon]=useState(null);
  const [pinned,pin]=useState(null);
  const current=stops.find(p=>p.id===here);
  const target=stops.find(p=>p.id===pinned);
  const suggested=nextLantern(trail,lit);
  const close=()=>setPage(null);
  const t=s=>String(s||'').split('|')[+en]||String(s||'').split('|')[0];
  const title=p=>lanternTitle(city,p.id,en,p.index);
  const ready=current&&!lit.has(here);
  const label=t(ready?'点灯|Light':target&&!lit.has(target.id)?'寻灯中|On trail':'寻灯|Lights');
  const active=stops.find(p=>p.id===selected);
  const change=(p,screen='list')=>{select(p?.id);setPage(screen);};
  const start=()=>{
    if(trail.moving)trail.stop?.();
    setWon(null);
    change(ready?current:target||suggested||current||stops[0],ready?'play':'list');
  };
  const visit=(p,instant=false)=>{
    pin(p.id);
    close();
    if(instant)jump(p.id);
    else guide(p.id);
  };
  function win() {
    if(!active || active.id!==here) return;
    const result=lightLantern(city,active.id);
    setLit(result.lit);setWon(result);pin(null);setPage('won');
  }
  const badge=lit.size>=sealThreshold;
  const hint=ready?title(current):target&&!lit.has(target.id)?t(target.name):t('任选三处，点灯集印|Light any three to earn a seal');
  return <>
    <button type="button" className={'nyh-lantern'+(ready?' is-ready':'')} onClick={start}
      title={label+' · '+hint} aria-label={label+' · '+hint+' · '+lit.size+'/'+stops.length}
      data-lantern-city={city} data-lantern-here={current?.id} aria-haspopup="dialog">
      <Lamp lit={badge}/><span>{label}<small>{badge?'✓ ':''}{lit.size}/{stops.length}</small></span>
    </button>
    {page&&<LanternDialog label={t(lanternStories[city][1])} close={close} en={en}>
      <Letter city={city} en={en} total={stops.length} count={lit.size} reward={page!=='play'}/>
      <div className="lt-body">
        {page==='play'&&active&&here===active.id?<div>
          <div className="lt-heading"><span><MapPin size={15}/>{t(active.name)}</span>
            <button type="button" className="lt-text" onClick={()=>setPage('list')}><List size={15}/>{t('换一处|All stops')}</button></div>
          <h3>{title(active)}</h3>
          <LanternPlay city={city} en={en} stopId={active.id} stopIndex={active.index} onWin={win}/>
        </div>:page==='won'&&active?<div className="lt-won">
          <div className="lt-sun"><Lamp lit/></div>
          <h3 role="status">{t(active.name)}{t(won.fresh?' · 灯亮了！| · Lit!':' · 再次解开| · Solved again')}</h3>
          <p>{!won.saved?t('本机存储不可用，本次游玩内保留。|Storage unavailable. Progress lasts for this session.'):
            won.fresh&&lit.size===sealThreshold?t('灯印已收进全国地图的「九城灯册」。|Find your seal in the atlas lantern book.'):
            lit.size===stops.length?t('这里的每一盏灯都有了光。|Every lantern in this city is glowing.'):
            t('灯火已记在本机，随时可以接着玩。|Your lights are saved on this device.')}</p>
          {suggested&&<button type="button" className="lt-primary" onClick={()=>visit(suggested,!!canWalk&&!canWalk(suggested))}>
            <Footprints size={17}/>{t('下一盏 · |Next · ')}{t(suggested.name)}<ArrowRight size={16}/></button>}
          <div className="lt-actions"><button type="button" className="lt-text" onClick={()=>change(suggested||active)}><List size={16}/>{t('选地点|All stops')}</button>
          <button type="button" className="lt-text" onClick={close}>{t('回到街上|Back to town')}</button></div>
        </div>:<>
          <div className="lt-heading"><span>{t('选地点，到达后点「点灯」|Pick a stop, then tap Light on arrival')}</span></div>
          <div className="lt-list" role="group" aria-label={t('寻灯地点|Lantern stops')}>
            {stops.map(p=>{
              const region=regions?.[p.area];
              return <button type="button" key={p.id} className="lt-stop" data-stop={p.id}
                aria-pressed={p.id===selected} onClick={()=>select(p.id)}>
                <i className={lit.has(p.id)?'is-lit':''}>{lit.has(p.id)?<Check size={14}/>:p.index+1}</i>
                <span>{t(p.name)}{p.id===here&&<em>{t('在此|Here')}</em>}
                  <small>{region&&t(region.name||region)+' · '}{title(p)}</small>
                </span>
              </button>;
            })}
          </div>
          {active&&<div className="lt-destination">
            <div className="lt-heading"><span><MapPin size={15}/>{t(active.name)}</span><span>{title(active)}</span></div>
            <div className="lt-actions">
              {active.id===here?<button type="button" className="lt-primary" onClick={()=>setPage('play')}>
                {lit.has(here)?<RotateCcw size={16}/>:<Sparkles size={16}/>}{t(lit.has(here)?'再玩一次|Play again':'开始点灯|Light the lantern')}</button>:<>
                {(!canWalk||canWalk(active))&&<button type="button" className="lt-primary" onClick={()=>visit(active)}><Footprints size={17}/>
                  {t(area&&area!==active.area?'换乘带路|Travel & guide':'带我去|Guide me')}</button>}
                {jump&&<button type="button" className="lt-direct" onClick={()=>visit(active,true)}><Navigation size={15}/>{t('直达|Go now')}</button>}
              </>}
            </div>
          </div>}
        </>}
      </div>
    </LanternDialog>}
  </>;
}

export function LanternAlbum({en,go,disabled}) {
  const [album,setAlbum]=useState(null);
  const [open,setOpen]=useState(false);
  const [chosen,choose]=useState(null);
  const t=s=>s.split('|')[+en];
  useEffect(()=>{
    const refresh=()=>setAlbum(Object.fromEntries(Object.keys(lanternRoutes).map(id=>[id,readLit(id).size])));
    refresh();
    window.addEventListener('storage',refresh);
    return ()=>window.removeEventListener('storage',refresh);
  },[]);
  const seals=Object.values(album||{}).filter(n=>n>=sealThreshold).length;
  const cities=Object.keys(lanternRoutes);
  const close=()=>{setOpen(false);choose(null);};
  return <>
    <button type="button" className="lt-open" disabled={disabled} onClick={()=>setOpen(true)} aria-haspopup="dialog">
      <Lamp lit={!!seals}/>{t('九城灯册|Lanterns')} {seals}/9</button>
    {open&&album&&<LanternDialog label={t('九城灯册|Lanterns')} close={close} en={en}>
      {chosen?<><Letter city={chosen} en={en} count={album[chosen]} total={lanternRoutes[chosen].length} reward/>
        <div className="lt-body"><button type="button" className="lt-text" onClick={()=>choose(null)}><ArrowLeft size={16}/>{t('九城灯册|All cities')}</button>
        <p>{t('进城后，点左上角「寻灯」选地点。到达后解开小谜题，花灯就会亮起来。|Tap Lights at top left in town. Pick a stop and solve its puzzle when you arrive.')}</p>
        <button type="button" className="lt-primary" onClick={()=>{close();go(chosen);}}>{t('去|Visit ')}{t(arrivals[chosen].city)}<ArrowRight size={16}/></button></div>
      </>:<div className="lt-body lt-album">
        <div className="lt-overline">{t('年到万家 · 灯印|New Year · City seals')}　{seals} / 9</div>
        <h2>{t(seals===9?'九城灯火，万家团圆|All nine cities aglow':'九城灯册|Lantern book')}</h2>
        <p>{t('每城任选三处解谜点灯，收一枚灯印和一封回信。|Solve puzzles at any three stops per city for a seal and a letter.')}</p>
        <div className="lt-cities">{cities.map(id=><button type="button" key={id} className={album[id]>=sealThreshold?'is-lit':''} onClick={()=>choose(id)}>
          <span>{lanternStories[id][0]}</span>{t(arrivals[id].city)}
          <small>{album[id]} / {lanternRoutes[id].length}</small>
        </button>)}</div>
      </div>}
    </LanternDialog>}
  </>;
}
