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
