import { useId } from 'react';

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
