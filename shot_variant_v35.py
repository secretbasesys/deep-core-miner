import os, json
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL = "file:///workspace/downloads/deep-core-miner.html"
CH = "/workspace/.cache/chrome/chrome-linux64/chrome"
UNLOCK = {str(d): True for d in [100, 200, 300, 400, 650, 800, 950, 1100, 1300, 1500, 1700, 1900,
                                 2100, 2400, 2700, 3000, 3300, 3600, 3900, 4200, 4500, 4800, 5000]}
META = {"gold": 900000, "totalGold": 2500000, "best": 4800, "abyssBest": 4800,
        "upgrades": {"drill": 5, "jet": 5, "fuel": 5, "cargo": 5, "hull": 5, "util": 5, "adrill": 3, "atank": 3, "ahull": 3},
        "unlocked": UNLOCK, "relicsOwned": {}, "ach": {"core": True}, "endless": True, "endingShown": True,
        "codex": {"ore": {}, "hazard": {}, "biome": {},
                  "abyss": {"sink": True, "nest": True, "vent": True, "vein": True, "machine": True},
                  "abyssVar": {"sink.0": True, "nest.4": True, "vent.1": True, "vein.2": True, "machine.3": True,
                               "sink.7": True, "nest.6": True, "vent.5": True, "vein.0": True, "machine.4": True}},
        "tripLog": []}
DEPTHS = [2100, 2400, 2700, 3000, 3300, 3600, 3900, 4200, 4500, 4800]

def shot(w, h, name, depths):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CH, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=w < 900, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until="load"); pg.wait_for_timeout(320)
        pg.evaluate("localStorage.clear(); localStorage.setItem('dcm_hint','1')")
        pg.evaluate("m => localStorage.setItem('dcm_meta', JSON.stringify(m))", META)
        pg.reload(); pg.wait_for_timeout(400)
        pg.click("#btnNew"); pg.wait_for_timeout(230)
        if pg.is_visible("#hintFirst"): pg.click("#btnHintOk")
        pg.evaluate("""() => { const D = DCM, S = D.S; D.newGame({seed: 20261205}); S.endless = true;
            S.pod.x = Math.floor(D.W/2); S.pod.y = D.rowOfDepth(490); D.ensureAbyss();
            (D.ACHIEVEMENTS||[]).forEach(a => { S.ach[a.id]=true; }); }""")
        for d in depths:
            info = pg.evaluate("""(d) => { const D = DCM, S = D.S;
                let g = 0; while (D.rowOfDepth(d) > S.grid.h - 4 && g++ < 40) { S.pod.y = S.grid.h - 5; D.updateDepth(); DCM.update(0.016); }
                S._gradeTag = D.abyssGrade(d).tag; S._layerId = 'bottom';
                S.pod.y = D.rowOfDepth(d); S.vy = 0;
                D.updateDepth(); DCM.update(0.016); S.coach = null; D.ui.syncHud();
                document.querySelectorAll('#toasts .toast').forEach(e => e.remove());
                document.querySelector('#hud').classList.remove('toasting');
                const bi = D.sceneBiome(d);
                return { name: D.abyssLayerAt(d).name, vi: (D.abyssLayerAt(d).variantIdx), dirt: bi.dirt[0], rim: bi.rim }; }""", d)
            pg.wait_for_timeout(260)
            pg.evaluate("""() => { document.querySelectorAll('#toasts .toast').forEach(e => e.remove());
                document.querySelector('#hud').classList.remove('toasting'); }""")
            pg.screenshot(path="shots/v35_v_%d_%s.png" % (d, name))
            print("shots/v35_v_%d_%s.png" % (d, name), info)
        if errs: print("ERRS", errs[:3])
        b.close()

if __name__ == "__main__":
    shot(390, 844, "390", DEPTHS)
    shot(360, 640, "360", [2100, 3000, 3900])
