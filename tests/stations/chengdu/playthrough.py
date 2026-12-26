"""Optional isolated UI acceptance run. Start scripts/stations/chengdu/preview.mjs first.

Uses Python Playwright and a fresh, disposable Chromium profile. Interactions
only use the player controls. The run never writes game state or test files.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

PREVIEW = "http://127.0.0.1:5318/"
MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def arrive(page, stop):
    button = page.locator(f'[data-near="{stop}"]')
    button.wait_for(timeout=41000)
    button.click()
    page.locator(f'[data-game="{stop}"]').wait_for()


def button(page, label):
    page.get_by_role("button", name=label, exact=True).first.click()


def visit(page, stop, district=None):
    page.keyboard.press("m")
    if district:
        button(page, district)
    page.locator(f'[data-stop="{stop}"]').click()
    page.locator(".cd-map-detail .cd-transfer").click()
    arrive(page, stop)


def reward(page, label="继续逛"):
    panel = page.locator(".cd-award")
    panel.wait_for(timeout=12500)
    print("✓", " ".join(panel.inner_text().split())[:46], flush=True)
    button(page, label)


def download(page, name):
    with page.expect_download() as saved:
        button(page, name)
    path = saved.value.path()
    with path.open("rb") as stream:
        assert stream.read(8) == b"\x89PNG\r\n\x1a\n"
    assert path.stat().st_size > 12000
    saved.value.delete()


def street(page):
    press = page.keyboard.press
    visit(page, "5")
    assert "同台合影" not in page.locator("body").inner_text()
    button(page, "打板开场")
    # A late input repeats the same beat. Count confirmed cues, not keypresses.
    ready = page.locator(".cd-clap[data-ready=true]")
    finished = page.locator(".cd-award")
    for _ in range(8):
        ready.or_(finished).first.wait_for()
        if finished.is_visible():
            break
        press("f")
        ready.wait_for(state="hidden")
    reward(page, "跟师傅接招")
    button(page, "请师傅出招")
    keys = {"展扇": "1", "拂袖": "2", "亮相": "3"}
    for size in range(2, 5):
        recall = page.locator(".cd-school[data-phase=recall]")
        recall.wait_for()
        if size == 2:
            button(page, "显示顺序")
        page.locator(f".cd-steps i:nth-child({size})[data-lit=true]").wait_for()
        moves = page.locator(".cd-steps i").all_inner_texts()
        assert len(moves) == size
        for move in moves:
            recall.wait_for()
            press(keys[move])
            page.locator(".cd-school[data-phase=match]").wait_for()
    page.locator(".cd-school-win").wait_for()
    button(page, "同台合影")
    press("1")
    press("2")
    button(page, "合影")
    download(page, "保存 川剧变脸")
    press("Escape")

    visit(page, "2")
    button(page, "红油干碟")
    button(page, "开锅")
    for i in "123":
        press(i)
    for i in [3, 2, 1]:
        page.locator(f".cd-trio button:nth-child({i})[data-ready=true]").wait_for()
        press(str(i))
    reward(page)
    visit(page, "1")
    button(page, "领年笺，去找灯")
    for i in range(3):
        arrive(page, f"ink{i}")
        button(page, "拓下花印")
        button(page, "去下一盏" if i < 2 else "回写笺斋")
    arrive(page, "1")
    button(page, "挂上窗花")
    reward(page)

    visit(page, "snack")
    order = page.locator(".cd-order").inner_text().split("　")[-1]
    button(page, "记住了")
    for name in order.split(" · "):
        page.locator(".cd-buttons button").filter(has_text=name).first.click()
    reward(page)

    visit(page, "6")
    button(page, "羊咩咩")
    button(page, "舀糖开画")
    # Follow the displayed line with a real drag in CSS pixels.
    points = page.locator(".cd-syrup").evaluate("""svg=>{
      const path=svg.querySelectorAll('path')[1];
      return Array.from({length:114},(_,i)=>{
        const p=path.getPointAtLength(path.getTotalLength()*i/113).matrixTransform(svg.getScreenCTM());
        return [p.x,p.y];
      });
    }""")
    page.mouse.move(*points[0])
    page.mouse.down()
    for pt in points:
        page.mouse.move(*pt)
    page.mouse.up()
    reward(page)


def west(page):
    visit(page, "pitch")
    button(page, "同屏双人")
    for turn, index in enumerate([0, 1, 1, 2, 2, 0]):
        page.locator(f'.cd-pitch[data-phase=pick][data-turn="{turn % 2}"]').wait_for()
        button(page, ["青壶", "朱壶", "靛壶"][index])
        page.keyboard.down("f")
        page.locator(".cd-pitch button[data-ready=true]").wait_for()
        page.keyboard.up("f")
    assert "11 ∶ 11" in page.locator(".cd-award").inner_text()
    reward(page)

    visit(page, "loom")
    button(page, "锦江碧")
    button(page, "十六格")
    for _ in range(6):
        button(page, "提示")
        page.locator(".cd-fabric button[data-pick=true]").click()
    reward(page, "提灯去")
    arrive(page, "parade")
    button(page, "跑东廊")
    for i in range(8):
        page.keyboard.down("f")
        page.wait_for_function("""i=>document.querySelector('.cd-homecoming')||
            document.querySelector('.cd-run')?.dataset.collected===String(i+1)""", arg=i, timeout=18600)
        page.keyboard.up("f")
    reward(page)
    button(page, "光景")
    button(page, "春夜喜雨")
    page.locator(".cd-world[data-status=ready]").wait_for()


def garden(page):
    visit(page, "0", "望江楼")
    # Include the shared page's strong{} stamp rule in the preview, too.
    size = page.viewport_size
    for width, height in [(390, 844), (568, 320), (size["width"], size["height"])]:
        page.set_viewport_size({"width": width, "height": height})
        title = page.locator(".cd-line strong")
        box = title.bounding_box()
        text = page.locator(".cd-line p").bounding_box()
        assert title.evaluate("el=>getComputedStyle(el).transform") == "none"
        assert box["y"] + box["height"] < text["y"]
        assert text["x"] + text["width"] <= width
    button(page, "坐左边")
    for i, level in enumerate([53, 73, 62]):
        page.keyboard.down("f")
        page.wait_for_function("""([i,f])=>
          parseInt(document.querySelectorAll('.cd-fill')[i].style.width)>=f""", arg=[i, level])
        page.keyboard.up("f")
    reward(page)
    visit(page, "3")
    for _ in range(3):
        word = page.locator(".cd-line .cd-mark").inner_text()
        page.locator(".cd-verse .cd-buttons button").filter(has_text=word).first.click()
    reward(page)

    visit(page, "tiles")
    button(page, "摆牌")
    for _ in range(3):
        names = page.locator(".cd-hand>div").first.get_attribute("aria-label")
        suit = next(x for x in "万筒条" if x not in names)
        choices = page.locator(".cd-puzzle .cd-buttons button")
        choices.filter(has_text=suit).click()
        while choices.count():
            page.locator(".cd-puzzle .cd-buttons button:enabled").first.click()
        page.locator(".cd-puzzle button.cd-primary").click()
    reward(page)

    visit(page, "boat")
    button(page, "慢游")
    for i in range(10):
        mark = page.locator(".cd-waterline i").bounding_box()
        page.mouse.click(mark["x"]+mark["width"]/2, mark["y"]+mark["height"]/2)
        page.wait_for_function("""i=>document.querySelectorAll('.cd-chain [data-light=lit]').length>i""",
                               arg=i, timeout=29000)
    reward(page)

    visit(page, "egret")
    page.set_viewport_size({"width": 844, "height": 390})
    button(page, "乘风")
    for i in range(10):
        page.locator(f'.cd-flight[data-index="{i}"]').wait_for(timeout=17000)
        # Let the craft glide, then use the real on-screen hold control to
        # gain altitude when the gentle wind pauses at the next ring.
        page.wait_for_function("""i=>{
          const state=document.querySelector('.cd-flight')?.dataset;
          return state && (state.wait==='true' || Number(state.index)>i)
        }""", arg=i, timeout=18000)
        if page.locator(".cd-flight[data-wait=true]").count():
            mark = page.get_by_role("button", name="振翅", exact=True).bounding_box()
            page.mouse.move(mark["x"]+mark["width"]/2, mark["y"]+mark["height"]/2)
            page.mouse.down()
        page.locator(f'.cd-flight[data-index="{i+1}"]').wait_for()
        page.mouse.up()
    assert "穿过 10 环" in page.locator(".cd-award").inner_text()
    reward(page)


def grove(page):
    page.set_viewport_size({"width": 390, "height": 844})
    for stop in ["4", "tower", "stars"]:
        visit(page, stop, "熊猫基地" if stop == "4" else None)
        if stop == "4":
            button(page, "拍照")
            assert not page.locator(".cd-award").count()
        for _ in range(2 if stop == "tower" else 1):
            button(page, "对焦")
            page.locator(".cd-shutter[data-ready=true]").wait_for()
            button(page, "拍照")
            page.locator(".cd-shutter[data-ready=true]").wait_for(state="hidden")
        if stop == "stars":
            reward(page, "集齐十六印 · 领画册")
            page.locator(".cd-stamps").wait_for()
            assert page.locator(".cd-stamps button[data-done=true]").count() == 16
            page.keyboard.press("Escape")
        else:
            reward(page)
    for _ in range(7):
        page.keyboard.press("p")
        button(page, "拍照")
        page.locator(".cd-journal").wait_for()
        page.keyboard.press("Escape")
    page.reload(wait_until="domcontentloaded")
    page.locator(".cd-world[data-status=ready]").wait_for(timeout=26000)
    page.keyboard.press("j")
    assert page.locator(".cd-stamps button[data-done=true]").count() == 16
    download(page, "保存锦官城十六印")
    page.locator(".cd-journal .cd-tabs button:nth-child(3)").click()
    page.wait_for_function("()=>document.querySelectorAll('.cd-field .cd-print:enabled').length===3")
    download(page, "保存整本图鉴")
    print("✓ 16 seals and all three observations survive album rollover and reload")


def main():
    binary = os.environ.get("CHENGDU_BROWSER", MAC_CHROME)
    with sync_playwright() as session:
        browser = session.chromium.launch(headless=True, executable_path=binary if Path(binary).is_file() else None)
        try:
            page = browser.new_page(viewport={"width": 1280, "height": 800}, has_touch=True,
                                    locale="zh-CN", accept_downloads=True)
            page.set_default_timeout(14500)
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            page.goto(PREVIEW, wait_until="domcontentloaded")
            page.locator(".cd-world[data-status=ready]").wait_for(timeout=26000)
            for district in [street, west, garden, grove]:
                district(page)
                assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
