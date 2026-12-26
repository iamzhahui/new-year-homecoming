'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Compass,
  Footprints,
  Map as MapIcon,
  Moon,
  Pause,
  Play,
  Settings2,
  Ship,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  X,
  Waves,
  FastForward,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BY_ID, REGIONS, TIMES, transfers } from './atlas.mjs';
import { JOURNAL_KEY, PREF_KEY, loadLocal, persist, readJournal, readSettings, record } from './journal.mjs';
import Map from './Map.jsx';
import { JOURNEYS, advance, destination } from './journeys.mjs';
import { Souvenir, Album, Print } from './Keepsakes.jsx';
import { StationHeader, StationArrival } from '../../station-ui/StationUI.jsx';
import { arrivalArt } from './arrival-art.mjs';
import '../../station-ui/station-ui.css';
import './sanya.css';

const phaseIcons = { live: Sun, dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon };
const neutral = { ready: false, region: 'coast', near: '', where: null };
const decode = (en, s) => s?.split('|')[Number(en)] || s?.split('|')[0] || '';

function Stick({ api, tr }) {
  const dot = useRef(),
    pointer = useRef(null);
  function move(e) {
    if (pointer.current !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect(),
      r = box.width * 0.34;
    const x = (e.clientX - box.left - box.width * 0.5) / r,
      y = (e.clientY - box.top - box.height * 0.5) / r;
    const k = Math.max(1, Math.hypot(x, y));
    dot.current.style.transform = 'translate(' + (r * x) / k + 'px,' + (r * y) / k + 'px)';
    api.current.stick(x / k, y / k);
  }
  function reset() {
    pointer.current = null;
    dot.current.style.transform = '';
    api.current.stick?.(0, 0);
  }
  return (
    <div
      role="group"
      aria-label={tr('摇杆移动|Move stick')}
      className="sy-stick"
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        api.current.audio?.unlock();
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={reset}
      onLostPointerCapture={reset}
    >
      <ChevronUp />
      <ChevronRight />
      <ChevronDown />
      <ChevronRight />
      <b ref={dot} />
    </div>
  );
}
function Sheet({ wide, heading, tr, close, children }) {
  const node = useRef(null);
  useEffect(() => {
    const el = node.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={node}
      className={'sy-sheet' + (wide ? ' sy-wide' : '')}
      aria-label={tr(heading)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === node.current) close();
      }}
    >
      <div>
        <div className="sy-sheet-title">
          <h2>{tr(heading)}</h2>
          <button className="sy-icon" aria-label={tr('关闭|Close')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const hasRideView = (id) => ['drop', 'funnel', 'race', 'river', 'wave', 'splash'].includes(id);
// Primary interaction is one tap or E. Secondary modes stay over the live
// scene and never pause walking, looking around, or another player's input.
function Approach({ p, tr, launch, prefs, interact }) {
  const more = [];
  const normal = hasRideView(p.id) && prefs.still ? 1 : 0;
  if (hasRideView(p.id)) more.push([normal ? '第一视角|First person' : '平稳远景|Steady', 1 - normal]);
  if (p.id === 'race' || p.id === 'funnel') more.push(['同屏双人|Two players', normal, false, true]);
  if (p.id === 'surf') more.push(['内线急弯|Inner course', 1]);
  if (p.id === 'horizon') more.push(['拍天涯石|Photograph the rock', 1]);
  if (p.id === 'reef') more.push(['摄影图鉴|Photo dive', 1]);
  if (['pier', 'landing'].includes(p.id)) more.push(['观光船 · 85 秒|Scenic · 85s', 1]);
  if (p.id === 'veranda') more.push(['金椰 · 夕阳|Sunset', 1], ['冰椰 · 夜海|Night', 2]);
  if (hasRideView(p.id) || ['reef', 'shark', 'jet', 'surf', 'fly', 'horizon'].includes(p.id))
    more.push(['辅助体验|Assisted', normal, true]);
  return (
    <>
      {more.length > 0 && (
        <div className="sy-variants">
          {more.map(([label, choice, assist, duo]) => (
            <button key={label} className="sy-dark" onClick={() => launch(p, choice, assist, duo)}>
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      <button className="sy-talk" onClick={() => interact(p.id)}>
        <span>{tr(p.host)}</span>
        <b>{tr(p.verb)}</b>
        <kbd>E</kbd>
        <ChevronRight />
      </button>
    </>
  );
}
function Preferences({ tr, prefs, settings, close }) {
  return (
    <>
      <div className="sy-options">
        {Object.keys(TIMES).map((k) => {
          const Icon = phaseIcons[k];
          return (
            <button
              key={k}
              aria-pressed={prefs.phase === k}
              onClick={() => {
                settings({ phase: k });
                close();
              }}
            >
              <Icon size={17} />
              {tr(TIMES[k])}
            </button>
          );
        })}
      </div>
      <div className="sy-switches">
        {[
          ['mute', '静音|Mute'],
          ['first', '第一视角漫游|First-person walk'],
          ['still', '减弱动态|Reduce motion'],
          ['low', '轻量画质|Light graphics'],
        ].map(([k, v]) => (
          <button key={k} aria-pressed={prefs[k]} onClick={() => settings({ [k]: !prefs[k] })}>
            {tr(v)}
            <span>{prefs[k] ? <Check size={15} /> : null}</span>
          </button>
        ))}
      </div>
      {['ambience', 'music'].map((k, i) => (
        <label key={k}>
          {tr(i ? '器乐|Music' : '环境声|Ambience')}
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={prefs[k]}
            onChange={(e) => settings({ [k]: Number(e.target.value) })}
          />
        </label>
      ))}
      <p>
        {tr(
          'WASD 或摇杆移动，拖动环顾。按 E 互动，M 看地图，Esc 返回。|Move with WASD or the stick. Drag to look. E to interact, M for map, Esc to return.'
        )}
      </p>
      <small>
        {tr(
          '轻量画质在下次进入时生效。光线统一参考北京日照，观景回放可随时切回实时时间。|Light graphics apply on your next visit. Lighting follows Beijing solar time. Return to live time anytime.'
        )}
      </small>
    </>
  );
}

export default function Sanya({ en, onLanguage, clockOffset=0, still = false, low = false, mute = false, onMute, close } = {}) {
  const api = useRef({}),
    canvas = useRef(),
    bookRef = useRef(),
    initial = useRef({ en, still, low, mute });
  const [cover,setCover]=useState(arrivalArt);
  useEffect(()=>{
    // Standalone previews may not serve the optimized production cover.
    // Keep the original SVG until the primary image has actually loaded.
    const image=new Image();
    image.onload=()=>setCover("/places/sanya/arrival.webp");
    image.src="/places/sanya/arrival.webp";
    return ()=>{image.onload=null;};
  },[]);
  const [state, setState] = useState(neutral),
    [book, setBook] = useState(readJournal(null));
  const [prefs, setPrefs] = useState(() => readSettings(null, { en, still, low, mute }));
  const [panel, show] = useState(''),
    [result, showResult] = useState();
  const [picked, pick] = useState(0);
  const [journey, chooseJourney] = useState(null);
  const nextStop = BY_ID[destination(journey)];
  const [notice, tell] = useState(''),
    [saved, markSaved] = useState(true),
    [run, retry] = useState(0);
  const english = typeof en==="boolean" && typeof onLanguage==="function" ? en : prefs.en;
  const tr = (s) => decode(english, s);
  const begin = useRef();
  const interact = useCallback((id) => begin.current?.(id), []);
  useEffect(() => {
    begin.current = (id) => launch(BY_ID[id], hasRideView(id) && prefs.still ? 1 : 0);
  });
  const complete = useCallback((value) => {
    const next = record(bookRef.current, value);
    bookRef.current = next;
    setBook(next);
    markSaved(persist(loadLocal(), JOURNAL_KEY, next));
    chooseJourney((current) => advance(current, value));
    pick(0);
    showResult(value);
    show('');
    api.current.audio?.cue('arrive');
  }, []);
  const report = useCallback(
    ({ result, notice, arrival, ...change }) => {
      if (Object.keys(change).length) setState((s) => ({ ...s, ...change }));
      if (result) complete(result);
      if (notice) tell(notice);
      if (arrival)
        tell(
          arrival === 'landing'
            ? '船靠岸了，沿北滩找彩色浮标。|You’ve landed. Follow the buoys on the north beach.'
            : '回到海棠湾了。|Welcome back to the bay.'
        );
    },
    [complete]
  );
  useEffect(() => {
    const controller = new AbortController();
    const storage = loadLocal(),
      values = readSettings(storage, initial.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) values.still = true;
    setPrefs(values);
    bookRef.current = readJournal(storage);
    setBook(bookRef.current);
    setState(neutral);
    const current = {};
    api.current = current;
    import('./engine.mjs')
      .then(({ start }) => {
        if (!controller.signal.aborted)
          return start(canvas.current, controller.signal, current, report, { ...values }, interact);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          console.error(e);
          report({ error: '海湾没能加载，请重试。|The bay could not load. Try again.' });
        }
      });
    return () => controller.abort();
  }, [report, interact, run]);
  useEffect(() => {
    api.current.pause?.(Boolean(panel));
  }, [panel, state.ready]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => tell(''), 3800);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => showResult(null), 6000);
    return () => clearTimeout(timer);
  }, [result]);
  function settings(patch) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    persist(loadLocal(), PREF_KEY, next);
    if ("en" in patch) onLanguage?.(patch.en);
    if ('mute' in patch) onMute?.(patch.mute);
    if (patch.phase) api.current.phase?.(next.phase);
    if ('first' in patch) api.current.first?.(next.first);
    if ('still' in patch) api.current.motion?.(next.still);
    api.current.audio?.settings(next.mute, next.ambience, next.music);
    api.current.refresh?.();
  }
  function hide() {
    if (journey && !nextStop) chooseJourney(null);
    show('');
  }
  function visit(id) {
    if (state.near === id) interact(id);
    else go(id);
  }
  function go(id, onFoot = false) {
    hide();
    showResult(null);
    if (onFoot) {
      if (!api.current.walkTo(id))
        tell('这条路绕不过去，换个起点试试。|No clear path. Try a different starting point.');
    } else api.current.travel(id);
  }
  async function launch(p, choice = 0, assist = false, duo = false) {
    hide();
    tell('');
    showResult(null);
    const options = {
      visits: book.done[p.id] || 0,
      tune: book.tune,
      cut: book.cut,
      choice,
      assist,
      duo,
      steady: hasRideView(p.id)
        ? choice === 1
        : prefs.still || (!prefs.first && ['jet', 'surf'].includes(p.id)),
      ghost: book.ghost,
    };
    if (['pier', 'landing'].includes(p.id)) return api.current.ferry(choice === 1);
    if (transfers[p.id]) return go(transfers[p.id]);
    if (p.id === 'post') Object.assign(options, { photos: book.photos, palm: !!book.done.veranda });
    if (p.id === 'veranda')
      Object.assign(options, {
        phase: [prefs.phase, 'dusk', 'night'][choice],
        card: book.card,
      });
    try {
      await api.current.play(p.id, options);
    } catch (e) {
      console.error(e);
      tell('没能开始，请重试。|Could not start. Try again.');
    }
  }
  function snap() {
    api.current.audio?.cue('snap');
    complete({ id: 'camera', title: '海风留影|Sea breeze snapshot', photo: api.current.shot() });
  }
  const { sailing, seated, game, route, ready, error } = state;
  const visiting = ready && !game && !sailing && !seated && !state.loading;
  const at = BY_ID[state.near],
    phase = game?.phase || prefs.phase;

  useEffect(() => {
    function shortcut(e) {
      if (!ready || panel || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyM' && visiting) show('map');
      if (e.code === 'Escape') {
        if (seated) api.current.rest();
        else if (game) api.current.exitGame();
        else if (route) api.current.stopRoute();
        else if (sailing) api.current.land();
        else show('settings');
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [game, panel, ready, route, sailing, seated, visiting]);

  const targetTrip=journey && nextStop ? journey : null;
  const suggested=JOURNEYS.dawn.stops.find(id=>!book.done[id]);
  const currentTask=targetTrip
    ? {kind:targetTrip.key==="dawn"?"main":"side",title:nextStop.name,progress:String(targetTrip.index+1)+"/"+JOURNEYS[targetTrip.key].stops.length,onClick:visiting?()=>show("map"):undefined}
    : suggested
      ? {kind:"main",title:BY_ID[suggested].name,progress:String(JOURNEYS.dawn.stops.filter(id=>book.done[id]).length)+"/3",onClick:visiting?()=>{chooseJourney({key:"dawn",index:JOURNEYS.dawn.stops.indexOf(suggested)});show("map");}:undefined}
      : {kind:"side",title:"选一条山海旅程|Choose a coastal journey",onClick:visiting?()=>show("map"):undefined};
  const location=game?.title || (sailing ? "海棠湾航渡|Island crossing" : (at?.name || REGIONS[state.region].name));
  const actions=[
    visiting&&{id:"map",run:()=>show("map")},
    visiting&&{id:"book",run:()=>show("book"),badge:book.stamp},
    visiting&&{id:"photo",run:snap},
    {id:prefs.mute?"mute":"sound",run:()=>settings({mute:!prefs.mute})},
    visiting?{id:"settings",run:()=>show("settings")}:{id:"pause",icon:Pause,label:"暂停|Pause",run:()=>show("pause")}
  ];
  const titles = {
    map: '三亚游览图|Map of Sanya',
    settings: '海风与光影|Sound & light',
    book: '我的三亚手账|Sanya journal',
    card: '羊纹年笺|New Year postcard',
    pause: '歇一会儿|Take a break',
  };
  return (
    <div
      className="sy-root"
      lang={english ? 'en' : 'zh-CN'}
      data-still={prefs.still || undefined}
      onPointerDownCapture={() => api.current.audio?.unlock()}
    >
      <canvas
        ref={canvas}
        key={run}
        className="sy-canvas"
        tabIndex={0}
        aria-label={tr('三亚漫游，拖动环顾|Sanya, drag to look around')}
      />
      {(!ready || state.loading || error) && (
        <StationArrival city="三亚|Sanya" region="海南 · 海棠湾|Hainan · Haitang Bay" title="风从海上来|A breeze across the sea"
          subtitle="沿着白沙滩，跨过碧海，寄出一封新春海岛来信。|Cross the turquoise sea and send a New Year letter from the island."
          art={cover} className="sy-arrival" tr={tr} onBack={close} error={error} onRetry={()=>retry(n=>n+1)}/>
      )}
      {ready && !error && (
        <>
          <StationHeader city="三亚|Sanya" place={location} tr={tr} en={english}
            onLanguage={value=>onLanguage?onLanguage(value):settings({en:value})} onBack={visiting?close:undefined}
            onTime={()=>show("settings")} replay={phase!=="live"} replayTime={phase!=="live"?state.time:undefined}
            clockOffset={clockOffset} task={currentTask} actions={actions}/>
          {notice && (
            <div role="status" className="sy-toast">
              {tr(notice)}
            </div>
          )}
          {visiting && result && !notice && (
            <div className="sy-finish" role="status">
              {(result.photo || result.card) && (
                <Print alt={tr(result.title)} src={result.photo || result.card.src} />
              )}
              <div>
                <b>{tr(result.title)}</b>
                {result.detail && <small>{tr(result.detail)}</small>}
                {journey && !nextStop && <small>{tr(JOURNEYS[journey.key].name)} ✓</small>}
                {!saved && (
                  <small>{tr('仅本次有效，存储空间不足|Storage full, saved for this visit only')}</small>
                )}
              </div>
              <button onClick={() => show('book')} aria-label={tr('查看手账|Open journal')}>
                <BookOpen size={17} />
              </button>
              <button onClick={() => showResult(null)} aria-label={tr('收起|Dismiss')}>
                <X size={16} />
              </button>
            </div>
          )}
          {visiting && (
            <>
              <Stick {...{ api, tr }} />
              {route ? (
                <button className="sy-route sy-dark" onClick={() => api.current.stopRoute()}>
                  <Footprints />
                  {tr(BY_ID[route].name)}
                  <X />
                </button>
              ) : state.chair && !at ? (
                <button className="sy-talk" onClick={() => api.current.rest()}>
                  <b>{tr('坐上躺椅|Recline')}</b>
                  <kbd>E</kbd>
                </button>
              ) : at ? (
                <Approach p={at} {...{ tr, prefs, launch, interact }} />
              ) : (
                <button className="sy-route sy-dark" onClick={() => show('map')}>
                  <Compass />
                  {tr('想去哪儿？|Where to?')}
                </button>
              )}
              <div className="sy-controls">
                {tr('WASD 移动　拖动环顾　M 地图|WASD move　Drag to look　M map')}
              </div>
            </>
          )}
          {seated && (
            <button className="sy-talk" onClick={() => api.current.rest()}>
              <b>{tr('起身|Stand up')}</b>
              <kbd>E</kbd>
            </button>
          )}
          {sailing && (
            <div className="sy-foot">
              <button onClick={() => api.current.view()}>
                <Ship />
                {tr(['跟船|Chase', '船头|Bow', '远景|Scenic'][sailing.view])}
              </button>
              <button className="sy-primary" onClick={() => api.current.land()}>
                <FastForward />
                {tr('靠岸|Land')}
              </button>
            </div>
          )}
          {game && <GameHUD {...{ game, tr, api }} />}
        </>
      )}
      {panel && (
        <Sheet
          key={panel}
          heading={titles[panel]}
          close={hide}
          wide={['map', 'book'].includes(panel)}
          tr={tr}
        >
          {panel === 'map' && (
            <Map
              {...{ book, state, tr, go, api, journey: nextStop ? journey : null, chooseJourney, visit }}
            />
          )}
          {panel === 'settings' && <Preferences {...{ prefs, tr, settings }} close={hide} />}
          {panel === 'pause' && (
            <div className="sy-actions">
              <button className="sy-primary" onClick={hide}>
                <Play />
                {tr('继续|Continue')}
              </button>
              <button
                onClick={() => {
                  hide();
                  if (seated) api.current.rest();
                  else if (game) api.current.exitGame();
                  else api.current.land();
                }}
              >
                {tr(seated ? '起身|Stand up' : game ? '退出体验|Leave activity' : '靠岸|Land')}
              </button>
            </div>
          )}
          {panel === 'book' && (
            <Album
              {...{ book, tr, api, go }}
              openCard={(i) => {
                pick(i);
                show('card');
              }}
            />
          )}
          {panel === 'card' && <Souvenir {...{ book, tr, complete }} initial={picked} />}
          {!saved && (
            <p role="alert">
              {tr(
                '浏览器空间不足或禁止存储。这次的收获只在当前页面保留，请先保存喜欢的照片。|Browser storage is unavailable. Download your photos before leaving.'
              )}
            </p>
          )}
        </Sheet>
      )}
    </div>
  );
}

function GameHUD({ game, tr, api }) {
  const heldAt = useRef(0);
  return (
    <>
      {game.reticle && (
        <div
          style={{ top: 100 * (game.frameY ?? 0.5) + '%' }}
          data-shape={game.reticle === 'brackets' ? 'brackets' : undefined}
          className={'sy-reticle' + (game.centered ? ' is-locked' : '')}
        />
      )}
      <div className={'sy-goal' + (game.quiet ? ' sy-quiet' : '')}>
        <b>{tr(game.hint)}</b>
        <span aria-live="polite">{tr(game.status)}</span>
        {game.progress != null &&
          (game.target != null ? (
            <div className="sy-gauge">
              <progress max="1" value={game.progress} />
              <i style={{ left: (game.target - 0.08) * 100 + '%' }} />
            </div>
          ) : (
            <progress max="1" value={game.progress} />
          ))}
      </div>
      {game.thumbnail && (
        <Print className="sy-preview" alt={tr('已拍到鲨鱼|Shark captured')} src={game.thumbnail} />
      )}
      {game.tools && (
        <div className="sy-gear">
          {game.tools.map(([id, label, active, completed]) => (
            <button key={id} className="sy-dark" aria-pressed={!!active} onClick={() => api.current.act(id)}>
              {completed && <Check size={15} />}
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {game.pair && (
        <div className="sy-pair">
          {game.pair.map(({ side, key, lit, label }) => (
            <button
              key={side}
              data-lit={lit}
              data-side={side}
              onPointerDown={(e) => {
                e.preventDefault();
                api.current.act(side);
              }}
              onClick={(e) => {
                if (e.detail === 0) api.current.act(side);
              }}
            >
              <kbd>{key}</kbd>
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {game.stick !== false && <Stick {...{ tr, api }} />}
      <div className="sy-play">
        {game.actions?.map(([id, label]) => (
          <button key={id} className="sy-dark" onClick={() => api.current.act(id)}>
            {tr(label)}
          </button>
        ))}
        {game.keep && (
          <button className="sy-dark" onClick={() => api.current.act('keep')}>
            {tr('收好上岸|Keep & surface')}
          </button>
        )}
        {game.secondary && (
          <button className="sy-dark" onClick={() => api.current.act('assist')}>
            {tr(game.secondary)}
          </button>
        )}
        {game.action && (
          <button
            className="sy-primary"
            data-lit={game.lit}
            aria-keyshortcuts={game.id === 'race' ? 'Space Shift' : undefined}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              heldAt.current = performance.now();
              api.current.hold(true);
            }}
            onLostPointerCapture={() => api.current.hold(false)}
            onClick={(e) =>
              api.current.act(e.detail && performance.now() - heldAt.current > 280 ? 'release' : undefined)
            }
          >
            {tr(game.action)}
            {game.shortcut && <kbd>{tr(game.shortcut)}</kbd>}
          </button>
        )}
      </div>
      <button className="sy-leave sy-dark" onClick={() => api.current.exitGame()}>
        <ArrowLeft size={16} />
        {tr('退出|Exit')}
      </button>
    </>
  );
}
