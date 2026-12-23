// Optional day trips. The next stop is always a choice, never a gate.
export const JOURNEYS = {
  dawn: {
    name: '把日出寄回家|Send the sunrise home',
    line: '观日岩 · 珊瑚花园 · 海风邮局|Sunrise · Reef dive · Postcard',
    stops: ['rock', 'reef', 'post'],
  },
  splash: {
    name: '跟浪花赛一程|Race the waves',
    line: '摩托艇 · 写福 · 动力冲浪|Sea mail · Flyboard · Surf',
    stops: ['jet', 'fly', 'surf'],
  },
  aquarium: {
    name: '从鲨鱼身边漂过|Drift past sharks',
    line: '玻璃隧道 · 漂流河 · 彩虹水幕|Tunnel · Rapids · Rainbow',
    stops: ['shark', 'river', 'splash'],
  },
  west: {
    name: '去西边过个年|New Year in the west',
    line: '天涯石 · 崖州剪纸 · 团圆甜品|Cape · Paper craft · Dessert',
    stops: ['horizon', 'paper', 'supper'],
  },
  quiet: {
    name: '椰林慢悠悠|A day under the palms',
    line: '清补凉 · 情人桥风铃 · 听海|Coconut bowl · Chimes · Sea',
    stops: ['cooler', 'bridge', 'veranda'],
  },
};

export function advance(trip, result) {
  if (!trip || result.earned === false) return trip;
  const stops = JOURNEYS[trip.key].stops;
  if (result.id !== stops[trip.index]) return trip;
  return { ...trip, index: trip.index + 1 };
}

export function destination(trip) {
  if (!trip) return null;
  return JOURNEYS[trip.key].stops[trip.index] || null;
}
