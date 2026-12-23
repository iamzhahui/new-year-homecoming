import { useRef, useState, useEffect, useEffectEvent } from "react";
import { ChevronLeft } from "lucide-react";
import "./hands.css";

// React owns navigation and the short spoken cue. The scene owns tools,
// motion, contact and release. Only changed text crosses this boundary.
export default function Hands({ api, tr, game, book, save, close, mode, action }) {
  const pad = useRef(null);
  const [cue, setCue] = useState({});
  const boot = useEffectEvent(() => ({ book, mode }));
  const commit = useEffectEvent((...args) => save?.(...args));
  const command = useEffectEvent((...args) => action?.(...args));
  useEffect(() => {
    let previous = "";
    const player = api.current;
    return player?.play(game, pad.current, {
      ...boot(),
      tr,
      save: (...args) => commit(...args),
      action: (...args) => command(...args),
      say: (info) => {
        const text = JSON.stringify(info);
        if (previous !== text) {
          previous = text;
          setCue(info);
        }
      },
    });
  }, [api, game, tr]);
  return (
    <div className="hem-immersive hem-hands">
      <div ref={pad} className="hem-surface" />
      <div className="hem-live-top">
        <div className="hem-scene-top">
          <button onClick={() => api.current?.command("back") || close()}>
            <ChevronLeft />
            {tr(cue.back || "返回|Back")}
          </button>
          {cue.title && <b>{tr(cue.title)}</b>}
        </div>
        {cue.count && <div className="hem-tally">{tr(cue.count)}</div>}
      </div>
      <div className="hem-cue">
        {cue.hint && (
          <div aria-live="polite" className="hem-line">
            {tr(cue.hint)}
          </div>
        )}
        {cue.actions?.length > 0 && (
          <div className="hem-action-row">
            {cue.actions.map(([id, name, selected, colour]) => (
              <button
                type="button"
                key={id}
                aria-label={tr(name)}
                aria-pressed={selected}
                onClick={() => (id === "close" ? close() : api.current?.command(id))}
              >
                {colour && <i style={{ backgroundColor: "#" + colour.toString(16).padStart(6, "0") }} />}
                {tr(name)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
