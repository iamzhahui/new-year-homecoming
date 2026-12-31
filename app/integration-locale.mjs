// Per-browser atlas and lake preference. No room state or participant data.
export const ATLAS_LANGUAGE_KEY = "nian.atlas.language.v1";
export function readAtlasEnglish(storage) {
  try { return (storage ?? globalThis.localStorage).getItem(ATLAS_LANGUAGE_KEY) === "en"; }
  catch { return false; }
}
export function writeAtlasEnglish(english, storage) {
  try { (storage ?? globalThis.localStorage).setItem(ATLAS_LANGUAGE_KEY, english ? "en" : "zh"); return true; }
  catch { return false; }
}

// A shared link chooses the initial language only. It never changes a visitor's saved preference.
export function landingEnglish(search, storage) {
  const lang = new URLSearchParams(search).get("lang");
  return lang === "en" || (lang !== "zh" && readAtlasEnglish(storage));
}

// Share the atlas, not the current room, card text or campaign parameters.
export function atlasLink(href, english) {
  const url = new URL("/", href);
  if (english) url.searchParams.set("lang", "en");
  return url.href;
}
