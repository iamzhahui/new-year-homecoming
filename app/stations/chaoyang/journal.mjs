import { restoreAward } from "./encore.mjs";
import { restoreErrand } from "./errand.mjs";
import { ORDER } from "./district.mjs";
import { YEAR, validRecording } from "./score.mjs";

export const STORE = "nian.chaoyang." + YEAR;
export const PREFS = "nian.chaoyang.prefs";
export const emptyBook = { done: [], gifts: [], photos: {}, selected: null };
export const photoIds = ["square", "turn", "finale", "terrace", "camera"];
export const defaultPrefs = { ambience: .35, sound: .78, reduced: false, silent: false };

const giftKey = gift => gift.kind === "card" ? "card-" + gift.pattern + "-" + gift.wish
  : "drum-" + gift.phrase;
export function restoreBook(store) {
  try {
    const saved = JSON.parse(store.getItem(STORE));
    const valid = Array.isArray(saved?.done) && Array.isArray(saved.gifts);
    if (!valid) return emptyBook;
    const done = [...new Set(saved.done.filter(id => ORDER.includes(id)))];
    const gifts = [];
    for (const gift of saved.gifts) {
      if (!validRecording(gift)) continue;
      const id = giftKey(gift);
      if (!gifts.some(g => g.id === id)) gifts.push({ ...gift, id });
      if (!done.includes(gift.kind)) done.push(gift.kind);
      if (gifts.length === 12) break;
    }
    const photos = {};
    for (const id of photoIds) {
      const image = saved.photos?.[id];
      if (typeof image === "string" && image.length < 990000 &&
          /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(image)) photos[id] = image;
    }
    const selected = gifts.some(g => g.id === saved.selected) ? saved.selected : gifts[0]?.id || null;
    const errand = restoreErrand(saved.errand);
    const encore = restoreAward(saved.encore);
    return { done, gifts, photos, selected, ...(errand && { errand }), ...(encore && { encore }) };
  } catch { return emptyBook; }
}

export function restorePrefs(store, muted, prefersReduced) {
  let saved;
  try { saved = JSON.parse(store.getItem(PREFS)); } catch { /* No storage in this view. */ }
  const volume = k => Number.isFinite(saved?.[k]) && saved[k] >= 0 && saved[k] <= 1 ? saved[k] : defaultPrefs[k];
  return { ambience: volume("ambience"), sound: volume("sound"),
    language: ["zh","en"].includes(saved?.language) ? saved.language : null,
    silent: Boolean(muted || saved?.silent),
    reduced: typeof saved?.reduced === "boolean" ? saved.reduced : prefersReduced };
}

export function collect(book, id, reward = {}) {
  const done = ORDER.includes(id) && !book.done.includes(id) ? [...book.done, id] : book.done;
  let { gifts, selected, photos } = book;
  if (photoIds.includes(id) && reward.photo) photos = { ...photos, [id]: reward.photo };
  if (validRecording(reward.gift) && reward.gift.kind === id) {
    const key = giftKey(reward.gift);
    selected = key;
    gifts = [{ ...reward.gift, id: key }, ...gifts.filter(g => g.id !== key)];
  }
  return { ...book, done, gifts, photos, selected };
}

export function chosenGift(book) {
  return book.gifts.find(g => g.id === book.selected) || null;
}

export function nextStop(book) {
  if (!book.done.includes("square")) return "square";
  if (!book.gifts.length) return "drum";
  return ORDER.find(id => !book.done.includes(id)) || "square";
}
