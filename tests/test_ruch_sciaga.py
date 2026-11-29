# Contract test: ŚCIĄGA RUCHU — fakty `ruch` przy każdej regule w podglądzie zestawu (2026-11-26).
# Run: py tests/test_ruch_sciaga.py
#
# Panel (rf-28f/rf-28g) rysuje z tych faktów kapsel 3D, który pokazuje, jak ruszyć, żeby reguła
# zadziałała. Psuje się to PO CICHU: zły znak to kapsel pochylony w złą stronę, a zapomniane
# wzmocnienie osi to obietnica kąta, którego ręka nigdy nie zrobi albo zrobi za wcześnie.
# Sprawdzamy więc odwrócenie łańcucha strojenia (wzmocnienie, kierunek, martwa strefa) na tych
# samych liczbach, którymi liczy `PoseFilter.pose()`, i znaki z kafli Mapowania (rf-12c).
#
# Bez HTTP i bez dysku: plik nie dotyka Settings/ właściciela.
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import ribbitflip_monitor as rf  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")   # konsola Windows (cp1250) nie zna „→"
except Exception:
    pass

_passed = 0
_failed = 0


def check(name, cond, detail=""):
    global _passed, _failed
    if cond:
        _passed += 1
        print("PASS  %s" % name)
    else:
        _failed += 1
        print("FAIL  %s   %s" % (name, detail))


def F(rule, pose=None, rules=None):
    return rf.rule_motion_facts(rule, pose or rf._ruch_pose(None, None), rules)


def lean(metric, cmp, thr, **kw):
    r = {"source": {"kind": "filter", "metric": metric}, "cmp": cmp, "threshold": thr, "behavior": "hold"}
    r.update(kw)
    return r


# 1. Znaki jak w kaflach Mapowania: lewo = roll < 0, przód = pitch < 0, obrót w lewo = twist > 0.
f = F(lean("roll", "<", -25))
check("w lewo: roll < -25 → cel -25", f["kind"] == "lean" and f["goals"] == [-25.0], f)
f = F(lean("pitch", "<", -25))
check("do przodu: pitch < -25 → cel -25", f["goals"] == [-25.0], f)
f = F(lean("twist", ">", 200))
check("obrót w lewo: twist > 200 → cel +200", f["kind"] == "twist" and f["goals"] == [200.0], f)
f = F(lean("roll", ">", 30, abs=True))
check("|roll| > 30 → oba kierunki", sorted(f["goals"]) == [-30.0, 30.0], f)

# 2. Próg to nie kąt ręki: wzmocnienie ×2 = połowa kąta, odwrócona oś = przeciwny znak.
p2 = rf._ruch_pose({"gain": 2.0}, None)
check("wzmocnienie ×2: 25 → 12,5", F(lean("roll", ">", 25), p2)["goals"] == [12.5])
pinv = rf._ruch_pose({"inv": {"roll": True}}, None)
check("odwrócony roll: > 25 to fizycznie -25", F(lean("roll", ">", 25), pinv)["goals"] == [-25.0])
ax = rf.pose_axes_default()
ax["roll"].update(on=True, dead=10.0)
check("martwa strefa 10°: 25 → 32,2", F(lean("roll", ">", 25), rf._ruch_pose({"axes": ax}, None))["goals"] == [32.2])
ax2 = rf.pose_axes_default()
ax2["pitch"].update(on=True, outHi=20.0)
check("zakres przycięty do 20: próg 25 nieosiągalny",
      F(lean("pitch", "<", -25), rf._ruch_pose({"axes": ax2}, None)).get("note") == "unreachable")

# 3. Strojenie z pliku wygrywa ze strojeniem kapsla, a bez sekcji `pose` liczymy na kapslu.
here = {"gain": 3.0}
check("bez pose w pliku: strojenie kapsla", F(lean("roll", ">", 30), rf._ruch_pose(None, here))["goals"] == [10.0])
check("pose w pliku wygrywa", F(lean("roll", ">", 30), rf._ruch_pose({"gain": 1.5}, here))["goals"] == [20.0])

# 4. Granice: sufit żyroskopu, spoczynek, kanały surowe, „NIE", gest, odwołanie.
check("twist 300 °/s: sufit", F(lean("twist", ">", 300)).get("note") == "ceiling")
check("roll > -10: działa w spoczynku", F(lean("roll", ">", -10)).get("note") == "rest")
check("surowy kanał: sam tekst", F({"source": {"kind": "axis", "channel": 3}, "cmp": ">", "threshold": 9000}).get("note") == "channel")
check("NIE: sam tekst", F(lean("roll", ">", 25, neg=True)).get("note") == "neg")
g = F({"source": {"kind": "gesture", "desc": "kółko"}, "cmp": ">", "threshold": 0})
check("gest: opis autora", g["kind"] == "gesture" and g["desc"] == "kółko")
rules = [dict(lean("roll", ">", 30), id="a", label="Przechył"),
         {"id": "b", "source": {"kind": "trigger", "ref": "a"}, "cmp": ">", "threshold": 0, "behavior": "once"}]
t = F(rules[1], rules=rules)
check("odwołanie: ruch reguły docelowej, zachowanie własne",
      t["kind"] == "lean" and t["goals"] == [30.0] and t["beh"] == "once" and t["via"] == "Przechył", t)
loop = [{"id": "x", "source": {"kind": "trigger", "ref": "x"}, "cmp": ">", "threshold": 0}]
check("odwołanie do siebie: bez pętli", F(loop[0], rules=loop).get("note") == "ref")

# 5. Gotowe gesty i kafle z panelu (rf-12c) — każdy ma kartę z ruchem.
btn = F({"source": {"kind": "button", "any": True, "holdMs": 150}, "cmp": ">", "threshold": 0,
         "behavior": "multi", "crossings": 2, "windowMs": 600})
check("podwójne kliknięcie: przycisk 2× w 600 ms", btn["kind"] == "button" and btn["n"] == 2 and btn["win"] == 600, btn)
check("potrząśnięcie: poziom 2", F(lean("spin", ">", 12000)).get("level") == 2)
up = F(dict(lean("tilt", ">", 155), behavior="dwell", dwellMs=400))
check("dnem do góry: tilt 155, dwell 400", up["kind"] == "tilt" and up["goals"] == [155.0] and up["dwell"] == 400, up)

# 6. analyze_config dokleja `ruch` do każdej reguły i nie zmienia reszty podglądu.
a = rf.analyze_config({"rules": rules, "pose": {"gain": 2}})
check("analyze_config: ruch przy każdej regule", all("ruch" in r for r in a["rules"]) and a["ruleCount"] == 2)
check("analyze_config: wzmocnienie z pliku", a["rules"][0]["ruch"]["goals"] == [15.0] and a["rules"][0]["ruch"]["poseFrom"] == "file")

print("\n%d passed, %d failed" % (_passed, _failed))
sys.exit(1 if _failed else 0)
