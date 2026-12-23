import { useEffect, useRef, useState } from "react";
import "./roam.css";
const games = {
  hongcun: [
    "扎骨 糊纸 上色 点灯",
    "裁纸 研墨 落笔 钤印",
    "温杯 置茶 注水 奉茶",
    "读书 描红 落款",
    "举灯 看水 定格",
    "过桥 登岸 回望",
  ],
  beijing: [
    "和面 擀皮 放馅 捏褶",
    "塑形 晾干 描金",
    "对折 描样 剪花 展开",
    "摆碗 上菜 拜年",
    "登楼 击鼓",
    "过桥 赏冰",
  ],
  chengdu: [
    "温盖碗 置茶 冲水 刮沫",
    "铺笺 书喜 盖印",
    "洗菜 切配 下锅 摆盘",
    "春 眠 不 觉 晓",
    "静候 观察 记录",
    "鼓 亮相 拂袖 变脸 谢幕",
  ],
  chaoyang: [
    "咚 咚 锵 咚 锵",
    "展笺 落笔 盖印",
    "温壶 投茶 注水 分茶",
    "锵 咚 锵 锵",
    "观塔 寻檐 留影",
    "左 右 合 左 合",
  ],
  hemu: [
    "拧水 晾挂 烘干",
    "煮茶 加奶 分杯",
    "选线 织纹 收边",
    "滚雪 堆身 插鼻",
    "循迹 观林",
  ],
  harbin: [
    "一 三 五 二 四 六",
    "生火 添柴 煮水",
    "冻冰 凿空 放灯",
    "左 右 转 合",
    "蓝 紫 金 蓝",
  ],
  sanya: [
    "画海 写信 贴邮票",
    "鹿角 脑纹 盘形",
    "开椰 倒汁 插管",
    "螺 贝 螺 贝",
    "听潮 等浪 拍照",
  ],
};
const flowers = [
  "选盆 添土 放桔 浇水",
  "铺纸 蘸墨 书福 钤印",
  "主花 配花 枝叶 扎束",
  "温杯 投茶 冲泡 分茶",
];
export default function Roam({ station: { id, name }, tr, close, mute }) {
  const canvas = useRef(),
    api = useRef({}),
    audio = useRef();
  const [zone, setZone] = useState(),
    [near, setNear] = useState(),
    [error, fail] = useState(),
    [game, set] = useState(),
    [step, next] = useState(0),
    [menu, show] = useState(false),
    [done, save] = useState([]),
    [miss, wrong] = useState(false);
  const key = "walk-v1-" + id;
  useEffect(() => {
    const controller = new AbortController();
    import("./walk.mjs")
      .then(({ walk }) =>
        walk(
          canvas.current,
          id,
          controller.signal,
          api.current,
          setZone,
          setNear,
        ),
      )
      .catch((e) => {
        if (!controller.signal.aborted) fail(String(e));
      });
    save(JSON.parse(localStorage.getItem(key) || "[]"));
    return () => {
      controller.abort();
      audio.current?.close();
    };
  }, [id, key]);
  function complete(p) {
    const result = [...new Set([...done, p.id])];
    save(result);
    localStorage.setItem(key, JSON.stringify(result));
  }
  function start() {
    if (near.id === "5" && ["harbin", "hemu", "sanya"].includes(id)) {
      api.current.slide();
      complete(near);
      return;
    }
    set(near);
    next(0);
    wrong(false);
  }
  const seq = game
    ? (
        games[id]?.[game.id] ||
        flowers[
          { scroll: 1, flower: 2, orchid: 2, tea: 3, print: 1, bouquet: 2 }[
            game.id
          ] || 0
        ]
      ).split(" ")
    : [];
  function choose(s) {
    if (!mute) {
      const ac = (audio.current ??= new AudioContext()),
        osc = ac.createOscillator(),
        g = ac.createGain();
      osc.frequency.value = 100 + seq.indexOf(s) * 70;
      osc.connect(g);
      g.connect(ac.destination);
      g.gain.setValueAtTime(0.15, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.25);
      osc.start();
      osc.stop(ac.currentTime + 0.27);
    }
    wrong(seq[step] !== s);
    if (seq[step] === s) {
      next(step + 1);
      if (step + 1 === seq.length) complete(game);
    } else next(0);
  }
  function shot() {
    const a = document.createElement("a");
    a.download = id + ".png";
    a.href = canvas.current.toDataURL();
    a.click();
  }
  return (
    <div className="roam">
      <canvas ref={canvas} />
      <header>
        <button onClick={close}>‹ {tr(name)}</button>
        {zone && (
          <>
            <button onClick={() => show(!menu)}>
              {tr("导览|Guide")} {done.length}/{zone.spots.length}
            </button>
            <button onClick={() => api.current.toggle()}>
              {tr("昼夜|Light")}
            </button>
            <button onClick={shot}>{tr("拍照|Photo")}</button>
          </>
        )}
      </header>
      {!zone ? (
        <article>
          {error || tr("正在飞往 |Flying to ") + tr(name) + " …"}
        </article>
      ) : (
        <>
          {menu && (
            <aside>
              {zone.spots.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    api.current.jump(p);
                    show(false);
                    set(null);
                  }}
                >
                  {done.includes(p.id) ? "✓ " : ""}
                  {tr(p.name)}
                </button>
              ))}
            </aside>
          )}
          <footer>
            {[
              ["ArrowLeft", "↶"],
              ["KeyA", "←"],
              ["KeyW", "↑"],
              ["KeyS", "↓"],
              ["KeyD", "→"],
              ["ArrowRight", "↷"],
            ].map(([k, s]) => (
              <button
                key={k}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  api.current.keys.add(k);
                }}
                onLostPointerCapture={() => api.current.keys.delete(k)}
              >
                {s}
              </button>
            ))}
          </footer>
          {!game && (
            <section>
              {near ? (
                <button onClick={start}>
                  {tr(near.name)} · {tr("体验|Play")}
                </button>
              ) : (
                tr(
                  "拖动环顾 · WASD 行走 · 导览可直达|Drag to look · WASD to move · Guide to jump",
                )
              )}
            </section>
          )}
          {game && (
            <article>
              <strong>{tr(game.name)}</strong>
              {step === seq.length ? (
                <p>✓ {tr("已收入旅行手账|Saved to journal")}</p>
              ) : (
                <>
                  <p>
                    {tr("依次完成|Repeat in order")}　
                    {seq.map((s, i) => (
                      <span key={i} style={{ opacity: i < step ? 0.4 : 1 }}>
                        {s}{" "}
                      </span>
                    ))}
                  </p>
                  {miss && (
                    <p>{tr("再试一次，从头开始|Try again from the start")}</p>
                  )}
                  {[...new Set(seq)].reverse().map((s) => (
                    <button key={s} onClick={() => choose(s)}>
                      {s}
                    </button>
                  ))}
                </>
              )}
              <button onClick={() => set(null)}>{tr("返回|Back")}</button>
            </article>
          )}
        </>
      )}
    </div>
  );
}
