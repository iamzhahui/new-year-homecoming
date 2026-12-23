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
