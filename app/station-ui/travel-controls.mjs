// Hemu is the shared free-roaming input contract. Positive forward means
// towards the camera's heading, positive right means screen-right. Engines
// keep their native coordinate systems (world Z versus map north).
export const WALK_KEYS = Object.freeze(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);
export const TRAVEL_SHORTCUTS = Object.freeze({KeyE:"interact",KeyF:"companion",KeyM:"map",KeyJ:"journal",KeyP:"photo",KeyV:"view",Escape:"back"});
export const WALK_HELP = "W / ↑ 前进，S / ↓ 后退，A / D 左右平移，← / → 转身，拖动环顾。E 互动，M 地图，J 手账，P 拍照，Esc 返回。|W / ↑ forward, S / ↓ back, A / D strafe, ← / → turn, drag to look. E interact, M map, J journal, P photo, Esc back.";
export function walkAxes(held, x=0, y=0) {
  const down=key=>Number(!!held(key));
  return {forward:Math.max(down("KeyW"),down("ArrowUp"))-Math.max(down("KeyS"),down("ArrowDown"))+y,
    right:down("KeyD")-down("KeyA")+x,turn:down("ArrowRight")-down("ArrowLeft")};
}
export function editableOrModified(e) {
  return !!(e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.keyCode === 229 ||
    e.target?.isContentEditable || e.target?.closest?.('input,textarea,select,[contenteditable],[role="textbox"]'));
}
export function travelAction(e,handlers) {
  if(e.defaultPrevented||e.repeat||editableOrModified(e)) return false;
  const action=TRAVEL_SHORTCUTS[e.code];
  if (!action || typeof handlers[action] !== "function") return false;
  const fn=handlers[action];
  e.preventDefault();fn();return true;
}

// A small dead zone at the centre prevents drift. The same radius reaches
// full speed on any display and diagonal drags stay inside the unit circle.
export function stickAxes({ left, top, width, height }, clientX, clientY) {
  const size = Math.min(width, height);
  const x = clientX - left - width / 2;
  const y = top + height / 2 - clientY;
  const length = Math.hypot(x, y);
  if (size <= 0 || length <= size * .055) return { right: 0, forward: 0, direction: "" };
  const radius = Math.max(length, size * .31);
  const directions = [];
  if (Math.abs(y) / length >= .38) directions.push(y > 0 ? "up" : "down");
  if (Math.abs(x) / length >= .38) directions.push(x > 0 ? "right" : "left");
  return { right: x / radius, forward: y / radius, direction: directions.join(" ") };
}
