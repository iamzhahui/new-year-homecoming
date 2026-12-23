import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, Download, Music2, Play, RotateCcw, Scissors, Send } from 'lucide-react';
import { BY_ID } from './atlas.mjs';
import { Sundae, Supper, Dessert } from './Dessert.jsx';
import { captions, fish } from './journal.mjs';
import { makeCard } from './card.mjs';

// All photographs are small, user-made JPEG data URLs. There is no network
// image source or remote optimizer in the standalone preview.
export function Print({ src, alt, className, thumbnail = false }) {
  return (
    <picture className="sy-print">
      <img
        src={src}
        alt={alt}
        className={className}
        loading={thumbnail ? 'lazy' : 'eager'}
        decoding="async"
      />
    </picture>
  );
}

function Photographs({ book, chosen, onPick, tr }) {
  return (
    <div className="sy-film">
      {book.photos.map((p, i) => (
        <button key={p.when} aria-pressed={i === chosen} onClick={() => onPick(i)}>
          <Print
            thumbnail
            src={p.src}
            alt={tr(BY_ID[p.id]?.name || '海风留影|Sanya snapshot') + ' ' + (i + 1)}
          />
        </button>
      ))}
    </div>
  );
}

export function Souvenir({ book, tr, complete, initial = 0 }) {
  const [palm, frame] = useState(!!book.done.veranda);
  const [index, pick] = useState(initial),
    [ink, paint] = useState(0),
    [caption, choose] = useState(0);
  const [card, develop] = useState(null),
    [problem, fail] = useState(false);
  const preview = useRef();
  const photo = book.photos[index];
  const en = tr('中|en') === 'en';
  useEffect(() => {
    if (!photo) return;
    let canceled = false;
    const off = document.createElement('canvas');
    makeCard(off, photo, ink, caption, book.cut, (s) => s.split('|')[+en], palm)
      .then((src) => {
        if (canceled) return;
        const canvas = preview.current;
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.getContext('2d').drawImage(off, 0, 0);
        fail(false);
        develop({ ...photo, ink, caption, src, palm });
      })
      .catch(() => {
        if (!canceled) fail(true);
      });
    return () => {
      canceled = true;
    };
  }, [photo, ink, caption, en, book.cut, palm]);
  if (!photo) return <p>{tr('先拍一张你眼里的三亚。|Take a photo of Sanya first.')}</p>;
  const ready =
    card &&
    card.ink === ink &&
    card.caption === caption &&
    card.when === photo.when &&
    card.palm === palm &&
    !problem;
  return (
    <>
      <canvas className="sy-card" ref={preview} aria-label={tr('年笺预览|Postcard preview')} />
      {problem && <p role="alert">{tr('照片未能读取，请换一张。|Try a different photo.')}</p>}
      <Photographs book={book} tr={tr} chosen={index} onPick={pick} />
      <div className="sy-options">
        {book.done.veranda > 0 && (
          <button aria-pressed={palm} onClick={() => frame(!palm)}>
            {tr('椰影框|Palms')}
          </button>
        )}
        {['朱砂|Red', '椰青|Jade', '靛蓝|Indigo'].map((v, i) => (
          <button key={v} aria-pressed={ink === i} onClick={() => paint(i)}>
            {tr(v)}
          </button>
        ))}
      </div>
      <select
        aria-label={tr('拜年话|Greeting')}
        value={caption}
        onChange={(e) => choose(Number(e.target.value))}
      >
        {captions.map((text, i) => (
          <option key={text} value={i}>
            {tr(text)}
          </option>
        ))}
      </select>
      <div className="sy-actions">
        <button
          disabled={!ready}
          className="sy-primary"
          onClick={() =>
            complete({
              id: 'post',
              card,
              title: '窗边的年笺|By the window',
              detail: '年笺挂在手账的海风窗边了。|Your postcard now hangs in the journal window.',
            })
          }
        >
          <Send size={18} />
          {tr('盖印挂窗边|Stamp & hang')}
        </button>
        {ready && (
          <a download="三亚-海风年笺.jpg" href={card.src}>
            <Download size={18} />
            {tr('保存|Save')}
          </a>
        )}
      </div>
    </>
  );
}

