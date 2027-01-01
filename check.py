# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.66.1"]
# ///
"""用真正的瀏覽器走一次：試玩、檢查、下載網頁與影片、輸入密碼播放。只使用虛構範例。

第一次執行前，先安裝瀏覽器：uvx playwright==1.66.1 install chromium
執行：uv run check.py [網址]。沒有網址時，檢查這個資料夾的 index.html。
"""
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).parent / "index.html").as_uri()
errors, requests = [], []

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width": 390, "height": 760}, is_mobile=True, has_touch=True, accept_downloads=True)
    context.set_default_timeout(15000)
    context.on("request", lambda r: requests.append(r.url) if r.url.startswith(("http", "ws")) else None)
    context.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e)[:200])))
    page = context.new_page()
    page.goto(url)
    left = lambda: page.evaluate("todo().length")
    scroll = lambda: page.evaluate("""async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(ok => setTimeout(ok, 40)); } }""")

    page.click("#demo:not([disabled])")
    page.wait_for_selector("#grid .tile")
    assert page.evaluate("music"), "音樂檔沒有載入"
    loaded = len(requests)

    # 一次看完全部：沒看到的頁、看過之後又改過的頁，都不能算檢查過
    page.locator("#dock .btn").last.click()
    total = left()
    page.click("text=一次看完全部")
    page.locator(".last .btn").click()
    assert left() == total and "頁沒看到最後" in page.inner_text(".float")
    scroll()
    page.evaluate("D.events.push({date: `${D.year}-01-01`, text: '新加的一天'}); touch()")
    page.wait_for_selector(".row >> text=新加的一天")
    page.wait_for_timeout(200)
    page.locator(".last .btn").click()
    assert left() == total and page.evaluate("document.activeElement.textContent") == page.locator(".row", has_text="新加的一天").locator("h2").inner_text()
    scroll()
    page.locator(".last .btn").click()
    assert left() == 0

    # 下載的檔案要有密碼，而且用密碼才打得開
    page.check("#agreed")
    with page.expect_download() as download:
        page.click("#download")
    file = Path(tmp) / "recap.html"
    download.value.save_as(file)
    password = page.inner_text(".pw")
    text = file.read_text(encoding="utf-8")
    assert "新加的一天" not in text and password not in text, "成品沒有加密"
    recap = context.new_page()
    recap.goto(file.as_uri())
    recap.fill("#pw", "wrong-password")
    recap.click("#cover button")
    recap.wait_for_function("document.querySelector('#msg').textContent")
    assert not recap.locator("#go").count()
    recap.fill("#pw", password)
    recap.click("#cover button")
    recap.click("#go")
    recap.wait_for_selector(".page")
    assert recap.inner_text("#said").startswith("第 1 頁")

    # iPhone：改用系統的分享選單，檔案同樣要有加密，也不能再觸發下載
    page.evaluate("""() => {
        Object.defineProperty(navigator, "userAgent", {value: "iPhone CriOS", configurable: true});
        navigator.canShare = () => true;
        navigator.share = async x => { window.shared = {active: navigator.userActivation.isActive, name: x.files[0].name, type: x.files[0].type, text: await x.files[0].text()}; };
        window.oldGive = give; give = () => { throw Error("iPhone 不應該直接下載"); };
    }""")
    page.click("#again")
    page.click("#share")
    shared = page.evaluate("async () => { while (!window.shared) await new Promise(ok => setTimeout(ok, 50)); return shared; }")
    assert shared["active"] and shared["name"].endswith("-2.html") and shared["type"] == "text/html"
    assert "新加的一天" not in shared["text"] and page.inner_text(".pw") not in shared["text"] and "還沒存檔" in page.inner_text("#save")
    page.evaluate("delete navigator.userAgent; give = oldGive; 0")

    # 影片：只留 3 頁，縮短時間。瀏覽器沒有編碼器時，不會出現按鈕
    video = "沒有測試影片"
    page.wait_for_timeout(1000)
    if page.evaluate("canFilm"):
        page.evaluate("live().slice(2, -1).forEach(p => D.removed.add(p.id)); refresh(); drawSave()")
        assert page.inner_text("#film") == "下載影片 (Beta)"
        for kind in ("aac", "opus"):
            page.evaluate(f"canFilm = '{kind}'; openFilm()")
            assert "false" not in page.inner_text("dialog"), "影片說明出現 false"
            page.evaluate("closeSheet()")
            page.wait_for_timeout(200)
        page.click("#film")
        with page.expect_download(timeout=90000) as download:
            page.click("#makefilm")
        film = Path(download.value.path()).read_bytes()
        assert film[4:8] == b"ftyp" and b"avc1" in film[:4000] and len(film) > 200000, "影片檔不完整"
        video = "影片做得出來"

    assert len(requests) == loaded, f"載入後又連線：{requests[loaded:]}"
    stored = page.evaluate("""() => [document.cookie, ...["localStorage", "sessionStorage"].map(k => window[k].length)].join()""")
    assert stored == ",0,0" and not errors, (stored, errors)
    browser.close()
print(f"通過：{total} 頁都檢查過，下載的網頁有加密，{video}，載入後沒有連線")
