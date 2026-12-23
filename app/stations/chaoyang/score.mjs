// Two independent parts. 1 = drum, 2 = step, 3 = both.
// These are original game phrases, not a transcription or a lesson in Yingge.
export const DRUM = 1, STEP = 2;
export const PHRASES = [
  { title: "春雷|Spring thunder", notes: [1, 2, 1, 3, 1, 2, 2, 3] },
  { title: "花开|In bloom", notes: [2, 1, 2, 3, 1, 1, 2, 3] },
  { title: "团圆|Reunion", notes: [3, 2, 1, 2, 3, 1, 2, 3] },
];
export const CUES = ["休|Rest", "鼓|Drum", "步|Step", "合|Both"];
export const WISHES = ["岁岁平安|Peace through the years", "阖家团圆|Together at home", "万事胜意|May joy find you"];
export const PATTERNS = ["连环鼓纹|Drum rings", "双槌报春|Twin staves", "羊角迎福|Ram’s horns"];
export const YEAR = "2027";
export const yearLabel = "丁未新春|Year of the Goat";

export function timing(index) {
  // Four count-in beats, one bar at 80 BPM and one at 100 BPM.
  return Math.min(index, 4) * 750 + Math.max(index - 4, 0) * 600;
}

export function createTake(phrase, part, timed) {
  const notes = PHRASES[phrase].notes;
  return { phrase, part, timed, notes, index: 0, hits: Array(notes.length).fill(0),
    offsets: Array.from(notes, () => [null, null]), missed: [], finished: false };
}

export function humanCount(take) {
  return take.hits.reduce((n, mask) => n + Number(Boolean(mask & take.part)), 0);
}

export function strike(take, key, at) {
  if (take.finished || !(take.part & key)) return "skip";
  const i = take.index;
  const delta = at - timing(i);
  if (take.timed && Math.abs(delta) > 263) return delta < 0 ? "early" : "late";
  if (!(take.notes[i] & key)) return "other";
  if (take.hits[i] & key) return "again";
  take.hits[i] |= key;
  take.offsets[i][key === DRUM ? 0 : 1] = take.timed ? Math.round(delta) : 0;
  return "hit";
}

export function nextBeat(take) {
  if (take.finished) return;
  const i = take.index;
  take.hits[i] |= take.notes[i] & ~take.part;
  if (take.hits[i] !== take.notes[i]) take.missed.push(i);
  if (++take.index === take.notes.length) take.finished = true;
}

export function recording(take) {
  return {
    kind: "drum", phrase: take.phrase,
    beats: take.hits.slice(), offsets: take.offsets.map(pair => pair.slice()),
  };
}

export function printTune(pattern, wish) {
  const beats = PHRASES[pattern].notes.slice();
  // Each wish changes the cadence on the last four notes.
  if (wish === 1) beats.splice(4, 4, 2, 3, 2, 3);
  if (wish === 2) beats.splice(4, 4, 1, 3, 1, 3);
  return { kind: "card", pattern, wish, phrase: pattern, beats };
}

export function validRecording(value) {
  return Boolean(value) && ["card", "drum"].includes(value.kind)
    && Number.isInteger(value.phrase) && Boolean(PHRASES[value.phrase])
    && Array.isArray(value.beats) && value.beats.length === 8
    && value.beats.every(b => Number.isInteger(b) && b >= 0 && b <= 3)
    && (!value.offsets || (Array.isArray(value.offsets) && value.offsets.length === 8
        && value.offsets.every(pair => Array.isArray(pair) && pair.length === 2
          && pair.every(d => d === null || (Number.isFinite(d) && Math.abs(d) <= 263)))))
    && (value.kind !== "card" || (Number.isInteger(value.wish) && WISHES[value.wish] &&
      Number.isInteger(value.pattern) && Boolean(PATTERNS[value.pattern])));
}
