import os, sys
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL = "file:///workspace/downloads/deep-core-miner.html"
CH = "/workspace/.cache/chrome/chrome-linux64/chrome"
META = {"gold": 900000, "best": 2600, "abyssBest": 5020,
        "upgrades": {"drill": 5, "jet": 5, "fuel": 5, "cargo": 5, "hull": 5, "util": 5, "adrill": 3, "atank": 3, "ahull": 3},
        "unlocked": {str(d): True for d in range(100, 4900, 100)},
        "relicsOwned": {}, "abyssBonus": {"fuel": 60, "hp": 30, "drill": 0.03, "value": 0.05},
        "gradeRewards": {k: True for k in ["II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"]},
        "ach": {"core": True}, "endless": True, "endingShown": True,
        "codex": {"ore": {}, "hazard": {"sand":True,"gas":True,"rock":True,"bug":True,"vent":True,"saw":True}, "biome": {},
                  "abyss": {"sink": True, "nest": True, "vent": True, "vein": True, "machine": True},
                  "abyssVar": {"sink.0": True, "sink.1": True, "nest.0": True, "nest.1": True, "vent.0": True, "vent.1": True,
                               "vein.0": True, "vein.1": True, "machine.0": True, "machine.1": True}},
        "bestTripGold": 0, "tripLog": []}
def shot(w, h, name, fn):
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
        fn(pg)
        pg.wait_for_timeout(350)
        pg.screenshot(path="shots/%s.png" % name)
        b.close()
        print("shots/%s.png" % name)
def abyss_layers(pg):
    pg.evaluate("() => { const D=DCM, S=D.S; S.endless=true; S.pod.x=15; S.pod.y=D.rowOfDepth(620); D.ensureAbyss(); DCM.ui.showScreen('abyss'); }")
    pg.wait_for_timeout(200)
    pg.evaluate("""() => { const t = document.querySelector('#abyssTabs [data-ab="layer"]'); if (t) t.click(); document.querySelectorAll('#toasts .toast').forEach(e=>e.remove()); }""")
def codex_biome(pg):
    pg.evaluate("() => { const D=DCM, S=D.S; S.endless=true; S.pod.x=15; S.pod.y=D.rowOfDepth(2100); D.ensureAbyss(); DCM.ui.showScreen('codex'); }")
    pg.wait_for_timeout(200)
    pg.evaluate("""() => { const t = document.querySelector('#codexTabs .tab[data-tab="biome"]'); if (t) t.click(); document.querySelectorAll('#toasts .toast').forEach(e=>e.remove()); }""")
def inplay_note(pg):
    pg.evaluate("""() => { const D=DCM, S=D.S; S.endless=true; S.pod.x=15; S.pod.y=D.rowOfDepth(2040);
        D.ensureAbyss(); D.updateDepth(); for (let i=0;i<20;i++) DCM.update(0.016);
        S._layerId='machine'; S.pod.y=D.rowOfDepth(2060); D.updateDepth(); DCM.ui.syncHud();
        document.querySelector('#hud').classList.remove('toasting');
        document.querySelectorAll('#toasts .toast').forEach(e=>e.remove()); }""")
if __name__ == "__main__":
    shot(360, 640, "v33_abyss_layers_360", abyss_layers)
    shot(360, 640, "v33_codex_biome_360", codex_biome)
    shot(360, 640, "v33_inplay_note_360", inplay_note)
