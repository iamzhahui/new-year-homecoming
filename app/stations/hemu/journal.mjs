import { byId } from "./valley.mjs";
import { courses } from "./course.mjs";

export const journalKey = "nian:hemu:dingwei:v1";
export const emptyBook = () => ({
  done: [],
  dogs: [],
  lambs: [],
  stamps: [],
  parcels: [],
  snowman: null,
  gift: null,
  tea: false,
  dry: false,
  bread: null,
  best: {},
  snowHits: 0,
  photo: null,
  horse: null,
  prints: [],
  leaf: null,
});

const slot = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
const validRecord = (value, course) => {
  if (
    !value ||
    !slot(value.points, course.targets.length + 1) ||
    !slot(value.combo, value.points + 1) ||
    !Number.isFinite(value.time) ||
    value.time <= 0 ||
    !Array.isArray(value.trace) ||
    value.trace.length < 2 ||
    value.trace.length > course.length + 2
  )
    return false;
  return value.trace.every(
    (p, i) =>
      Array.isArray(p) &&
      p.length === 2 &&
      p.every(Number.isFinite) &&
      Math.abs(p[1]) <= 11 &&
      p[0] >= 0 &&
      p[0] <= course.length &&
      (!i || p[0] >= value.trace[i - 1][0]),
  );
};

export function readBook(storage) {
  const book = emptyBook();
  try {
    const raw = JSON.parse(storage.getItem(journalKey));
    if (!raw || typeof raw !== "object") return book;
    const subset = (list, options) => options.filter((id) => Array.isArray(list) && list.includes(id));
    book.done = subset(raw.done, Object.keys(byId));
    book.parcels = subset(raw.parcels, ["hut", "inn", "oven"]);
    book.stamps = subset(raw.stamps, ["valley", "ski"]);
    book.dogs = subset(raw.dogs, [0, 1, 2]);
    book.lambs = subset(raw.lambs, [0, 1, 2]);
    book.prints = subset(raw.prints, [0, 1, 2]);
    if (slot(raw.leaf, 3)) book.leaf = raw.leaf;
    const { horse, gift, snowman, bread, photo } = raw;
    if (slot(horse?.index, 3) && slot(horse.blanket, 4))
      book.horse = { index: horse.index, blanket: horse.blanket };
    if (slot(gift?.colour, 4) && slot(gift.motif, 3)) book.gift = { colour: gift.colour, motif: gift.motif };
    if (slot(snowman?.colour, 4) && slot(snowman.hat, 2))
      book.snowman = { colour: snowman.colour, hat: snowman.hat };
    if (slot(bread?.shape, 3)) book.bread = { shape: bread.shape, shared: bread.shared === true };
    if (
      typeof photo?.url === "string" &&
      photo.url.startsWith("data:image/jpeg;base64,") &&
      photo.url.length < 3500000 &&
      typeof photo.time === "string" &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(photo.time)
    )
      book.photo = photo;
    for (const [id, course] of Object.entries(courses)) {
      const entry = raw.best?.[id];
      if (validRecord(entry, course)) book.best[id] = entry;
    }
    for (const k of ["tea", "dry"]) book[k] = raw[k] === true;
    if (Number.isSafeInteger(raw.snowHits) && raw.snowHits > 0) book.snowHits = raw.snowHits;
    return book;
  } catch {
    return emptyBook();
  }
}

export function updateBook(book, place, changes = {}, stamp) {
  return {
    ...book,
    ...changes,
    done: place && byId[place] ? [...new Set([...book.done, place])] : book.done,
    stamps: stamp ? [...new Set([...book.stamps, stamp])] : book.stamps,
  };
}
