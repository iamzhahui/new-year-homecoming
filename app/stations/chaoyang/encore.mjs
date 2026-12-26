// Screen-relative stage directions for the game, not traditional step names.
// Each set of four tells the left and right files to change their spacing.
export const moves = ["向左接|Left", "双槌合|Cross", "向右接|Right"];
export const sets = ["双列起步|Two lines","开扇迎春|Open fan","合阵拜年|Together"];
export const count = sets.length*4;
const phrases = [
  [0,2,1,0], [2,0,2,1], [0,1,2,0], [1,2,0,1], [2,1,0,2], [1,0,2,1],
];
export function newShow(seed, timed) {
  const sequence = sets.flatMap((_,i)=>phrases[(seed+i*2)%phrases.length]);
  return { timed, sequence, index:0, hits:0, chain:0, best:0, feedback:"", result:[] };
}
export const interval = game => [1600,1270,1020][Math.floor(game.index/4)];
export const qualified = game => game.index===count && game.hits>=9;
export const hasRibbons = award => !!award?.learned || award?.timed>=9;

// Timed turns consume one cue on a miss. The deliberately untimed mode
// stays on the same figure until both files have the right instruction.
export function answer(game, move) {
  if (!game || game.index>=count || ![-1,0,1,2].includes(move)) return game;
  const hit = move===game.sequence[game.index];
  if (!hit && !game.timed) return { ...game,feedback:"again",chain:0 };
  const chain = hit ? game.chain+1 : 0;
  return {...game,index:game.index+1,hits:game.hits+Number(hit),chain,best:Math.max(chain,game.best),
    feedback:hit ? "hit" : move<0 ? "late" : "miss", result:[...game.result,hit] };
}

export function restoreAward(value) {
  if (!value || !Number.isInteger(value.timed) || value.timed<0 || value.timed>count ||
      typeof value.learned!=="boolean") return null;
  return { learned:value.learned, timed:value.timed };
}
export function award(previous, game) {
  if (game?.index!==count) return previous;
  return { learned:!!previous?.learned || !game.timed, timed:Math.max(previous?.timed || 0, game.timed ? game.hits : 0) };
}

// The stage is continuous. In the middle the wings fan out, then the back
// rows meet in a shallow arc. Interpolate the offsets between these poses.
export function spacing(row, formation) {
  const fan = Math.min(formation,2-formation);
  const arc = Math.max(0, formation-1);
  const line=1-fan-arc;
  return [
    1.34*line + (1.44+row*1.24)*fan + (3.82-row*1.26)*arc,
    (1+row*1.67)*line+(1.1+row*1.32)*fan+(1.35+row*1.32)*arc,
  ];
}
