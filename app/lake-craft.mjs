export const HANGZHOU_SOUVENIR_KEY = "west-lake-workshops-v1";
export const silks = [
  ["朱砂", "Vermilion", 0xe33e20],
  ["月白", "Moon white", 0xc7e7de],
  ["藤黄", "Gamboge", 0xffb333],
];
export const fringes = [
  ["金线", "Gold", 0xffbd45],
  ["石青", "Indigo", 0x248a89],
  ["绛红", "Crimson", 0xb01d35],
];
export const wishes = [
  ["福", "Fortune"],
  ["春", "Spring"],
  ["安", "Peace"],
  ["喜", "Joy"],
];
export const cups = [
  ["白瓷", "Porcelain"],
  ["青瓷", "Celadon"],
];
export const pastries = [
  ["桂花糕", "Osmanthus"],
  ["桃花酥", "Peach blossom"],
  ["绿豆糕", "Mung bean"],
];
export const defaultLamp = { silk: 0, fringe: 0, wish: 0 };
export const defaultTea = { cup: 1, pastry: 0 };
const index = (x, range) => Number.isInteger(x) && x >= 0 && x < range.length;
export function validLamp(lamp) {
  if (
    !lamp ||
    !index(lamp.silk, silks) ||
    !index(lamp.fringe, fringes) ||
    !index(lamp.wish, wishes)
  )
    return null;
  return { silk: lamp.silk, fringe: lamp.fringe, wish: lamp.wish };
}
export function readSouvenirs(input) {
  let data;
  try {
    data = JSON.parse(input);
  } catch {}
  const tea = data?.tea;
  return {
    lamp: validLamp(data?.lamp),
    tea:
      tea && index(tea.cup, cups) && index(tea.pastry, pastries)
        ? { cup: tea.cup, pastry: tea.pastry }
        : null,
  };
}
