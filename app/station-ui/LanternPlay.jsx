"use client";
import { useEffect, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { editableOrModified } from './travel-controls.mjs';
import { lanternHint, lanternTitle, newLanternRound, playLantern } from './lantern-play.mjs';

const rules = {
  lights: '点一盏，自己和上下左右一起明暗互换。点亮九盏灯。|Light all nine. Each tap flips that lamp and its direct neighbours.',
  pairs: '翻出六对相同的剪纸。没配上时，点下一张继续。|Match six pairs of paper cuts. After a miss, turn over another card.',
  trail: '从青印横竖走，每格只走一次。先过 1 再过 2，走满到红灯。|From the seal, visit each tile once. No diagonals. Pass 1 then 2. Finish at the lamp.',
};
const notices = {
  hint: '点星标处|Tap the star', rewind: '退回星标处|Back to the star',
  miss: '再翻一张|Try another', pair: '成双了|A pair!',
  near: '走相邻格|Move one tile', order: '先经过 1|Pass 1 first',
  early: '最后进灯|Lamp goes last', stuck: '此路不通，点旧格回退|Blocked. Tap a past tile.',
  back: '点旧格可回退|Tap trail to undo', won: '灯花绽放|Lantern lit!',
};
const labels = {
  lotus: '荷花|Lotus', fish: '鲤鱼|Carp', tea: '盖碗|Tea bowl', moon: '月牙|Moon', fan: '折扇|Fan',
  boat: '篷船|Boat', house: '小屋|House', lantern: '灯笼|Lantern', drum: '鼓|Drum',
  dumpling: '饺子|Dumpling', kite: '风筝|Kite', pine: '松树|Pine', snow: '雪花|Snowflake',
  shell: '贝壳|Shell', palm: '椰树|Palm', sun: '太阳|Sun', panda: '熊猫|Panda',
  blossom: '木棉|Kapok', citrus: '年桔|Tangerine',
  start: '起点|Start', end: '终点灯|Finish lamp', first: '路标 1|Marker 1', second: '路标 2|Marker 2', step: '格子|Tile',
};
const localize = (text, en) => text.split('|')[en ? 1 : 0];

// Original two-colour paper cuts, drawn on the same small square as the seals.
const ink = '#1c4b4b', red = '#b93d25', gold = '#e6a041', cream = '#fff3d5';
const cuts = {
  lotus: <><path d="M20 33Q5 34 2 18Q15 18 20 33M20 33Q35 34 38 18Q25 18 20 33" fill={ink}/><path d="M20 31Q7 25 9 10Q16 12 20 22Q24 12 31 10Q33 25 20 31" fill={red}/><path d="M20 29Q10 17 20 4Q30 17 20 29" stroke={cream} fill={red}/><path d="M8 36H32" stroke={gold} strokeWidth="2"/></>,
  fish: <><path d="M28 20Q29 12 38 10L35 20L38 30Q29 27 28 20M12 12L22 6L24 14M14 28L24 33L22 26" fill={ink}/><path d="M2 20Q14 1 30 20Q15 39 2 20" fill={red}/><circle cx="9" cy="19" r="2" fill={cream}/><path d="M13 13Q19 20 13 27M18 15Q25 20 18 25" fill="none" stroke={cream} strokeWidth="1.6"/></>,
  tea: <><path d="M5 19H35Q33 33 20 33Q7 33 5 19M3 35Q20 32 37 35Q20 39 3 35" fill={ink}/><path d="M6 17Q20 4 34 17Z" fill={red}/><path d="M13 6H27L23 11H17Z" fill={gold}/><path d="M9 22Q20 29 31 22" stroke={cream} fill="none" strokeWidth="2"/></>,
  moon: <><path d="M24 3A17 17 0 1 0 37 25A15 15 0 0 1 24 3" fill={ink}/><path d="M28 6L30 12L36 14L30 16L28 22L26 16L20 14L26 12Z" fill={red}/><circle cx="13" cy="24" r="2.4" fill={gold}/></>,
  fan: <><path d="M2 15Q19-5 38 15L20 35Z" fill={red}/><path d="M9 11L20 35L30 11M20 35V7" fill="none" stroke={cream} strokeWidth="1.5"/><path d="M2 15L22 37M38 15L18 37" fill="none" stroke={ink} strokeWidth="2.7"/><circle cx="20" cy="33" r="2.5" fill={gold}/></>,
  boat: <><path d="M6 23Q7 8 19 8Q31 8 32 23H27Q27 13 19 13Q11 13 11 23" fill={ink}/><path d="M2 22Q20 29 38 22L30 32H11Z" fill={red}/><path d="M5 35H34M20 17V25" stroke={gold} strokeWidth="2"/></>,
  house: <><path d="M7 16H33V34H7Z" fill={red}/><path d="M2 18L20 4L38 18L33 20L20 12L7 20ZM15 34V22H25V34" fill={ink}/><path d="M10 23H13V28H10ZM27 23H30V28H27Z" fill={cream}/></>,
  lantern: <><path d="M12 4H28V9H12ZM12 28H28V33H12Z" fill={ink}/><rect x="5" y="9" width="30" height="19" rx="9" fill={red}/><path d="M16 10Q10 18 16 27M24 10Q30 18 24 27M20 32V38" fill="none" stroke={gold} strokeWidth="2"/></>,
  drum: <><rect x="4" y="14" width="32" height="20" rx="7" fill={red}/><path d="M4 15H36M4 32H36" stroke={ink} strokeWidth="4"/><path d="M8 21L14 26L20 21L26 26L32 21" stroke={cream} strokeWidth="2" fill="none"/><path d="M8 3L26 12M32 3L14 12" stroke={gold} strokeWidth="3"/></>,
  dumpling: <><path d="M2 23Q9 3 20 7Q31 3 38 23Q35 34 20 34Q5 34 2 23" fill={gold}/><path d="M5 23L10 20L11 14L16 15L20 10L24 15L29 14L30 20L35 23" stroke={red} strokeWidth="3" fill="none"/><path d="M11 26Q20 30 29 26" stroke={ink} strokeWidth="2" fill="none"/></>,
  kite: <><path d="M20 3L34 14L20 30L6 14Z" fill={red}/><path d="M20 3L6 14H20V30L34 14H20Z" fill={ink}/><path d="M20 30Q16 34 22 35T30 34" fill="none" stroke={gold} strokeWidth="2"/></>,
  pine: <><path d="M20 2L32 16H27L35 24H29L38 33H2L11 24H5L13 16H8Z" fill={ink}/><path d="M20 29V38" stroke={red} strokeWidth="4"/><path d="M15 15L20 10L25 15M12 24L20 19L28 24" stroke={cream} fill="none" strokeWidth="2"/></>,
  snow: <>{[0,60,120,180,240,300].map(a => <path key={a} d="M20 20V2M15 6L20 11L25 6" transform={'rotate('+a+' 20 20)'} stroke={ink} strokeWidth="2.5" fill="none"/>)}<circle cx="20" cy="20" r="4" fill={red}/></>,
  shell: <><path d="M18 34Q-2 24 4 12Q5 7 11 9Q20-1 29 9Q35 7 36 12Q42 24 22 34Z" fill={red}/><path d="M10 11L20 31L30 11M20 31V6" stroke={cream} strokeWidth="2" fill="none"/><path d="M14 36H26" stroke={ink} strokeWidth="4"/></>,
  palm: <><path d="M20 12Q19 30 11 36H19Q24 27 23 12Z" fill={red}/><path d="M21 14Q7 14 4 25Q5 15 11 12L2 13Q10 5 19 10Q19 6 12 3Q20 1 23 9Q31 3 38 10Q31 9 27 13Q39 14 36 25Q31 16 21 14" fill={ink}/><circle cx="25" cy="17" r="3" fill={gold}/></>,
  sun: <><circle cx="20" cy="20" r="10" fill={red}/>{[0,45,90,135,180,225,270,315].map(a => <path key={a} d="M20 2V7" transform={'rotate('+a+' 20 20)'} stroke={gold} strokeWidth="3.5"/>)}</>,
  panda: <><circle cx="9" cy="10" r="6" fill={ink}/><circle cx="31" cy="10" r="6" fill={ink}/><ellipse cx="20" cy="21" rx="16" ry="14" stroke={ink} strokeWidth="2" fill={cream}/><path d="M9 19Q15 12 18 19Q15 28 9 23M31 19Q25 12 22 19Q25 28 31 23M16 26H24L20 30Z" fill={ink}/><circle cx="14" cy="19" r="1.5" fill={cream}/><circle cx="26" cy="19" r="1.5" fill={cream}/></>,
  blossom: <>{[0,72,144,216,288].map(a => <path key={a} d="M20 22Q6 3 20 2Q34 3 20 22" transform={'rotate('+a+' 20 20)'} fill={red} stroke={cream}/>)}<circle cx="20" cy="20" r="5" fill={gold}/><circle cx="20" cy="20" r="2" fill={ink}/></>,
  citrus: <><path d="M18 13Q16 2 31 3Q31 12 18 13" fill={ink}/><ellipse cx="20" cy="24" rx="15" ry="13" fill={gold} stroke={red} strokeWidth="2"/><path d="M11 22Q11 17 16 16" fill="none" stroke={cream} strokeWidth="3"/></>,
};

function PaperCut({ name }) {
  return <svg className="nyh-lp-cut" aria-hidden="true" viewBox="0 0 40 40" strokeLinecap="round">{cuts[name]}</svg>;
}

function Lamp({ lit, motif }) {
  return <svg className="nyh-lp-lamp" aria-hidden="true" viewBox="0 0 48 52" fill="none" strokeLinecap="round">
    <g stroke={lit ? '#f9ce76' : '#90a7a4'} strokeWidth="1.3">
      <path d="M24 1V6M15 6H33M15 39H33M24 39V50M21 45V49M27 45V49"/>
      <rect x="4" y="9" width="40" height="27" rx="13.5" fill={lit ? '#c43822' : '#173738'} strokeDasharray={lit ? undefined : '3 2'}/>
      <path d="M17 9C8 16 8 29 17 36M31 9C40 16 40 29 31 36" opacity=".85"/>
    </g>
    {lit ? <><circle cx="24" cy="22.5" r="10" fill={cream}/><g transform="translate(15 13.5) scale(.45)">{cuts[motif]}</g></>
      : <path d="M20 23H28" stroke="#a7bfba" strokeWidth="2"/>}
  </svg>;
}

function CardBack() {
  return <svg className="nyh-lp-cut" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="#f1cc83" strokeWidth="1.5">
    <path d="M20 1L39 20L20 39L1 20ZM20 6L34 20L20 34L6 20Z" opacity=".65"/>
    <path d="M20 12L28 20L20 28L12 20ZM14 14H26V26H14Z"/>
    <circle cx="20" cy="20" r="3" fill="#ffd995"/>
  </svg>;
}

const directions = { 1: 'e', '-1': 'w', 4: 's', '-4': 'n' };
function TrailTile({ state, i, position }) {
  const { board, motif, trail } = state;
  const tile = board[i];
  const isCurrent = trail.at(-1) === i;
  const links = position < 0 ? [] : [trail[position - 1], trail[position + 1]].filter(Number.isInteger);
  return <>
    {links.map(next => <span key={next} className="nyh-lp-thread" data-dir={directions[next - i]}/>)}
    {tile === 'end' ? <Lamp lit motif={motif}/> : (
      <span className="nyh-lp-bead">
        {tile === 'first' ? '1' : tile === 'second' ? '2' : isCurrent || tile === 'start' ? <PaperCut name={motif}/> : null}
      </span>
    )}
  </>;
}

function tileView(state, i, en) {
  const value = state.board[i];
  if (state.kind === 'lights') {
    return {
      face: value ? 'lit' : 'dim',
      label: localize(value ? '亮灯|Lit lamp' : '暗灯|Unlit lamp', en),
      art: <Lamp lit={value} motif={state.motif}/>,
    };
  }
  if (state.kind === 'pairs') {
    const matched = state.matched.includes(i);
    const shown = matched || state.open.includes(i);
    return {
      face: matched ? 'paired' : shown ? 'open' : 'down',
      label: shown ? localize(labels[value], en) + (matched ? localize('，已配对|, matched', en) : '') :
        localize('未翻开|Face down', en),
      art: shown ? <PaperCut name={value}/> : <CardBack/>,
    };
  }
  const position = state.trail.indexOf(i);
  const current = state.trail.at(-1) === i;
  return {
    face: current ? 'current' : position >= 0 ? 'past' : value,
    label: localize(labels[value], en) + (current ? localize('，当前位置|, here', en) :
      position >= 0 ? localize('，已走过，点此回退|, visited, press to rewind', en) : ''),
    art: <TrailTile state={state} i={i} position={position}/>,
  };
}

function boardKeys(e, columns) {
  if (e.defaultPrevented || editableOrModified(e) || e.shiftKey) return;
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.repeat) e.preventDefault();
    e.stopPropagation();
    return;
  }
  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
  if (!offset) return;
  e.preventDefault();
  e.stopPropagation();
  const tiles = e.currentTarget.children;
  const index = Array.prototype.indexOf.call(tiles, e.target);
  if (index < 0 || (offset === -1 && index % columns === 0) || (offset === 1 && index % columns === columns - 1)) return;
  tiles[index + offset]?.focus();
}

