import { useCallback, useEffect, useRef, useState } from "react";
import { PHRASES } from "./score.mjs";

const endpoint = "/stations/chaoyang/duet";
const prefix = "nian.chaoyang.seat.";
const blank = { invitation: null, busy: false, link: "", snapshot: null, problem: "" };
const newId = () => crypto.randomUUID().replaceAll("-", "");
const local = () => ["127.0.0.1", "localhost"].includes(location.hostname);
function idFor(code) {
  try {
    const id = sessionStorage.getItem(prefix + code);
    if (/^[a-f0-9]{32}$/.test(id)) return id;
    const player = newId();
    sessionStorage.setItem(prefix + code, player);
    return player;
  } catch { return newId(); }
}

function inviteUrl(code) {
  const url = new URL("/stations/chaoyang", window.location.href);
  url.hash = "cy-duet=" + code;
  return url.href;
}

export default function useDuet(engine, earn, sound, visible, openInvitation, enabled = true) {
  const [state, set] = useState(blank);
  const seat = useRef(null);
  const onBeat = useRef(false);

  useEffect(() => { onBeat.current = visible; }, [visible]);
  useEffect(() => {
    if (!enabled || !engine) return;
    function readLink() {
      if (seat.current) return;
      const code = /^#cy-duet=([a-f0-9]{32})$/.exec(location.hash)?.[1];
      if (code) {
        set({ ...blank, invitation: code, local: local() });
        openInvitation();
      }
    }
    const delay = setTimeout(readLink, 0);
    window.addEventListener("hashchange", readLink);
    return () => {
      clearTimeout(delay);
      window.removeEventListener("hashchange", readLink);
      seat.current?.request?.abort();
      seat.current = null;
    };
  }, [engine, openInvitation, enabled]);

  const send = useCallback(async function transmit(person, action, extra) {
    if (seat.current !== person || person.request) return;
    const previous = person.snapshot;
    const body = { ...extra, action, room: person.code, player: person.id, phrase: person.phrase, position: engine.position(),
      index: previous?.index, round: previous?.round, role: previous?.role };
    const controller = new AbortController();
    person.lastSent = Date.now();
    person.request = controller;
    if (action !== "sync") set(s => ({ ...s, busy: true, problem: "" }));
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const start = Date.now();
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: controller.signal });
      const data = await response.json();
      if (seat.current !== person) return;
      if (!response.ok) {
        if (["expired","seat","full"].includes(data.problem) || !previous) {
          seat.current = null;
          engine.guest(null);
          set({ ...blank, invitation: action === "join" ? person.code : null,
            problem: data.problem, local: local() });
        } else set(s => ({ ...s, busy: false, problem: data.problem }));
        return;
      }
      if (!previous) {
        history.replaceState(history.state, "", "#cy-duet=" + person.code);
        person.link = inviteUrl(person.code);
      }
      const offset = data.now - (start + Date.now()) / 2;
      engine.guest(data.partner, offset);
      if (data.receipt && data.receipt.round !== person.received) {
        const { round, phrase } = data.receipt;
        person.received = round;
        const key = prefix + person.code + ".take";
        let heard = false;
        try {
          heard = sessionStorage.getItem(key) === String(round);
          sessionStorage.setItem(key, String(round));
        } catch { /* The current page still tracks the receipt. */ }
        if (!heard) earn("drum", { gift: { kind: "drum", phrase, beats: PHRASES[phrase].notes } });
      }
      if (onBeat.current && previous?.round === data.round && previous.index < 8) {
        const added = data.hits[previous.index] & ~previous.hits[previous.index];
        if (added) sound.beat(added);
      }
      person.snapshot = data;
      set({ ...blank, snapshot: data, link: person.link, local: local() });
    } catch {
      if (seat.current !== person) return;
      if (previous) {
        engine.guest(null);
        set(s => ({ ...s, busy: false, problem: "network" }));
      } else {
        seat.current = null;
        set(s => ({ ...s, busy: false, problem: "offline" }));
      }
    } finally {
      clearTimeout(timeout);
      person.request = null;
      const queued = person.queued;
      if (queued && seat.current === person) {
        person.queued = null;
        if (queued.round === person.snapshot?.round && (queued.action === "share" ||
            (queued.index === person.snapshot?.index && queued.role === person.snapshot?.role)))
          void transmit(person, queued.action, queued.extra);
      }
    }
  }, [engine, earn, sound]);

  const joined = Boolean(state.snapshot);
  useEffect(() => {
    if (!engine || !joined) return;
    let timer;
    function poll() {
      clearTimeout(timer);
      const person = seat.current;
      if (person?.snapshot && !person.request && (!document.hidden || Date.now() - person.lastSent > 9000)) void send(person, "sync");
      timer = setTimeout(poll, document.hidden ? 10000 : visible ? 760 : 1170);
    }
    document.addEventListener("visibilitychange", poll);
    timer = setTimeout(poll, 400);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", poll); };
  }, [engine, visible, send, joined]);

  function enter(phrase) {
    if (!enabled || seat.current) return;
    const code = state.invitation || newId();
    seat.current = { code, id: idFor(code), phrase };
    void send(seat.current, state.invitation ? "join" : "create");
  }

  function act(action, extra) {
    const person = seat.current;
    if (!person?.snapshot) return;
    if (person.request) {
      const { round, index, role } = person.snapshot;
      person.queued = { round, index, role, action, extra };
    } else void send(person, action, extra);
  }

  function leave() {
    const person = seat.current;
    seat.current = null;
    person?.request?.abort();
    if (person) {
      const { code, id } = person;
      try { sessionStorage.removeItem(prefix + code); sessionStorage.removeItem(prefix + code + ".take"); } catch { /* private session */ }
      void fetch(endpoint, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: code, player: id, action: "leave", position: engine.position() }) }).catch(() => {});
    }
    if (location.hash.startsWith("#cy-duet="))
      history.replaceState(history.state, "", location.pathname + location.search);
    engine.guest(null);
    set(blank);
  }

  return { ...state, enter, act, leave };
}
