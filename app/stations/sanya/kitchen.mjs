export const toppings = [
  '红豆|Red beans',
  '绿豆|Mung beans',
  '通心粉|Macaroni',
  '西瓜|Watermelon',
  '椰条|Coconut',
  '薏米|Barley',
];
const orders = [
  { likes: [0, 2], line: 58 },
  { likes: [4, 3], line: 74 },
  { likes: [5, 1], line: 47 },
  { likes: [1, 4], line: 63 },
  { likes: [3, 5], line: 54 },
  { likes: [2, 0], line: 70 },
];
export function orderFor(visits = 0) {
  return orders[visits % orders.length];
}
export function taste(order, scoops, milk) {
  if (new Set(scoops).size !== 3 || !order.likes.every((i) => scoops.includes(i))) return 'ingredients';
  if (milk < order.line - 8) return 'more';
  if (milk > order.line + 8) return 'less';
  return 'ready';
}

export function tableFor(visits = 0) {
  const party = [
    ['船长阿海|Captain Hai', [0, 2]],
    ['玉兰姨|Aunt Lan', [1, 5]],
    ['小椰|Ye', [3, 4]],
  ];
  const shift = visits % party.length;
  return party.map(([guest], i) => ({ guest, wants: party[(i + shift) % party.length][1] }));
}
export function placeBowl(assigned, guest, bowl) {
  const next = assigned.map((v) => (v === bowl ? null : v));
  next[guest] = assigned[guest] === bowl ? null : bowl;
  return next;
}
