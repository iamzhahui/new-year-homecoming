import { useEffect, useState } from "react";
import { Check, ChevronLeft, Flame, Flower2, Moon, MountainSnow, Snowflake, Star, Sun } from "lucide-react";
import { byId } from "./valley.mjs";
import { Panel } from "./Controls.jsx";

function newChoice(last) {
  const n = Math.floor(Math.random() * 3);
  return n === last ? (n + 1) % 3 : n;
}

export function Observe({ id, tr, api, save, close, book }) {
  const [choice, draw] = useState(newChoice);
  const [reply, respond] = useState("");
  const [again, replay] = useState(0);
  const [watching, wait] = useState(true);
  const bridge = id === "bridge";
  useEffect(() => {
    const game = api.current;
    game.observe({ id, choice });
    const timer = setTimeout(() => wait(false), bridge ? 3150 : 250);
    return () => {
      game.observe(null);
      clearTimeout(timer);
    };
  }, [api, id, choice, bridge, again]);
  const options = bridge ? ["左孔|Left", "中孔|Middle", "右孔|Right"] : ["马蹄|Horse", "雪靴|Boot", "兔子|Hare"];
  const hints = bridge
    ? ["看红叶离哪一侧的桥栏最近。|Watch which rail the leaf is closest to."]
    : [
        "一圈弯弯的蹄铁印，像半个月亮。|A horseshoe leaves a partial ring.",
        "前掌和后跟分开，是鞋底的模样。|Notice a heel behind each sole.",
        "两枚长印并着走，后面还跟着两枚小印。|Two long prints together with two little prints behind.",
      ];
  function choose(i) {
    if (i !== choice) {
      respond("wrong");
      return;
    }
    save(id, bridge ? { leaf: choice } : { prints: [...new Set([...book.prints, choice])] });
    if (bridge) api.current.observe({ id, choice, solved: true });
    api.current.cue("win");
    respond("right");
  }
  function next() {
    const missing = !bridge && [0, 1, 2].find((i) => i !== choice && !book.prints.includes(i));
    wait(true);
    respond("");
    draw(typeof missing === "number" ? missing : newChoice(choice));
    replay(again + 1);
  }
  return (
    <div className="hem-immersive">
      <div className="hem-scene-top">
        <button onClick={close}>
          <ChevronLeft />
          {tr("回去|Back")}
        </button>
        <b>
          {tr(byId[id].name)}
          {!bridge && " · " + book.prints.length + "/3"}
        </b>
      </div>
      <div className="hem-dock hem-paper">
        <h3>
          {tr(
            reply === "right"
              ? "看准了！|Good eye!"
              : bridge
                ? "红叶将穿过哪一孔？|Which opening?"
                : "谁经过了这片桦林？|Whose tracks?",
          )}
        </h3>
        <p>
          {tr(
            reply === "right"
              ? bridge
                ? "红叶顺流穿过桥下，已记入手账。|A leaf passes beneath the bridge. Saved."
                : hints[choice]
              : reply === "wrong"
                ? hints[bridge ? 0 : choice]
                : byId[id].hint,
          )}
        </p>
        {reply === "right" ? (
          <div className="hem-row">
            <button className="hem-plain" onClick={next}>
              {tr("再看一次|Again")}
            </button>
            <button className="hem-red" onClick={close}>
              {tr("继续逛|Walk on")}
            </button>
          </div>
        ) : (
          <div className="hem-options">
            {options.map((s, i) => (
              <button key={s} disabled={watching} onClick={() => choose(i)}>
                {tr(s)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
const lanterns = [
  ["雪花|Snow", Snowflake],
  ["日头|Sun", Sun],
  ["月亮|Moon", Moon],
  ["星星|Star", Star],
];
function shuffled() {
  const values = [0, 1, 2, 3];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  if (values.every((v, i) => i === v)) values.reverse();
  return values;
}
export function MatchLights({ tr, api, save, close }) {
  const [order] = useState(shuffled);
  const [first, pick] = useState(null);
  const [done, mark] = useState([]);
  const [miss, wrong] = useState(false);
  useEffect(() => {
    const game = api.current;
    game.observe({ id: "east", lights: 0 });
    return () => game.observe(null);
  }, [api]);
  function pair(side, id) {
    wrong(false);
    if (!first || first.side === side) {
      pick({ side, id });
      return;
    }
    if (first.id !== id) {
      wrong(true);
      return;
    }
    pick(null);
    const next = [...done, id];
    mark(next);
    api.current.observe({ id: "east", lights: next.length });
    api.current.cue(next.length === 4 ? "win" : "bell");
    if (next.length === 4) save("east");
  }
  return (
    <div className="hem-immersive">
      <div className="hem-scene-top">
        <button onClick={close}>
          <ChevronLeft />
          {tr("返回|Back")}
        </button>
        <b>{tr("回村木桥|Lantern bridge")}</b>
      </div>
      <div className="hem-dock hem-paper">
        <h3>
          {tr(done.length === 4 ? "两岸灯火都亮啦|All lanterns lit" : "隔岸对灯|Across the river")}　{done.length}
          /4
        </h3>
        <p>
          {tr(
            done.length === 4
              ? "回家的路亮了。|The way home is bright."
              : miss
                ? "纹样不同，换一盏试试。|Different patterns. Try another."
                : "从两岸各挑一盏同样纹样的灯。|Pick matching lanterns from opposite banks.",
          )}
        </p>
        {done.length === 4 ? (
          <button className="hem-red" onClick={close}>
            {tr("沿灯回村|Walk home")}
          </button>
        ) : (
          [[0, 1, 2, 3], order].map((list, side) => (
            <div key={side} className="hem-lamps">
              <small>{tr(side ? "南岸|South" : "北岸|North")}</small>
              {list.map((id) => {
                const [label, Icon] = lanterns[id],
                  active = done.includes(id);
                return (
                  <button
                    key={id}
                    aria-label={tr(side ? "南岸|South " : "北岸|North ") + tr(label)}
                    className={"hem-lit-" + id}
                    aria-pressed={first?.side === side && first.id === id}
                    disabled={active}
                    onClick={() => pair(side, id)}
                  >
                    {active ? <Check /> : <Icon />}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
export function Bake({ tr, api, save, close }) {
  const [shape, pick] = useState(0);
  const [bake, state] = useState("shape"),
    [heat, set] = useState(0);
  useEffect(() => {
    if (bake !== "fire") return;
    const id = setInterval(() => set((v) => Math.min(100, v + 1)), 68);
    return () => clearInterval(id);
  }, [bake]);
  const patterns = [
    [MountainSnow, "峰峦|Mountain"],
    [Flower2, "花瓣|Flower"],
    [Sun, "朝阳|Sunrise"],
  ];
  const Icon = patterns[shape][0];
  function pull() {
    if (heat < 52 || heat > 87) {
      state("retry");
      return;
    }
    api.current.cue("win");
    save("oven", { bread: { shape, shared: false } });
    state("ready");
  }
  const note =
    bake === "ready"
      ? "热面包装进篮子了。去哈登观景台，和阿晴分着吃。|Take the basket up to Haden to share with Qing."
      : bake === "shape"
        ? "选一个面戳压进面团。烤到指针在金色区间内，就可以取出了。|Pick a stamp and take the bread out when the pointer reaches gold."
        : bake === "retry"
          ? heat < 52
            ? "还没上色，再烤一会儿。|Still pale. Try again."
            : "火有点大，再来一个。|A little too dark. Try again."
          : "看着面包变色，金黄时就出炉。|Look for a golden crust.";
  return (
    <Panel title={tr("压花面包|Stamped bread")} tag={tr(byId.oven.host)} tr={tr} close={close}>
      <div
        className="hem-bread"
        style={{ "--bread": "hsl(" + (42 - heat * 0.24) + " 76% " + (86 - heat * 0.56) + "%)" }}
      >
        <Icon />
      </div>
      <p>{tr(note)}</p>
      {bake === "shape" && (
        <div className="hem-options">
          {patterns.map(([Mark, label], i) => (
            <button key={i} aria-pressed={i === shape} onClick={() => pick(i)}>
              <Mark />
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {bake === "fire" && (
        <div className="hem-gauge">
          <i style={{ left: heat + "%" }} />
        </div>
      )}
      <button
        className="hem-red"
        onClick={
          bake === "ready"
            ? close
            : bake === "fire"
              ? pull
              : () => {
                  set(0);
                  state("fire");
                }
        }
      >
        <Flame />
        {tr(
          bake === "ready" ? "带上面包|Take it" : bake === "fire" ? "取出面包|Take out" : "压花入炉|Stamp & bake",
        )}
      </button>
    </Panel>
  );
}
const items = [
  ["热奶茶|Milk tea", 2],
  ["手套|Mittens", 1],
  ["烤面包|Bread", 2],
  ["果酱|Jam", 1],
];
const orders = [
  [
    "马倌阿山赶早班，手指冻得发红，想喝碗热的。|Ashan is starting early, with cold hands and a thirst for a hot drink.",
    [0, 1],
  ],
  ["阿晴守在山顶拍晨光，想吃点能抹果酱的。|Qing wants breakfast with jam while waiting for sunrise.", [2, 3]],
  ["司机老于带了水壶，午饭没吃，手套落在车站了。|Yu has water, but missed lunch and forgot his mittens.", [2, 1]],
];
export function Pack({ tr, save, api, close }) {
  const [n, next] = useState(0),
    [basket, pack] = useState([]),
    [hint, explain] = useState("");
  const weight = basket.reduce((sum, i) => sum + items[i][1], 0);
  function add(i) {
    explain("");
    if (basket.includes(i)) pack(basket.filter((v) => v !== i));
    else if (weight + items[i][1] > 3)
      explain("篮子装不下了，取出一样再换。|Too heavy. Take something out first.");
    else pack([...basket, i]);
  }
  function give() {
    if (!orders[n][1].every((i) => basket.includes(i))) {
      explain("想想他还缺什么。|Check the request again.");
      return;
    }
    if (n === 2) save("hut");
    api.current.cue(n === 2 ? "win" : "bell");
    next(n + 1);
    pack([]);
    explain("");
  }
  return (
    <Panel title={tr("林边暖食篮|Trail baskets")} tag={tr(byId.hut.host)} tr={tr} close={close}>
      {n === 3 ? (
        <>
          <p>{tr("三只篮子都送出去了。谢谢你！|All three baskets delivered. Thank you!")}</p>
          <button className="hem-red" onClick={close}>
            {tr("继续逛|Walk on")}
          </button>
        </>
      ) : (
        <>
          <p>
            {n + 1} / 3　{tr(orders[n][0])}
          </p>
          <div className="hem-options">
            {items.map(([s, w], i) => (
              <button key={i} aria-pressed={basket.includes(i)} onClick={() => add(i)}>
                {basket.includes(i) && <Check />}
                {tr(s)} · {w}
              </button>
            ))}
          </div>
          <span>
            {tr("篮子容量|Basket")}　{weight}/3
          </span>
          {hint && <p>{tr(hint)}</p>}
          <button className="hem-red" onClick={give}>
            {tr("送出这一篮|Send basket")}
          </button>
        </>
      )}
    </Panel>
  );
}
