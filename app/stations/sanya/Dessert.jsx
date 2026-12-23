import { useId, useRef, useState, useEffect } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { toppings, orderFor, taste, tableFor, placeBowl } from './kitchen.mjs';

function Food({ type }) {
  if (type === 2)
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M4 21Q4 7 15 8M14 23Q25 25 26 12" stroke="#b56829" strokeWidth="8" />
        <path d="M4 21Q4 7 15 8M14 23Q25 25 26 12" stroke="#ffcd62" strokeWidth="6" />
        <path d="M3 21h2M14 22v2M25 12h2M15 7v2" stroke="#aa5828" strokeWidth="2.5" />
      </g>
    );
  if (type === 3)
    return (
      <g transform="rotate(13,15,15)">
        <path d="M1 21Q14 34 29 21L15 2Z" fill="#faf1ab" stroke="#377949" strokeWidth="2" />
        <path d="M3 19Q15 28 27 19L15 2Z" fill="#f84f35" />
        <path d="M12 16l1 -2M19 19l1 -2" stroke="#552c27" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  if (type === 4)
    return (
      <g>
        {[-3, 6, 15].map((x, i) => (
          <g key={x} transform={'translate(' + x + ' ' + (i % 2 ? 3 : 0) + ') rotate(20 11 15)'}>
            <path d="M5 3Q12 13 7 27L15 25Q19 12 12 2Z" fill="#fffae8" stroke="#ac704c" strokeWidth="1.5" />
            <path d="M14 4Q19 16 15 22" fill="none" stroke="#ba7746" strokeWidth="2" />
          </g>
        ))}
      </g>
    );
  return (
    <g>
      {[
        [6, 17, -9],
        [10, 8, -35],
        [20, 9, 40],
        [24, 18, -20],
        [14, 22, 45],
        [14, 15, 10],
      ].map(([x, y, a]) => (
        <g key={x + ':' + y} transform={'translate(' + x + ' ' + y + ') rotate(' + a + ')'}>
          <ellipse
            rx="5"
            ry="4"
            fill={['#a73429', '#789741', 0, 0, 0, '#e4c282'][type]}
            stroke={['#7f211b', '#42702b', 0, 0, 0, '#ae8557'][type]}
          />
          <path d="M-1.8 -1.5 Q0 -3 1 -1" stroke="#fff1b6" fill="none" strokeWidth="1.2" />
        </g>
      ))}
    </g>
  );
}

function Bowl({ scoops, milk, line, pouring }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const y = 107 - milk * 0.81;
  return (
    <svg className="sy-treat" viewBox="0 0 248 146" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d="M31 24C31 76 60 110 124 112C188 110 217 76 217 24Z" />
        </clipPath>
      </defs>
      <ellipse cx="124" cy="127" rx="103" ry="13" fill="#ab6e38" opacity=".24" />
      <ellipse cx="124" cy="120" rx="91" ry="13" fill="#a44a24" />
      <ellipse cx="124" cy="118" rx="91" ry="11" fill="#f1b461" />
      <rect x="90" y="99" width="68" height="22" rx="6" fill="#117c75" />
      <path
        d="M30 23C30 78 61 112 124 115C187 112 218 78 218 23Q124 -4 30 23Z"
        fill="#c8e6d9"
        stroke="#155753"
        strokeWidth="4"
      />
      <ellipse cx="124" cy="23" rx="93" ry="12" stroke="#22716d" strokeWidth="4" fill="#9bd3c9" />
      <g clipPath={'url(#' + id + ')'}>
        {milk > 0 && (
          <>
            <rect x="29" y={y} width="188" height={124 - y} fill="#fff7d7" />
            <ellipse cx="124" cy={y} rx="94" ry="8" fill="#fffef5" />
            <path d="M48 35Q54 104 137 112" fill="none" stroke="#f2ca8e" opacity=".63" strokeWidth="9" />
          </>
        )}
        {scoops.map((type, i) => (
          <g
            key={type}
            transform={
              'translate(' +
              (108 + (i - 1) * Math.min(43, 25 + milk * 0.33)) +
              ' ' +
              Math.max(20, y - 23 + (i % 2) * 6) +
              ')'
            }
          >
            <Food type={type} />
          </g>
        ))}
        {line != null && (
          <line
            x1="31"
            x2="217"
            y1={107 - line * 0.81}
            y2={107 - line * 0.81}
            stroke="#de8c16"
            strokeDasharray="7 5"
            strokeWidth="3"
          />
        )}
      </g>
      {pouring && <path d={'M154 0 Q137 8 133 ' + (y + 2)} stroke="#fff7de" strokeWidth="7" fill="none" />}
      <path d="M28 24Q119 52 220 24" fill="none" stroke="#166861" strokeWidth="4" />
      <path d="M30 27Q119 53 218 27" fill="none" stroke="#ffe69c" strokeWidth="2" />
      <path
        d="M43 44Q51 69 66 79"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".65"
      />
    </svg>
  );
}
export function Sundae({ scoops }) {
  return <Bowl scoops={scoops} milk={73} />;
}