function Round({ city, stopId, stopIndex, en, onWin }) {
  const [state, setState] = useState(() => newLanternRound(city, stopId, stopIndex));
  const sent = useRef(false);
  useEffect(() => {
    if (!state.won || sent.current) return;
    sent.current = true;
    onWin();
  }, [state.won, onWin]);

  const { kind, board, won, hint } = state;
  const progress = kind === 'lights' ? board.filter(Boolean).length + ' / 9' :
    kind === 'pairs' ? (state.matched.length / 2) + ' / 6' : state.trail.length + ' / 12';
  const notice = won ? 'won' : state.notice || (kind === 'trail' && state.trail.length > 1 ? 'back' : '');
  const title = lanternTitle(city, stopId, en, stopIndex);

  return <div className="nyh-lp" data-kind={kind} lang={en ? 'en' : 'zh-CN'}>
    <div className="nyh-lp-rules">{localize(rules[kind], en)}</div>
    <div className="nyh-lp-board" role="group" aria-label={title}
      onKeyDown={e => boardKeys(e, kind === 'lights' ? 3 : 4)}>
      {board.map((_, i) => {
        const { face, label, art } = tileView(state, i, en);
        const name = (i + 1) + ' · ' + label + (hint === i ? localize('，提示|, hint', en) : '');
        return <button key={i} type="button" className="nyh-lp-tile" data-face={face}
          data-hint={hint === i || undefined} title={name} aria-label={name} disabled={won}
          aria-disabled={face === 'paired' || undefined}
          onClick={() => setState(prev => playLantern(prev, i))}>
          {art}
          {hint === i && <svg aria-hidden="true" className="nyh-lp-star" viewBox="0 0 20 20">
            <path d="M10 1L13 7L19 8L14 13L16 19L10 16L4 19L6 13L1 8L7 7Z" fill="#ffdb73" stroke="#713522"/>
          </svg>}
        </button>;
      })}
    </div>
    <div className="nyh-lp-foot">
      <div className="nyh-lp-status" role="status" aria-atomic="true">
        <span>{progress}</span>
        {notice && <span>{localize(notices[notice], en)}{hint !== null && ' · '+(hint + 1)}</span>}
      </div>
      {kind !== 'pairs' && <button type="button" className="nyh-lp-action" disabled={won}
        onClick={() => setState(lanternHint)}>
        <Lightbulb aria-hidden="true"/>{en ? 'Hint' : '提示'}
      </button>}
      <button type="button" className="nyh-lp-action" disabled={won}
        onClick={() => setState(newLanternRound(city, stopId, stopIndex))}>
        <RotateCcw aria-hidden="true"/>{en ? 'Retry' : '重来'}
      </button>
    </div>
  </div>;
}

// A locale switch preserves the round. A different stop starts a fresh puzzle.
export function LanternPlay(props) {
  return <Round key={[props.city, props.stopId, props.stopIndex].join('/')} {...props}/>;
}
