# Ściąga ruchu w nakładce (2026-11-29): GIF „Jak ruszać kapslem” składany w panelu, trzymany przez serwer.
# Uruchom: py tests/test_overlay_sciaga.py
import base64, os, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import ribbitflip_monitor as rf  # noqa: E402

ok = bad = 0
def check(name, cond, detail=""):
    global ok, bad
    if cond: ok += 1; print("PASS  " + name)
    else: bad += 1; print("FAIL  %s   %s" % (name, detail))

d = rf.OVERLAY_WIN_DEFAULTS
check("blok domyślnie wyłączony", d["show"].get("sciaga") is False)
check("domyślny układ: plansza", d.get("sciagaUklad") == "plansza")
check("blok ma rozmiar i miejsce w kolejności", d["scaleParts"].get("sciaga") == 100 and "sciaga" in rf.OVERLAY_ORDER_KEYS)
check("układ karuzela przechodzi", rf._sanitize_overlay_win({"sciagaUklad": "karuzela"})["sciagaUklad"] == "karuzela")
check("śmieć w układzie = plansza", rf._sanitize_overlay_win({"sciagaUklad": "../x"})["sciagaUklad"] == "plansza")
check("stary plik bez klucza dostaje planszę", rf._sanitize_overlay_win({}).get("sciagaUklad") == "plansza")

check("ścieżka: zły kapsel", rf.ovl_sciaga_sciezka("../d0", "plansza") is None)
check("ścieżka: zły układ", rf.ovl_sciaga_sciezka("d0", "inny") is None)
check("ścieżka: dobra", str(rf.ovl_sciaga_sciezka("d0", "karuzela")).endswith(os.path.join("OverlaySciagi", "d0-karuzela.gif")))

tmp = tempfile.mkdtemp()
rf.OVL_SCIAGA_DIR = tmp
gif = b"GIF89a" + b"\x01\x00\x01\x00\x00\x00\x00" + b"\x3b"
url = "data:image/gif;base64," + base64.b64encode(gif).decode()
info, err = rf.ovl_sciaga_zapisz("d0", "plansza", url, "abc", 10, 20)
check("zapis GIF-a", err is None and info and info["have"] and info["key"] == "abc" and info["w"] == 10, repr((info, err)))
check("info widzi plik", rf.ovl_sciaga_info("d0", "plansza")["bytes"] == len(gif))
check("brak pliku = have False", rf.ovl_sciaga_info("d1", "plansza") == {"ok": True, "have": False})
_, err = rf.ovl_sciaga_zapisz("d0", "plansza", "data:image/png;base64," + base64.b64encode(b"\x89PNG").decode(), "k")
check("PNG odrzucony", err is not None)
_, err = rf.ovl_sciaga_zapisz("d0", "plansza", "data:image/gif;base64," + base64.b64encode(b"GIF89a" + b"x" * rf.OVL_SCIAGA_MAX).decode(), "k")
check("za duży odrzucony", err is not None)

js = open(os.path.join(ROOT, "web", "js", "rf-41-overlay.js"), encoding="utf-8").read()
check("rf-41: część „sciaga” i synchronizacja obrazka", '{key:"sciaga"' in js and "function ovlSciagaSync" in js and "/overlay/sciaga.gif" in js)
card = open(os.path.join(ROOT, "web", "js", "rf-11-devices-ui.js"), encoding="utf-8").read()
check("rf-11: karta ma miejsce na ściągę", 'class="ov-sciaga"' in card)
html = open(os.path.join(ROOT, "web", "ribbitflip_dashboard.html"), encoding="utf-8").read()
check("panel ładuje rf-28i po rf-28h", html.find("rf-28h-ruch-gif.js") < html.find("rf-28i-ruch-gif-nakladka.js") > 0)
gifjs = open(os.path.join(ROOT, "web", "js", "rf-28h-ruch-gif.js"), encoding="utf-8").read()
check("rf-28h: dwa układy", 'UKLADY = ["plansza", "karuzela"]' in gifjs and "async function karuzela" in gifjs)
print("\n%d passed, %d failed" % (ok, bad))
sys.exit(1 if bad else 0)
