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
  RotateCcw,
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
import { Souvenir, Album, Pastime, Print } from './Keepsakes.jsx';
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
function Guide({ p, tr, prefs, launch, book, close, complete, api, open }) {
  const [choice, select] = useState(() => (prefs.still && hasRideView(p.id) ? 1 : 0));
  const ferry = ['pier', 'landing'].includes(p.id);
  const custom = ['bridge', 'cooler', 'paper', 'supper', 'post'].includes(p.id);
  const sport = ['surf', 'jet', 'fly', 'reef'].includes(p.id);
  const steady = hasRideView(p.id);
  const two = p.id === 'race' || p.id === 'funnel';
  const options = ferry
    ? ['直航 · 约 48 秒|Direct · 48s', '观光 · 约 85 秒|Scenic · 85s']
    : p.id === 'surf'
      ? ['外线 · 缓弯|Outer · wide', '内线 · 急弯|Inner · tight']
      : p.id === 'veranda'
        ? ['青椰 · 当下|Green · now', '金椰 · 落日|Gold · dusk', '冰椰 · 夜海|Iced · night']
        : steady
          ? ['第一视角|First person', '平稳远景|Steady view']
          : null;
  return (
    <>
      <div className="sy-quote">
        <b>{tr(p.host)}</b>
        <p>{tr(p.greeting)}</p>
      </div>
      {custom ? (
        <Pastime {...{ p, tr, book, close, complete, api, open }} />
      ) : (
        <>
          {options && (
            <div className="sy-options">
              {options.map((a, i) => (
                <button key={a} aria-pressed={choice === i} onClick={() => select(i)}>
                  {tr(a)}
                </button>
              ))}
            </div>
          )}
          {two && (
            <small>
              {tr(
                p.id === 'race'
                  ? '同屏两人各用一条滑道。左边按 F，右边按 J，手机直接点各自的按钮。|Two players, one screen. Tap your lane or press F and J.'
                  : '同屏两人共坐一筏。左弯按 F，右弯按 J，手机点亮起的一侧。|Share a raft on one screen. Tap the lit side, or use F and J.'
              )}
            </small>
          )}
          {p.id === 'rock' && (
            <p>
              {tr(
                '取景时回放大年初一的日出，拍完恢复当前光线。|Frame the first dawn of the new year. The light returns to normal after the photo.'
              )}
            </p>
          )}
          {p.id === 'drop' && choice === 0 && (
            <p>
              {tr(
                '可拖动视角看脚下。按「准备开舱」才倒数，随时能退出。|Drag to look down. Arm when ready. Leave anytime.'
              )}
            </p>
          )}
          <div className="sy-actions">
            <button className="sy-primary" onClick={() => launch(p, choice, false)}>
              {tr(p.verb)} <ChevronRight size={16} />
            </button>
            {two && (
              <button onClick={() => launch(p, choice, false, true)}>{tr('同屏双人|Two players')}</button>
            )}
            {(sport || steady || ['wave', 'shark', 'splash'].includes(p.id)) && (
              <button onClick={() => launch(p, choice, true)}>{tr('辅助体验|Assisted')}</button>
            )}
          </div>
        </>
      )}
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
          ['en', 'English · 英文|简体中文'],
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
          '轻量画质在下次进入时生效。光线按三亚日照估算，观景回放可随时切回当地时间。|Light graphics apply on your next visit. Sunlight is estimated for Sanya. You can switch back to local time anytime.'
        )}
      </small>
    </>
  );
}

