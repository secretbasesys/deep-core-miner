import os
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL = "file:///workspace/downloads/deep-core-miner.html"
CH = "/workspace/.cache/chrome/chrome-linux64/chrome"
META = {"gold": 240000, "best": 3200, "abyssBest": 5020,
        "upgrades": {"drill": 5, "jet": 5, "fuel": 5, "cargo": 5, "hull": 5, "util": 5, "adrill": 3, "atank": 3, "ahull": 3},
        "unlocked": {str(d): True for d in range(100, 4900, 100)},
        "relicsOwned": {"magnet": True, "value": True}, "abyssBonus": {"fuel": 60, "hp": 30, "drill": 0.03, "value": 0.05},
        "gradeRewards": {k: True for k in ["II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"]},
        "ach": {"core": True}, "endless": True, "endingShown": True,
        "codex": {"ore": {}, "hazard": {"sand":True,"gas":True,"rock":True,"bug":True,"vent":True,"saw":True}, "biome": {},
                  "abyss": {"sink": True, "nest": True, "vent": True, "vein": True, "machine": True},
                  "abyssVar": {k:True for k in ["sink.0","sink.1","nest.0","nest.1","vent.0","vent.1","vein.0","vein.1","machine.0","machine.1"]}},
        "bestTripGold": 0, "tripLog": []}
def shot(w, h, d, name, note=True):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CH, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=w < 500, has_touch=w < 500)
        pg = ctx.new_page()
        pg.goto(URL, wait_until="load"); pg.wait_for_timeout(350)
        pg.evaluate("localStorage.clear(); localStorage.setItem('dcm_hint','1')")
        pg.evaluate("m => localStorage.setItem('dcm_meta', JSON.stringify(m))", META)
        pg.reload(); pg.wait_for_timeout(400)
        pg.evaluate("() => DCM.newGame({ seed: 20261205 })"); pg.wait_for_timeout(300)
        if pg.is_visible("#hintFirst"): pg.click("#btnHintOk"); pg.wait_for_timeout(200)
        if d is None:
            pg.evaluate("() => DCM.ui.showScreen('title')"); pg.wait_for_timeout(400)
        else:
            pg.evaluate("""d => { const D=DCM, S=D.S; S.endless=true; S.pod.x=Math.floor(D.W/2); S.pod.y=D.rowOfDepth(d);
                D.ensureAbyss(); D.updateDepth(); for (let i=0;i<20;i++) DCM.update(0.016);
                S._layerId = 'x'; S.pod.x = Math.floor(D.W/2) + 3; D.updateDepth(); DCM.ui.syncHud();
                document.querySelector('#hud').classList.remove('toasting');
                document.querySelectorAll('#toasts .toast').forEach(e=>e.remove());
                DCM.render.frame(DCM.S, 0.016); }""", d)
            pg.wait_for_timeout(500)
        pg.screenshot(path="shots/%s.png" % name)
        b.close(); print("shots/%s.png" % name)
shot(360, 640, None, "v33_final_title_360")
shot(360, 640, 2050, "v33_final_inplay_2050_360")
shot(360, 640, 3540, "v33_final_inplay_3540_360")
shot(390, 844, 2350, "v33_final_inplay_2350_390")
shot(320, 568, 2340, "v33_final_inplay_2340_320")
