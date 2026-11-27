#!/usr/bin/env python3
"""Take Gobble Dash's screenshots: real renders of the game's own code in
headless Chromium, cropped to the game's exact 1280x800 frame.

Headless Chrome's window is 88 px taller than its viewport, so we shoot at
1280x888 and crop the 1 px body-background line at the top plus the strip
below the viewport. No game pixel is altered: the crop only removes the
browser's own margin around the game's frame.
"""
import subprocess
import sys
from pathlib import Path

CHROME = Path.home() / ".cache/ms-playwright/chromium-1148/chrome-linux/chrome"
BASE = "http://localhost:8080/"
OUT = Path(__file__).resolve().parent.parent / "screenshots"

# name -> scene: the cover (first by name) is the run in play.
SHOTS = [
    ("1-cover.jpg", "play"),
    ("2-title.jpg", "title"),
    ("3-escaped.jpg", "escaped"),
    ("4-caught.jpg", "caught"),
]

def main():
    from PIL import Image
    OUT.mkdir(exist_ok=True)
    for name, scene in SHOTS:
        raw = f"/tmp/gobble-shot-{scene}.png"
        subprocess.run([
            str(CHROME), "--headless=new", "--disable-gpu", "--no-sandbox",
            "--window-size=1280,888", "--force-device-scale-factor=1",
            "--virtual-time-budget=3000", f"--screenshot={raw}",
            f"{BASE}?shot={scene}&seed=7",
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(raw).convert("RGB").crop((0, 1, 1280, 801))
        assert im.size == (1280, 800), im.size
        dest = OUT / name
        im.save(dest, "JPEG", quality=88)
        print(f"{name}: {dest.stat().st_size} bytes, {im.size[0]}x{im.size[1]}")

if __name__ == "__main__":
    sys.exit(main())