export default function Sanya({ en, still = false, low = false, mute = false, onMute, close } = {}) {
  const api = useRef({}),
    canvas = useRef(),
    bookRef = useRef(),
    initial = useRef({ en, still, low, mute });
  const [state, setState] = useState(neutral),
    [book, setBook] = useState(readJournal(null));
  const [prefs, setPrefs] = useState(() => readSettings(null, { en, still, low, mute }));
  const [panel, show] = useState(''),
    [guide, setGuide] = useState(''),
    [result, showResult] = useState();
  const [picked, pick] = useState(0);
  const [journey, chooseJourney] = useState(null);
  const nextStop = BY_ID[destination(journey)];
  const [notice, tell] = useState(''),
    [saved, markSaved] = useState(true),
    [run, retry] = useState(0);
  const tr = (s) => decode(prefs.en, s);
  const interact = useCallback((id) => {
    setGuide(id);
    show('guide');
  }, []);
  const complete = useCallback((value) => {
    const next = record(bookRef.current, value);
    bookRef.current = next;
    setBook(next);
    markSaved(persist(loadLocal(), JOURNAL_KEY, next));
    chooseJourney((current) => advance(current, value));
    pick(0);
    showResult(value);
    show('result');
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
  function settings(patch) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    persist(loadLocal(), PREF_KEY, next);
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
    if (onFoot) {
      if (!api.current.walkTo(id))
        tell('这条路绕不过去，换个起点试试。|No clear path. Try a different starting point.');
    } else api.current.travel(id);
  }
  async function launch(p, choice = 0, assist = false, duo = false) {
    hide();
    const options = {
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
    if (p.id === 'veranda')
      Object.assign(options, {
        phase: [prefs.phase, 'dusk', 'night'][choice],
        tune: book.tune,
        cut: book.cut,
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
  const { sailing, game, route, ready, error } = state;
  const visiting = ready && !game && !sailing && !state.loading;
  const at = BY_ID[state.near],
    phase = game?.phase || prefs.phase;
  const Phase =
    phase === 'live' ? (state.time < '06:00' || state.time > '19:00' ? Moon : Sun) : phaseIcons[phase];
  useEffect(() => {
    function shortcut(e) {
      if (!ready || panel || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyM' && visiting) show('map');
      if (e.code === 'Escape') {
        if (game) api.current.exitGame();
        else if (route) api.current.stopRoute();
        else if (sailing) api.current.land();
        else show('settings');
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [game, panel, ready, route, sailing, visiting]);

  const titles = {
    guide: BY_ID[guide]?.name,
    map: '三亚游览图|Map of Sanya',
    settings: '海风与光影|Sound & light',
    book: '我的三亚手账|Sanya journal',
    result: result?.title,
    card: '羊纹年笺|New Year postcard',
    pause: '歇一会儿|Take a break',
  };
  return (
    <div
      className="sy-root"
      lang={prefs.en ? 'en' : 'zh-CN'}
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
        <div className="sy-loading" role="status">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 700"
            preserveAspectRatio="xMidYMid slice"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1 }}
          >
            <defs>
              <path
                id="sy-frond"
                d="M0 0 Q89 -88 212 25 Q169 2 147 4 L154 17 L128 4 L136 21 L104 1 L110 18 L87 4 L91 19 L64 4 L69 16 L40 4Z"
              />
            </defs>
            <path
              fill="#16465c"
              d="M0 389 Q135 269 222 357 L295 347 439 398H0 M870 399L1000 361 1060 372 1200 320V399"
            />
            <path fill="#092f38" d="M0 700V534Q211 515 364 635L780 700 M867 464h113l-24 14h-66Z" />
            <path fill="#ffe5be" d="M926 457V334L879 457ZM931 361V457H970Z" />
            {Array.from({ length: 26 }, (_, i) => (
              <path
                key={i}
                stroke="#ffd6a0"
                strokeWidth="2"
                opacity=".49"
                d={`M${780 + Math.sin(i * 7) * 34} ${406 + i * 5}h${60 + Math.cos(i) * 43}`}
              />
            ))}
            {[0, 1].map((i) => (
              <g
                key={i}
                fill="#052e35"
                transform={i ? 'translate(1055 86) scale(-.94 .94)' : 'translate(230 167) scale(1.42)'}
              >
                <path d="M0 0Q-115 156 -94 660H-159Q-129 111 -8 -4Z" />
                {[-162, -124, -82, -43, -12, 17, 54, 126, 163].map((a) => (
                  <use key={a} href="#sy-frond" transform={`rotate(${a})`} />
                ))}
              </g>
            ))}
          </svg>
          <Waves size={44} />
          <strong>{tr(error || '风从海上来|A breeze across the sea')}</strong>
          {!error ? (
            <span>{tr('三亚 · 海棠湾|Sanya · Haitang Bay')}</span>
          ) : (
            <button onClick={() => retry((n) => n + 1)}>{tr('重新进入|Try again')}</button>
          )}
          {error && close && <button onClick={close}>{tr('返回九站|Back to the nine stops')}</button>}
        </div>
      )}
      {ready && !error && (
        <>
          <div className="sy-top">
            <div className="sy-place">
              {close && visiting ? (
                <button className="sy-icon" title={tr('返回九站|Leave Sanya')} onClick={close}>
                  <ArrowLeft />
                </button>
              ) : (
                <span className="sy-seal" aria-hidden="true">
                  三<br />亚
                </span>
              )}
              <div>
                <h1>
                  {tr(game?.title || (sailing ? '海棠湾航渡|Island crossing' : REGIONS[state.region].name))}
                </h1>
                <small>
                  <Phase size={14} />
                  {state.time} {phase !== 'live' ? tr('回放|Replay') : tr('三亚|Sanya')}
                </small>
              </div>
            </div>
            <div className="sy-tools">
              {visiting && (
                <>
                  <button onClick={() => show('map')}>
                    <MapIcon />
                    {tr('地图|Map')}
                  </button>
                  <button onClick={() => show('book')}>
                    <BookOpen />
                    {tr('手账|Journal')}
                    {book.stamp && <i />}
                  </button>
                </>
              )}
              <button
                className="sy-icon"
                title={tr(prefs.mute ? '打开声音|Unmute' : '静音|Mute')}
                onClick={() => settings({ mute: !prefs.mute })}
              >
                {prefs.mute ? <VolumeX /> : <Volume2 />}
              </button>
              {visiting ? (
                <button
                  className="sy-icon"
                  title={tr('声音、语言与光影|Sound, language and light')}
                  onClick={() => show('settings')}
                >
                  <Settings2 />
                </button>
              ) : (
                <button className="sy-icon" title={tr('暂停|Pause')} onClick={() => show('pause')}>
                  <Pause />
                </button>
              )}
            </div>
          </div>
          {notice && (
            <div role="status" className="sy-toast">
              {tr(notice)}
            </div>
          )}
          {visiting && nextStop && !route && !notice && (
            <button className="sy-dark sy-next" onClick={() => show('map')}>
              <Compass size={16} />
              {journey.index + 1}/3　{tr(nextStop.name)}
              <ChevronRight size={14} />
            </button>
          )}
          {visiting && (
            <>
              <Stick {...{ api, tr }} />
              <div className="sy-take">
                <button
                  className="sy-icon sy-camera"
                  onClick={snap}
                  aria-label={tr('拍一张风景照|Take a picture')}
                >
                  <Camera />
                </button>
                <small>{tr('拍照|Photo')}</small>
              </div>
              {route ? (
                <button className="sy-route sy-dark" onClick={() => api.current.stopRoute()}>
                  <Footprints />
                  {tr(BY_ID[route].name)}
                  <X />
                </button>
              ) : at ? (
                <button className="sy-talk" onClick={() => interact(at.id)}>
                  <span>{tr(at.host)}</span>
                  <b>{tr(at.verb)}</b>
                  <kbd>E</kbd>
                  <ChevronRight />
                </button>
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
          {panel === 'guide' && (
            <Guide
              {...{ book, tr, prefs, launch, api, complete }}
              p={BY_ID[guide]}
              open={show}
              close={hide}
            />
          )}
          {panel === 'pause' && (
            <div className="sy-actions">
              <button className="sy-primary" onClick={hide}>
                <Play />
                {tr('继续|Continue')}
              </button>
              <button
                onClick={() => {
                  hide();
                  if (game) api.current.exitGame();
                  else api.current.land();
                }}
              >
                {tr(game ? '回到岸上|Back to shore' : '靠岸|Land')}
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
          {panel === 'result' && (
            <>
              {result.photo && <Print className="sy-photo" alt={tr(result.title)} src={result.photo} />}
              {result.card && <Print className="sy-photo" alt={tr(result.title)} src={result.card.src} />}
              {result.detail && <p>{tr(result.detail)}</p>}
              {!result.duo &&
                result.score != null &&
                book.best[result.track || result.id] != null &&
                result.score > 1 && (
                  <p>
                    {tr('这次|This run')} {result.score} · {tr('最佳|Best')}{' '}
                    {book.best[result.track || result.id]}
                  </p>
                )}
              {result.earned !== false && result.id !== 'camera' && book.stamp && (
                <div className="sy-earned">
                  <Check size={16} />
                  {tr('三亚章已收入手账|Sanya stamp collected')}
                </div>
              )}
              {result.duo && result.scores && (
                <p>
                  {tr('成功加速|Boosts')}　{result.scores[0]} / 3　·　{result.scores[1]} / 3
                </p>
              )}
              {journey && !nextStop && (
                <p className="sy-homecoming">
                  {tr(JOURNEYS[journey.key].name)} · {tr('三站都走过啦！|All three stops visited!')}
                </p>
              )}
              <div className="sy-actions">
                {nextStop && result.earned !== false && (
                  <button className="sy-primary" onClick={() => visit(nextStop.id)}>
                    {tr('去|To')} {tr(nextStop.name)}
                    <ChevronRight size={16} />
                  </button>
                )}
                {result.photo && nextStop?.id !== 'post' && (
                  <button className={nextStop ? '' : 'sy-primary'} onClick={() => show('card')}>
                    {tr('印成年笺|Make postcard')}
                  </button>
                )}
                {result.id !== 'camera' && result.id !== 'post' && (
                  <button onClick={() => interact(result.id)}>
                    <RotateCcw size={16} />
                    {tr('再玩一次|Again')}
                  </button>
                )}
                <button onClick={() => show('book')}>{tr('看手账|Journal')}</button>
                <button onClick={hide}>{tr('继续逛|Explore')}</button>
              </div>
            </>
          )}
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
          className={'sy-reticle' + (game.centered ? ' is-locked' : '')}
        />
      )}
      <div className={'sy-goal' + (game.quiet ? ' sy-quiet' : '')}>
        <b>{tr(game.hint)}</b>
        <span aria-live="polite">{tr(game.status)}</span>
        {game.progress != null && <progress max="1" value={game.progress} />}
      </div>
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