export function Dessert({ book, complete, tr, api }) {
  const order = orderFor(book.done.cooler);
  const [scoops, scoop] = useState([]),
    [milk, pour] = useState(0);
  const [hint, help] = useState(false),
    timer = useRef(),
    held = useRef(false);
  const [pouring, setPouring] = useState(false);
  const tasteKey = taste(order, scoops, milk);
  function stop() {
    clearInterval(timer.current);
    timer.current = null;
    setPouring(false);
  }
  useEffect(() => {
    const cancel = () => {
      clearInterval(timer.current);
      timer.current = null;
      setPouring(false);
    };
    window.addEventListener('blur', cancel);
    return () => {
      clearInterval(timer.current);
      window.removeEventListener('blur', cancel);
    };
  }, []);
  function serve() {
    if (tasteKey !== 'ready') {
      help(true);
      api.current.audio?.cue('miss');
      return;
    }
    complete({
      id: 'cooler',
      title: '阿婆的清补凉|Grandma’s dessert',
      dessert: scoops,
      detail:
        '椰奶里加了' +
        scoops.map((i) => toppings[i].split('|')[0]).join('、') +
        '。这一碗，刚刚好。|Made with ' +
        scoops.map((i) => toppings[i].split('|')[1]).join(', ') +
        '. Just right!',
    });
  }
  const issue = {
    ingredients: '选三样，记得留两格给客人点的料。|Select three, including both favourites.',
    more: '还差一点椰奶。|Add a little more milk.',
    less: '满了，倒回壶里再试。|A little too full. Empty the bowl and try again.',
  };
  return (
    <>
      <p>
        {tr('选三样料，记得放|Pick three, including ')}
        {tr(toppings[order.likes[0]])}
        {tr('和| and ')}
        {tr(toppings[order.likes[1]])}
        {tr('。按住倒椰奶，到了金线就松手。|. Hold to pour and release at the gold line.')}
      </p>
      <Bowl {...{ scoops, milk, pouring }} line={order.line} />
      <div className="sy-toppings">
        {toppings.map((v, i) => (
          <button
            key={v}
            aria-pressed={scoops.includes(i)}
            onClick={() => {
              api.current.audio?.note(i);
              scoop((a) => (a.includes(i) ? a.filter((n) => n !== i) : [...a.slice(-2), i]));
              help(false);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 30 30">
              <Food type={i} />
            </svg>
            {tr(v)}
          </button>
        ))}
      </div>
      <div className="sy-actions">
        <button
          onClick={() => {
            stop();
            pour(0);
            help(false);
          }}
        >
          {tr('倒回壶里|Empty')}
        </button>
        <button
          className="sy-milk"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            stop();
            help(false);
            held.current = false;
            setPouring(true);
            timer.current = setInterval(() => {
              held.current = true;
              pour((m) => Math.min(100, m + 2));
            }, 54);
          }}
          onPointerUp={stop}
          onLostPointerCapture={stop}
          onPointerCancel={stop}
          onClick={(e) => {
            if (!e.detail || !held.current) pour((m) => Math.min(100, m + 4));
          }}
        >
          {tr('倒椰奶|Pour')} {milk}%
        </button>
        <button className="sy-primary" onClick={serve}>
          {tr('端上桌|Serve')}
        </button>
      </div>
      <div className="sy-helper">
        <small role="status">
          {tasteKey === 'ready'
            ? tr('刚刚好，端上桌吧！|Perfect, serve it!')
            : hint
              ? tr(issue[tasteKey])
              : tr('金线|Target') + ' ' + order.line + '%'}
        </small>
        <button
          onClick={() => {
            stop();
            pour(order.line);
            api.current.audio?.cue('mark');
          }}
        >
          {tr('请阿婆帮倒|Help pour')}
        </button>
      </div>
    </>
  );
}
export function Supper({ tr, book, complete, api }) {
  const party = tableFor(book.done.supper);
  const [selected, select] = useState(0);
  const [seats, place] = useState([null, null, null]);
  const [note, tell] = useState('');
  const plates = [party[1].wants, party[2].wants, party[0].wants];
  const label = (t) => t.map((i) => tr(toppings[i])).join(' · ');
  function serve() {
    const missing = party.findIndex((p, i) => p.wants !== plates[seats[i]]);
    if (missing >= 0) {
      select(missing);
      tell(tr(party[missing].guest) + tr('想吃| would like ') + label(party[missing].wants));
      return;
    }
    complete({
      id: 'supper',
      title: '年夜甜品上桌了|Dessert for everyone',
      detail:
        '三碗清补凉，三种口味。阿海给你留了个靠窗的座位。|Three bowls, three favourites. Hai saved you the window seat.',
    });
  }
  return (
    <>
      <p>
        {tr(
          '先点客人，再把合口味的那碗放到他面前。点错可以换。|Pick a guest, then a bowl. You can swap them at any time.'
        )}
      </p>
      <div className="sy-guests">
        {party.map(({ guest, wants }, i) => (
          <button
            key={guest}
            aria-pressed={selected === i}
            onClick={() => {
              select(i);
              tell('');
            }}
          >
            <b>{tr(guest)}</b>
            <span>{label(wants)}</span>
            {seats[i] === null ? (
              <em>{tr('空位|Waiting')}</em>
            ) : (
              <em>
                {tr('第|No. ')}
                {seats[i] + 1}
                {tr('碗| ')}
                {wants === plates[seats[i]] && <Check size={14} />}
              </em>
            )}
          </button>
        ))}
      </div>
      <div className="sy-guests">
        {plates.map((plate, i) => (
          <button
            key={i}
            aria-pressed={seats[selected] === i}
            onClick={() => {
              const next = placeBowl(seats, selected, i);
              place(next);
              tell('');
              api.current.audio?.note([2, 4, 5][i]);
              const first = next.findIndex((v) => v === null);
              if (first !== -1) select(first);
            }}
          >
            <Sundae scoops={plate} />
            <b>
              {tr('第|No. ')}
              {i + 1}
              {tr('碗| ')}
            </b>
            <span>{label(plate)}</span>
            {seats.includes(i) && <em>{tr(party[seats.indexOf(i)].guest)}</em>}
          </button>
        ))}
      </div>
      {note && <small role="status">{note}</small>}
      <div className="sy-actions">
        <button
          onClick={() => {
            select(0);
            place([null, null, null]);
            tell('');
          }}
        >
          <RotateCcw size={15} />
          {tr('重新摆|Reset')}
        </button>
        <button className="sy-primary" onClick={serve}>
          {tr('开席啦|Serve')}
        </button>
      </div>
    </>
  );
}
