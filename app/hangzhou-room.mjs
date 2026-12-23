// Only share the room code in an invite URL; the tab's separate member
// credential should live in sessionStorage and never be sent to another player.
export const HANGZHOU_ROOM_QUERY = "westLakeRoom";
export const HANGZHOU_ROOM_MESSAGES = Object.freeze({
  dragon_full: "此龙舟已坐满四位同游者。",
  dragon_arrived: "已抵达回望水域，可在本机取景。",
  missing_room: "房间不存在或已过期，请重新邀请。",
  room_full: "此观景船已有两位同游者。",
  not_joined: "请先加入房间。",
  stale_revision: "同伴操作了房间，请看最新进度再继续。",
  waiting_for_partner: "等同伴加入后再分工；也可退出后独自体验。",
  wrong_role: "这个动作由当前分工的同伴操作。",
  already_rowed: "已到观景水域，等待挂灯。",
  reach_viewing_water: "请同伴先划到观景水域。",
  already_lit: "春节灯已经挂好了。",
  awaiting_confirmation: "请求已提交，等待同伴确认。",
  unavailable: "同游服务暂不可用。可稍后重试或切回单人。",
});
const EN_ROOM_MESSAGES = Object.freeze({
  dragon_full: "This dragon boat has four players already.",
  dragon_arrived: "You have arrived. Take your own photo of the view.",
  missing_room: "This room has expired or is missing. Start a new invitation.",
  room_full: "This boat already has two players.",
  not_joined: "Join the room first.",
  stale_revision: "Your partner moved. Check the latest progress before continuing.",
  waiting_for_partner: "Wait for your partner, or leave to explore solo.",
  wrong_role: "This action belongs to your partner's role.",
  already_rowed: "You have reached the viewing water. Hang the lantern.",
  reach_viewing_water: "Your partner needs to row to the viewing water first.",
  already_lit: "The lantern is already lit.",
  awaiting_confirmation: "Request sent. Waiting for your partner to confirm.",
  unavailable: "Co-op is temporarily unavailable. Retry or explore solo.",
});
export function hangzhouRoomMessage(code, english = false) {
  const messages = english ? EN_ROOM_MESSAGES : HANGZHOU_ROOM_MESSAGES;
  return Object.hasOwn(messages, code) ? messages[code] : messages.unavailable;
}
export function createHangzhouRoomCode() {
  return globalThis.crypto.randomUUID().replaceAll("-", "");
}
export const createHangzhouMember = createHangzhouRoomCode;
export async function requestHangzhouRoom(
  { code, member, action, revision, design, signal },
  options = {},
) {
  const res = await (options.fetch ?? globalThis.fetch)(options.endpoint ?? "/api/hangzhou-room", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      member,
      action,
      revision,
      ...(action === "lamp" && design ? { design } : {}),
    }),
  });
  const data = await res.json().catch(() => null);
  if (!data || typeof data !== "object") return { snapshot: null, error: "unavailable" };
  return { snapshot: data.snapshot ?? null, error: data.error ?? (res.ok ? null : "unavailable") };
}
export function syncThreePoolsPlay(localPlay, snapshot) {
  if (localPlay?.id !== "three-pools") return localPlay;
  const strokes = snapshot?.role ? Math.max(0, Math.min(3, Number(snapshot.strokes) || 0)) : 0;
  const lamp =
    snapshot?.role && snapshot.complete === true && strokes === 3 && snapshot.lamp === true;
  return {
    ...localPlay,
    stage: lamp ? 4 : strokes,
    complete: Boolean(lamp && localPlay.complete),
    reward: lamp && localPlay.complete ? localPlay.reward : null,
    view: {
      ...localPlay.view,
      strokes,
      lamp: Boolean(lamp),
      ...(snapshot?.framed && !localPlay.view.framed ? { lens: 1 } : {}),
      framed: Boolean(snapshot?.framed),
      moored: Boolean(snapshot?.moored),
      course: snapshot?.course ?? 0,
    },
  };
}
