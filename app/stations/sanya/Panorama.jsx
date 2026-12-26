import { ArrowRight, Navigation, Sailboat, Shell, Sun, Wind, Waves } from 'lucide-react';
import { StationMapSurface } from '../../station-ui/StationUI.jsx';
import { JOURNEYS, destination } from './journeys.mjs';
import { BY_ID, REGIONS } from './atlas.mjs';

const spots = { coast: [59, 41], island: [80, 78], park: [76, 16], cape: [34, 69], town: [16, 33] };
const icons = { dawn: Sun, splash: Sailboat, aquarium: Waves, west: Shell, quiet: Wind };

function Islets() {
  return (
    <svg aria-hidden="true" viewBox="0 0 500 406" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sy-reef" x1=".2" y1=".16" x2=".86" y2=".84">
          <stop stopColor="#97ead1" />
          <stop offset=".59" stopColor="#5cbcb2" />
          <stop offset="1" stopColor="#23859c" />
        </linearGradient>
        <pattern id="sy-wavelets" width="53" height="33" patternUnits="userSpaceOnUse">
          <path
            d="M10 18q5 4 10 0q5 4 10 0"
            stroke="#fff7c9"
            opacity=".49"
            strokeWidth="1.35"
            fill="none"
          />
        </pattern>
        <path
          id="sy-coastline"
          d="M-10 -8H510V87Q493 106 449 119Q418 131 402 161L384 157C348 80 302 159 282 192Q263 215 260 249L248 248Q243 220 216 245T192 292L176 299Q140 253 122 266Q97 276 88 249Q55 205 26 220L-10 246Z"
        />
        <path
          id="sy-key"
          d="M347 263Q385 225 419 246Q462 244 466 302Q475 335 442 344Q412 371 359 338Q318 322 347 263"
        />
        <g id="sy-palm" strokeLinecap="round">
          <path d="M0 0Q-8 -13 -5 -30" stroke="#8f492d" strokeWidth="3.7" fill="none" />
          <path
            d="M-5 -29Q-19 -45 -31 -24Q-19 -30 -6 -28Q-26 -27 -18 -14Q-16 -23 -5 -28Q-6 -22 6 -15Q5 -26 -4 -29Q6 -32 18 -26Q12 -43 -3 -31Q0 -40 -11 -43Q-13 -35 -5 -29Z"
            fill="#176354"
          />
          <path d="M-4 -30Q5 -45 16 -36Q8 -38 -4 -30Q-18 -46 -23 -35L-5 -29" fill="#338055" />
          <circle cx="-6" cy="-27" r="3.5" fill="#e78e2b" />
          <circle cx="-1" cy="-28" r="3" fill="#ffc94c" />
        </g>
        <g id="sy-arch">
          <path fill="#af6340" d="M-36 0V-22H36V0H9C9 -22 -9 -22 -9 0Z" />
          <path d="M-24 -22V-43H24V-22" fill="#c03a1e" />
          <path fill="#68341e" d="M-33 -50Q-29 -45 -24 -46L-15 -51H15L24 -46Q32 -44 33 -50L29 -39H-29Z" />
          <path d="M-17 -39V-20M-7 -39V-20M7 -39V-20M17 -39V-20" stroke="#f9cb68" strokeWidth="3" />
          <path d="M-36 -23H36" stroke="#743d33" strokeWidth="5" />
        </g>
        <g id="sy-sail">
          <path d="M-17 0H18L11 6H-11Z" fill="#773d2c" />
          <path d="M0 -30V-3H-15Z" fill="#fff2b4" />
          <path d="M2 -24V-3H16Z" fill="#c74220" />
        </g>
      </defs>
      <path fill="url(#sy-reef)" d="M0 0H500V406H0Z" />
      <path fill="url(#sy-wavelets)" d="M0 0H500V406H0Z" />
      {['#b7f1cd', '#eaf2bb', '#fff5cf', '#f6db9c'].map((fill, i) => (
        <g
          key={fill}
          stroke={fill}
          strokeLinejoin="round"
          fill={fill}
          strokeWidth={[28, 18, 11, 1][i]}
          opacity={[0.48, 0.73, 1, 1][i]}
        >
          <use href="#sy-coastline" />
          <use href="#sy-key" />
        </g>
      ))}
      <path
        d="M-10 196Q12 167 29 182Q56 188 90 230Q141 253 210 210Q265 202 283 140Q338 63 408 126Q455 93 502 78V-5H-10Z"
        fill="#a2be72"
      />
      <path d="M-4 145Q36 63 98 90Q159 139 208 74T317 70Q347 12 477 43L518 -8H-5Z" fill="#7fa762" />
      <path d="M82 52L130 12L155 42L185 17L216 62Z" fill="#477e58" />
      <path d="M357 286Q395 243 428 268L449 299L419 323L367 315Z" fill="#8eb567" />
      <path d="M379 276L400 252L417 279L427 266L443 293H370Z" fill="#52845c" />
      <g fill="none" strokeLinecap="round">
        <path
          d="M370 48Q302 58 274 136Q257 182 197 194Q163 206 165 245Q100 226 72 146Z"
          stroke="#fbefc7"
          strokeWidth="9"
        />
        <path
          d="M370 48Q302 58 274 136Q257 182 197 194Q163 206 165 245Q100 226 72 146Z"
          stroke="#af7240"
          strokeWidth="1.9"
          strokeDasharray="5 6"
        />
        <path d="M298 182Q282 300 363 311" stroke="#fff7d8" strokeDasharray="6 7" strokeWidth="3.4" />
        <path d="M289 158L322 205" stroke="#92532c" strokeWidth="9" />
        <path d="M289 158L322 205" stroke="#f3c175" strokeWidth="6" strokeDasharray="2.7 3.4" />
      </g>
      {[
        [48, 178, 0.93],
        [119, 184, 0.74],
        [235, 136, 0.9],
        [333, 92, 0.86],
        [463, 105, 0.75],
        [147, 93, 0.76],
        [367, 291, 0.78],
        [426, 287, 0.63],
        [39, 85, 0.7],
      ].map(([x, y, s]) => (
        <use key={x} href="#sy-palm" transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'} />
      ))}
      <use href="#sy-arch" x="81" y="115" />
      <g transform="translate(414 107)">
        <path d="M-31 5V-26H-14V-17Q-7 -26 0 -17V-26H15V5H3Q-7 -31 -18 5" fill="#c76c40" />
        <path d="M-19 -18Q-73 -18 -41 4T-66 5" fill="none" stroke="#1680a4" strokeWidth="6" />
        <path d="M8 -15Q58 -16 21 12" fill="none" stroke="#ee6c34" strokeWidth="7" />
      </g>
      <g transform="translate(169 265)">
        <path d="M-33 -6L-29 -37L-13 -48L0 -35L8 0Z" fill="#a0735e" />
        <path d="M-7 0L7 -26L28 -31L39 -2Z" fill="#c48d66" />
        <path d="M-28 -37L-13 -48L0 -35L-13 -41Z" fill="#edba79" />
      </g>
      <use href="#sy-sail" x="296" y="239" />
      <use href="#sy-sail" x="224" y="354" />
      <path d="M22 383Q39 311 98 338T185 325" stroke="#bcecd3" fill="none" strokeWidth="2" />
      <path d="M26 388Q39 319 99 346T188 332" stroke="#bcecd3" fill="none" strokeWidth="1" />
      <g stroke="#134e59" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M227 303Q234 299 240 308Q242 300 251 301M262 319Q269 315 274 322Q276 316 284 315M419 204Q429 199 435 211Q441 201 450 205" />
      </g>
    </svg>
  );
}

