"""폰트 서브셋 — 게임이 실제로 쓰는 글자만 남겨 woff2 크기를 줄입니다.
원본은 src/font_src/에 두고, 빌드는 서브셋(src/Galmuri11*.woff2)을 씁니다."""
import os, glob, subprocess, sys
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
FONT_SRC = os.path.join(SRC, "font_src")
FONTS = ["Galmuri11.woff2", "Galmuri11-Bold.woff2"]

text = []
for pat in ("*.js", "*.html", "*.css"):
    for f in glob.glob(os.path.join(SRC, pat)):
        text.append(open(f, encoding="utf-8").read())
chars = set("".join(text))
# 기본 문자 — 화면에 동적으로 붙는 숫자·기호·한글 자모까지 안전하게 포함
chars |= set("".join(chr(c) for c in range(0x20, 0x7F)))
chars |= set("가나다라마바사아자차카타파하힣힘힙힛")
chars |= set("ㄱㄲㄳㄴㄵㄶㄷㄸㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅃㅄㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ")
chars |= set("·—–…→←↑↓★☆✓✕×÷±°‰₩％＆＋－＝／＼（）［］｛｝、。・「」『』【】〈〉《》")
chars |= set("⛏⚡▲▼◀▶●○■□◆◇✓✦✧♪♬♥★")
chars = {c for c in chars if ord(c) >= 0x20 and c not in "\r\n\t"}
chars_file = os.path.join(SRC, "font_chars.txt")
open(chars_file, "w", encoding="utf-8").write("".join(sorted(chars)))
print("charset", len(chars))

ok = True
for fn in FONTS:
    src = os.path.join(FONT_SRC, fn)
    out = os.path.join(SRC, fn)
    if not os.path.exists(src):
        print("missing font source", src); ok = False; continue
    cmd = [sys.executable, "-m", "fontTools.subset", src, "--text-file=" + chars_file,
           "--flavor=woff2", "--layout-features=*", "--name-IDs=*", "--drop-tables+=DSIG",
           "--output-file=" + out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("subset failed", fn, r.stderr[-800:]); ok = False; continue
    f = TTFont(out)
    have = set()
    for t in f["cmap"].tables:
        have |= set(t.cmap.keys())
    missing = [c for c in chars if ord(c) not in have]
    print(fn, os.path.getsize(src) // 1024, "KB ->", os.path.getsize(out) // 1024, "KB | missing", len(missing),
          "".join(missing[:40]))
    if missing:
        ok = False
print("OK" if ok else "CHECK")
