import { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { paintRibbon } from "./ribbon.mjs";
import { teaTable } from "./table.mjs";
import { warmRack, loom } from "./craft.mjs";
import Hands from "./Hands.jsx";

export function Ribbon({ gift, tr, download = false }) {
  const ref = useRef(null);
  useEffect(() => {
    paintRibbon(ref.current.getContext("2d"), gift);
  }, [gift]);
  function saveImage() {
    const a = document.createElement("a");
    a.download = "禾木-羊纹缎带.png";
    a.href = ref.current.toDataURL("image/png");
    a.click();
  }
  return (
    <>
      <canvas className="hem-ribbon" aria-label={tr("羊纹缎带|Ram ribbon")} ref={ref} width="864" height="252" />
      {download && (
        <button className="hem-link" onClick={saveImage}>
          <Download />
          {tr("保存缎带图案|Save ribbon")}
        </button>
      )}
    </>
  );
}
function playInn(context) {
  const { hearth, audio, deck, book, save, say } = context;
  const s = hearth.session;
  s.gift = book.gift;
  s.greet = 1.68;
  let view = "entry",
    reply = "",
    duration = 0;
  const won = { tea: book.tea, mittens: book.dry, loom: !!book.gift };
  function speak(text) {
    reply = text;
    duration = 3.4;
  }
  function finish(patch) {
    won[view] = true;
    if (patch.gift) s.gift = patch.gift;
    audio.cue(patch.gift ? "win" : "bell");
    save("inn", patch);
    speak(
      patch.gift
        ? "娜姐把缎带挂在窗前了|Your ribbon hangs in the window"
        : patch.dry
          ? "带上暖手套，雪再大也不怕|Your mittens are warm"
          : "两位客人喝上了热奶茶|Two warm bowls served",
    );
    s.greet = 1.17;
    view = s.view = "entry";
  }
  const games = {
    tea: teaTable(context, finish),
    mittens: warmRack(context, finish),
    loom: loom(context, finish),
  };
  function visit(name) {
    view = s.view = name;
    s.drink = [0, 0];
    s.greet = 0;
    s.notice = 0;
    games[name]?.reset();
    audio.cue("weave");
  }
  return {
    indoors: true,
    frame(dt, t) {
      duration -= dt;
      for (const [id, g] of Object.entries(games)) g.frame(dt, t, view === id);
      if (view !== "entry") return;
      const mobile = deck.width < deck.height;
      const mark = (id, at, label, oy = 0, mesh) =>
        deck.mark(id, at, label, {
          oy,
          mesh,
          radius: mobile ? 42 : 65,
          edge: true,
          style: won[id] ? "done" : "tag",
        });
      mark("mittens", [-2.58, 1.11, -1.23], mobile ? "‹ 烘手套|‹ Mittens" : "烘手套|Mittens", mobile ? 67 : 0);
      mark("tea", games.tea.pot, "倒奶茶|Milk tea", 31, games.tea.pot);
      mark("loom", [2.68, 1.351, -1.943], mobile ? "织缎带 ›|Weave ›" : "织缎带|Weave", mobile ? 97 : 0);
      for (let i = 0; i < 2; i++)
        deck.mark("visitor" + i, [i ? 0.663 : -0.663, 1.417, -1.536], i ? "小禾|Xiaohe" : "林叔|Lin", {
          style: "clear",
          radius: 45,
        });
      deck.mark("owner", [1.62, 1.53, -1.3], "娜姐|Na", { style: "clear", radius: 39 });
      say({
        title: "暖炉客栈|Hearth inn",
        back: "出门|Outside",
        hint:
          duration > 0
            ? reply
            : mobile
              ? "左右滑看屋里，点茶壶或客人打招呼|Pan to explore. Tap the pot or a guest"
              : "娜姐　快进来暖暖手，茶桌边给你留了位子。|Na   Come warm your hands. There's a seat for you.",
      });
    },
    touch(e) {
      if (view !== "entry") return games[view].touch(e);
      if (e.type === "move" && deck.width < deck.height) {
        s.pan = Math.max(-2.7, Math.min(2.7, (s.pan || 0) - (e.dx * 3.5) / e.width));
        return;
      }
      if (e.type !== "end" || !e.tap) return;
      if (games[e.name]) visit(e.name);
      else if (e.name === "owner") {
        s.greet = 1.7;
        speak("娜姐　喜欢什么颜色？窗边的毛线随你挑。|Na   Pick any colour of yarn by the window.");
      } else if (e.name?.startsWith("visitor")) {
        s.friend = +e.name[7];
        s.notice = 1.5;
        speak(
          s.friend
            ? "小禾　刚滑完雪，想来一碗热奶茶！|Xiaohe   I'd love hot tea after skiing!"
            : "林叔　天黑了，从哈登望下去能看到烟花呢。|Lin   Look out for fireworks at Haden tonight.",
        );
      }
    },
    command(id) {
      if (id === "back" && view !== "entry") {
        games[view].reset();
        visit("entry");
        return true;
      }
      return games[view]?.command?.(id);
    },
  };
}
export default function Inn(props) {
  return <Hands {...props} game={playInn} />;
}