export default function Panorama({ state, tr, select, journey, chooseJourney, visit }) {
  return (
    <>
      <div className="sy-map-main sy-panorama">
        <StationMapSurface><div className="sy-chart">
          <Islets />
          <b className="sy-north">
            N<Navigation size={15} fill="currentColor" />
          </b>
          {Object.entries(spots).map(([key, [x, y]]) => (
            <button
              key={key}
              className="sy-islet"
              style={{ left: x + '%', top: y + '%' }}
              aria-current={state.region === key ? 'location' : undefined}
              onClick={() => select(REGIONS[key].home)}
            >
              {state.region === key && <Navigation size={13} fill="currentColor" />}
              {tr(key === 'park' ? '水世界|Aquaventure' : REGIONS[key].name)}
            </button>
          ))}
          <span className="sy-south-sea">{tr('南　海|SOUTH CHINA SEA')}</span>
        </div>
        </StationMapSurface>
        <div className="sy-itineraries">
          {Object.entries(JOURNEYS).map(([key, tour]) => {
            const Icon = icons[key];
            const active = journey?.key === key;
            return (
              <button
                key={key}
                aria-pressed={active}
                onClick={() => chooseJourney(active ? null : { key, index: 0 })}
              >
                <Icon size={20} />
                <span>
                  {tr(tour.name)}
                  <small>{tr(tour.line)}</small>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="sy-map-go">
        {journey && destination(journey) ? (
          <>
            <div>
              <b>
                {journey.index + 1} / 3　{tr(BY_ID[destination(journey)].name)}
              </b>
              <small>{tr('沿途可以自由逛，随时换路线。|Feel free to wander or switch routes.')}</small>
            </div>
            <button onClick={() => chooseJourney(null)}>{tr('取消|Cancel')}</button>
            <button className="sy-primary" onClick={() => visit(destination(journey))}>
              {tr(journey.index ? '继续|Resume' : '出发|Start')}
              <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <>
            <div>
              <b>{tr(REGIONS[state.region].name)}</b>
              <small>{tr('点地名看分区，或挑一条路线。|Choose a district or a trip.')}</small>
            </div>
            <button className="sy-primary" onClick={() => select(state.near || REGIONS[state.region].home)}>
              {tr('附近有什么|Nearby')}
              <ArrowRight size={17} />
            </button>
          </>
        )}
      </div>
      <small>
        {tr(
          '游戏示意图 · 箭头指向所在分区。海棠湾和蜈支洲岛之间可以乘船。|Game map · The arrow marks your area. Ferries connect the bay and island.'
        )}
      </small>
    </>
  );
}
