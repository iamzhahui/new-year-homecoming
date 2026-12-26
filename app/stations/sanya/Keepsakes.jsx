import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Music2, Send } from 'lucide-react';
import { BY_ID } from './atlas.mjs';
import { Sundae } from './Dessert.jsx';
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
          <p>
            {tr('去海风邮局盖个羊纹邮戳，把年笺挂在这里。|Stamp a postcard at the Sea Breeze Post Office.')}
          </p>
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
            <button onClick={() => go('post')}>{tr('去海风邮局|Post Office')}</button>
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
        <h3>{tr('珊瑚花园|Coral garden')}</h3>
        <p>
          {tr('喂鱼|Fed')} {book.reef[0]}/6　{tr('捡贝|Shells')} {book.reef[1]}/3　{tr('放生|Released')}{' '}
          {book.reef[2]}/1
        </p>
        <h3>
          {tr('海底图鉴|Reef album')}　{book.fish.length}/{Object.keys(fish).length}
        </h3>
        {Object.entries(fish).map(([k, [title, note]]) => (
          <div key={k} className="sy-entry">
            {book.fish.includes(k) ? (
              <>
                <b>{tr(title)}</b>
                {book.portraits[k] && <Print className="sy-photo" src={book.portraits[k]} alt={tr(title)} />}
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
