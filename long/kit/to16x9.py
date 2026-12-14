#!/usr/bin/env python3
"""Turn a fresh faceless-shorts deep-dive project (9:16) into a 16:9 long-form project (1920x1080).
usage: python3 to16x9.py <project>   (idempotent: safe to run twice)"""
import re, sys, pathlib
P = pathlib.Path(sys.argv[1])
def patch(rel, pairs, required=True):
    f = P / rel; s = f.read_text(); o = s
    for a, b in pairs:
        if a in s: s = s.replace(a, b)
        elif b not in s and required: sys.exit(f"to16x9: pattern not found in {rel}: {a[:60]!r}")
    if s != o: f.write_text(s)
patch("src/core/lib.js", [("export const W = 1080, H = 1920", "export const W = 1920, H = 1080")])
patch("src/core/engine.js", [("export const W = 1080, H = 1920;", "export const W = 1920, H = 1080;"),
                             ("d.x *= 0.5625;", "d.y *= 0.5625;")])
patch("src/main.js", [("GL.width = Math.round(1080 * RES); GL.height = Math.round(1920 * RES);",
                       "GL.width = Math.round(1920 * RES); GL.height = Math.round(1080 * RES);"),
                      # no fade from black at the start (frame 1 is the hook); keep the 0.4 s fade-out at the very end
                      ("const fade = Math.min(clamp(t / 0.25), clamp((T.dur - t) / 0.4));", "const fade = clamp((T.dur - t) / 0.4);"),
                      # ?nocap=1 hides the captions (for thumbnail frames)
                      ("  drawCaption(t);\n}", "  if (!location.search.includes('nocap')) drawCaption(t);\n}")])
patch("index.html", [('<canvas id="cv" width="1080" height="1920"></canvas><canvas id="gl" width="1080" height="1920"></canvas>',
                      '<canvas id="cv" width="1920" height="1080"></canvas><canvas id="gl" width="1920" height="1080"></canvas>'),
                     ("#cv { display: block; height: 100vh; width: auto; }", "#cv { display: block; width: 100vw; height: auto; max-height: 100vh; }")])
patch("tools/capture.mjs", [("--window-size=1080,1920", "--window-size=1920,1080"), ("scale=216:384", "scale=384:216")])
# captions: long-form subtitle look: 2-4 words, smaller, bottom centre (y 930 of 1080), inside the 16:9 safe area
patch("src/core/captions.js", [("export const CAP = { y: 1480, size: 118, maxW: 940 };", "export const CAP = { y: 952, size: 64, maxW: 1400 };"),
                               ("ctx.translate(540, CAP.y)", "ctx.translate(960, CAP.y)"),
                               ("ctx.lineWidth = 22; ctx.strokeStyle = '#111'; ctx.strokeText(w.txt, x, y + 6);",
                                "ctx.lineWidth = 12; ctx.strokeStyle = '#111'; ctx.strokeText(w.txt, x, y + 4);")])
lk = P / "src/core/look2d.js"
if lk.exists():
    s = lk.read_text()
    s = s.replace("createRadialGradient(540, 860, 200 * (1 - k), 540, 960, 1300 * (1 - k * 0.6))", "createRadialGradient(960, 500, 200 * (1 - k), 960, 540, 1300 * (1 - k * 0.6))")
    s = s.replace("ctx.fillRect(0, 0, 1080, 1920)", "ctx.fillRect(0, 0, 1920, 1080)")
    lk.write_text(s)
(P / ".format").write_text("16x9\n")
print(f"to16x9: {P} is now 1920x1080")
