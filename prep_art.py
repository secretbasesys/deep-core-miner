from PIL import Image
from collections import deque
import os

RAW = 'assets_raw'; OUT = 'assets'
os.makedirs(OUT, exist_ok=True)

def cutout(path, out, target_w, pad=4):
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    px = im.load()
    def bg(p):
        r, g, b, a = p
        return a < 8 or (min(r, g, b) > 215 and max(r, g, b) - min(r, g, b) < 26)
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bg(px[x, y]) and not seen[y * w + x]:
                seen[y * w + x] = 1; q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if bg(px[x, y]) and not seen[y * w + x]:
                seen[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
            if 0 <= nx < w and 0 <= ny < h:
                i = ny * w + nx
                if not seen[i] and bg(px[nx, ny]):
                    seen[i] = 1; q.append((nx, ny))
    for y in range(h):
        for x in range(w):
            if seen[y * w + x]:
                px[x, y] = (0, 0, 0, 0)
    # soften fringe: light pixels touching transparency become semi transparent
    for _ in range(2):
        for y in range(1, h-1):
            for x in range(1, w-1):
                r, g, b, a = px[x, y]
                if a == 0: continue
                if min(r, g, b) > 195 and max(r, g, b) - min(r, g, b) < 30:
                    if any(px[x+dx, y+dy][3] == 0 for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                        px[x, y] = (r, g, b, 60)
    bb = im.getbbox()
    im = im.crop(bb)
    scale = target_w / im.width
    im = im.resize((target_w, max(1, round(im.height * scale))), Image.LANCZOS)
    im.save(os.path.join(OUT, out), 'WEBP', quality=88, method=6)
    print(out, im.size)

def flat(src, out, w, q=80):
    im = Image.open(src).convert('RGB')
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, out), 'WEBP', quality=q, method=6)
    print(out, im.size, os.path.getsize(os.path.join(OUT, out)) // 1024, 'KB')

cutout(f'{RAW}/pod_side.png', 'pod.webp', 132)
cutout(f'{RAW}/enemy_beetle.png', 'beetle.webp', 76)
cutout(f'{RAW}/enemy_golem.png', 'golem.webp', 116)
cutout(f'{RAW}/npc_depot.png', 'npc.webp', 300)
flat(f'{RAW}/key_title.png', 'key_title.webp', 760, 82)
flat(f'{RAW}/bg_surface.png', 'bg_surface.webp', 1280, 78)
for b in ('soil', 'lime', 'amethyst', 'lava', 'core'):
    flat(f'{RAW}/bg_{b}.png', f'bg_{b}.webp', 1000, 74)