function useTune(api) {
  const timers = useRef([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return (notes) => {
    stop();
    api.current.audio?.unlock();
    notes.forEach((v, i) => timers.current.push(setTimeout(() => api.current.audio?.note(v), i * 367)));
  };
}

function Chimes({ api, book, tr, complete }) {
  const [notes, set] = useState(book.tune);
  const play = useTune(api);
  return (
    <>
      <div className="sy-chimes">
        {['徵', '羽', '宫', '商', '角', '徵'].map((tone, i) => (
          <button
            key={i}
            style={{ '--i': i }}
            onClick={() => {
              api.current.audio?.note(i);
              set((a) => [...a.slice(-7), i]);
            }}
          >
            {tr(tone + '|' + 'GACDEG'[i])}
          </button>
        ))}
      </div>
      <p>
        {tr('敲四到八个音，风铃会记住最后八声。|Play four to eight notes. The last eight will be kept.')}
      </p>
      <div className="sy-melody">
        {notes.map((v, i) => (
          <span key={i} style={{ bottom: v * 4 }}>
            {v + 1}
          </span>
        ))}
      </div>
      <div className="sy-actions">
        <button onClick={() => set([])}>
          <RotateCcw size={16} />
          {tr('清空|Clear')}
        </button>
        <button disabled={!notes.length} onClick={() => play(notes)}>
          <Play size={17} />
          {tr('听一遍|Listen')}
        </button>
        <button
          disabled={notes.length < 4}
          className="sy-primary"
          onClick={() =>
            complete({
              id: 'bridge',
              tune: notes,
              title: '一串海风铃|Island melody',
              detail: '回到手账，随时可以重听。|Replay your melody in the journal.',
            })
          }
        >
          {tr('收好风铃|Keep tune')}
        </button>
      </div>
    </>
  );
}

export function PaperFlower({ cut }) {
  return (
    <svg className="sy-flower" viewBox="-80 -80 160 160" aria-label="团花">
      <g fill="#bc3622">
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={'rotate(' + i * 45 + ')'}>
            <path d="M0 0 L-26 63 Q-18 77 0 68 Q18 77 26 63Z" />
            {cut.map((v) => (
              <path
                key={v}
                fill="#fff5db"
                d="M0 -5 Q7 0 0 6 Q-7 0 0 -5"
                transform={
                  'rotate(' + ((v % 3) - 1) * 14 + ') translate(0 ' + (21 + Math.floor(v / 3) * 13) + ')'
                }
              />
            ))}
          </g>
        ))}
      </g>
      <circle r="14" fill="#ffd277" />
      <text textAnchor="middle" y="7" fill="#9e2516" fontSize="19" fontWeight="bold">
        春
      </text>
    </svg>
  );
}
function Paper({ tr, book, complete }) {
  const [cut, set] = useState(book.cut);
  return (
    <>
      <div className="sy-cut">
        <div>
          {Array.from({ length: 12 }, (_, i) => (
            <button
              key={i}
              aria-pressed={cut.includes(i)}
              aria-label={tr('剪口|Snip') + ' ' + (i + 1)}
              onClick={() => set((a) => (a.includes(i) ? a.filter((n) => n !== i) : [...a, i]))}
            >
              <i />
            </button>
          ))}
        </div>
        <PaperFlower cut={cut} />
      </div>
      <p>
        {tr(
          '左边选三个以上的剪口，右边看八折纸展开的纹样。再点一下可以补回去。|Cut three or more notches. See all eight folds open. Tap again to undo.'
        )}
      </p>
      <div className="sy-actions">
        <button onClick={() => set([])}>{tr('重剪|Reset')}</button>
        <button
          className="sy-primary"
          disabled={cut.length < 3}
          onClick={() =>
            complete({
              id: 'paper',
              title: '一朵团圆花|Reunion rosette',
              cut,
              detail: '收好啦，下次印年笺就有你的窗花。|Your next postcard will carry this pattern.',
            })
          }
        >
          <Scissors size={17} />
          {tr('留作花印|Keep design')}
        </button>
      </div>
    </>
  );
}

