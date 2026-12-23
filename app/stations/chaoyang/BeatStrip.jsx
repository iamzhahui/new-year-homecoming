import { DRUM, STEP, CUES } from "./score.mjs";
import { Drum, Footprints } from "lucide-react";

export function BeatStrip({ notes, t, active = -1, hits, part = 3 }) {
  return <div className="cy-strip" aria-label={t("八拍鼓谱|Eight beats")}>
    {notes.map((note,i) => <div key={i} className={i === active ? "cy-now" : ""}
      data-past={hits && active > i} aria-label={i + 1 + " · " + t(CUES[note])}>
      {[DRUM, STEP].map(track => <span key={track} data-role={note & track ? (part & track ? "me" : "other") : "none"}
        data-hit={Boolean(hits?.[i] & track)}>
        {track === DRUM ? <Drum/> : <Footprints/>}
      </span>)}
      <small>{i + 1}</small>
    </div>)}
  </div>;
}
