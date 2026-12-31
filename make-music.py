# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""把 score.js 的樂譜算成可無縫循環的 mp3，寫進 music.js。只有改過樂譜才要執行，需要 ffmpeg。

uv run make-music.py game star   只重算這幾種風格，其他保留原樣
"""
import base64
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent
PAD = 0.25  # 循環段前後多留的秒數，吸收 mp3 編碼的位移
LUFS = -16
HEAD = "// 原創背景音樂（mp3 的 base64），由 make-music.py 產生。pad 與 loop 是循環起點與長度，單位為秒。\nconst MUSIC = "


def ffmpeg(raw, *args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "-", *args], input=raw, capture_output=True, check=True)


def song(job):
    style, part = job
    with sync_playwright() as p:
        exe = sorted(Path.home().glob(".cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell"))  # 用已安裝的版本
        browser = p.chromium.launch(executable_path=exe[-1] if exe else None)
        page = browser.new_page()
        page.add_script_tag(path=str(ROOT / "score.js"))
        loop = page.evaluate("([s, n]) => loopOf(s, n)", [style, part])
        raw = base64.b64decode(page.evaluate("([s, n]) => render(s, n)", [style, part]))
        browser.close()
    low = "highpass=f=70"  # 手機喇叭放不出更低的音，只會震
    gain = LUFS - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ffmpeg(raw, "-af", f"{low},ebur128", "-f", "null", "-").stderr.decode())[-1])
    # 取第二輪：開頭已經帶著上一輪的餘音，接回去才聽不出接縫
    chain = f"{low},volume={gain:.2f}dB,alimiter=limit=0.8:attack=8:release=150:level=0,atrim={loop - PAD}:{loop * 2 + PAD},asetpts=PTS-STARTPTS"
    mp3 = ffmpeg(raw, "-af", chain, "-b:a", "96k", "-map_metadata", "-1", "-f", "mp3", "-").stdout
    print(f"{style} {part}：循環 {loop:.1f} 秒，調整 {gain:+.1f} dB，{len(mp3) // 1024} KB")
    return {"pad": PAD, "loop": loop, "mp3": base64.b64encode(mp3).decode()}


def main():
    target = ROOT / "music.js"
    music = json.loads(target.read_text().removeprefix(HEAD).rstrip().removesuffix(";"))
    parts = {"scrap": 6}
    jobs = [(s, n + 1) for s in sys.argv[1:] or sys.exit(__doc__) for n in range(parts.get(s, 3))]
    with ThreadPoolExecutor(4) as pool:
        songs = list(pool.map(song, jobs))
    for style in sys.argv[1:]:
        music[style] = [x for (s, _), x in zip(jobs, songs) if s == style]
    target.write_text(HEAD + json.dumps(music, indent=0) + ";\n")


if __name__ == "__main__":
    main()