export function Pastime(props) {
  const { p, book, open, tr, api, complete } = props;
  if (p.id === 'paper') return <Paper {...props} />;
  if (p.id === 'bridge') return <Chimes {...props} />;
  if (p.id === 'post')
    return book.photos.length ? (
      <button className="sy-primary" onClick={() => open('card')}>
        {tr('去选照片|Pick a photo')}
        <ArrowRight />
      </button>
    ) : (
      <button
        onClick={() =>
          complete({ id: 'camera', title: '海风留影|Sanya snapshot', photo: api.current.shot() })
        }
      >
        <Camera />
        {tr('拍下此刻|Capture this view')}
      </button>
    );
  return p.id === 'supper' ? <Supper {...props} /> : <Dessert {...props} />;
}

export function Album({ book, tr, openCard, api, go }) {
  const [chosen, pick] = useState(0),
    play = useTune(api);
  const image = book.photos[chosen];
  return (
    <div className="sy-album">
      <div>
        <h3>{tr('海风窗景|My sea window')}</h3>
        {book.card ? (
          <div className="sy-window">
            <Print className="sy-card" alt={tr('我的羊纹年笺|My postcard')} src={book.card.src} />
          </div>
        ) : (
          <p>{tr('拍一张三亚，印成羊纹年笺挂在这里。|Take a photo and hang your own postcard here.')}</p>
        )}
        {image && (
          <>
            <Photographs {...{ tr, book, chosen, onPick: pick }} />
            <Print
              className="sy-photo"
              src={image.src}
              alt={tr(BY_ID[image.id]?.name || '海风留影|Sanya snapshot')}
            />
          </>
        )}
        <div className="sy-actions">
          {image ? (
            <button onClick={() => openCard(chosen)}>{tr('印年笺|Make a card')}</button>
          ) : (
            <button onClick={() => go('rock')}>{tr('去观日岩|Sunrise Rock')}</button>
          )}
          {image && (
            <a download="三亚-海风留影.jpg" href={image.src}>
              <Download size={17} />
              {tr('照片|Photo')}
            </a>
          )}
          {book.card && (
            <a href={book.card.src} download="三亚-海风年笺.jpg">
              <Download size={17} />
              {tr('年笺|Card')}
            </a>
          )}
        </div>
      </div>
      <div>
        {book.stamp ? (
          <b className="sy-mark">{tr('三亚 · 已盖章|Sanya · Stamped')}</b>
        ) : (
          <p>{tr('随心完成一项体验，就能盖下三亚章。|Enjoy any activity for a Sanya stamp.')}</p>
        )}
        <h3>
          {tr('海底图鉴|Reef album')}　{book.fish.length}/{Object.keys(fish).length}
        </h3>
        {Object.entries(fish).map(([k, [title, note]]) => (
          <div key={k} className="sy-entry">
            {book.fish.includes(k) ? (
              <>
                <b>{tr(title)}</b>
                {book.portraits[k] && (
                  <Print className="sy-photo" src={book.portraits[k]} alt={tr(title)} />
                )}
                <small>{tr(note)}</small>
              </>
            ) : (
              <button onClick={() => go(k === 'shark' ? 'shark' : 'reef')}>
                {tr(title)}
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        ))}
        <button onClick={() => go('veranda')}>
          {tr('到窗边听海|Visit my sea window')}
          <ArrowRight size={16} />
        </button>
        {book.dessert?.length === 3 && (
          <div className="sy-kept-bowl">
            <h3>{tr('我的清补凉|My coconut bowl')}</h3>
            <Sundae scoops={book.dessert} />
          </div>
        )}
        {book.tune.length > 0 && (
          <button onClick={() => play(book.tune)}>
            <Music2 size={17} />
            {tr('听我的风铃|Play my chimes')}
          </button>
        )}
        {book.cut.length > 0 && <PaperFlower cut={book.cut} />}
        <h3>{tr('海岛足迹|Your trail')}</h3>
        <div className="sy-options">
          {Object.keys(book.done).map((k) => (
            <button key={k} onClick={() => go(k)}>
              {tr(BY_ID[k].name)} · {book.done[k]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
