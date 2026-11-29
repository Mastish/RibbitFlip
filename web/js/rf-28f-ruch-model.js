"use strict";
// ==================================================================================================
//  ŚCIĄGA RUCHU — model: fakty reguły → zdanie i choreografia kapsla 3D (2026-11-26)
//
//  PROŚBA WŁAŚCICIELA: przy zestawach (okno importu, Biblioteka) człowiek ma zobaczyć na modelu 3D
//  kapsla, JAK nim ruszyć, żeby dana reguła zadziałała. Ściąga po pobraniu cudzego zestawu.
//
//  Ten plik jest CZYSTY: nic nie rysuje i niczego nie woła przy wczytaniu. Dostaje fakty `ruch`
//  z `/setup/analyze` (serwer: `rule_motion_facts`) i oddaje:
//    • `rfRuchOpis(f)`  — zdania w bieżącym języku (jak ruszyć, akcja, uwaga),
//    • `rfRuchKlip(f)`  — choreografię: `at(ms)` → orientacja kapsla i nakładki w danej chwili.
//  Odtwarzacz (rf-28g) rysuje to na `KAPSEL3D.draw` tą samą macierzą, co podgląd na żywo.
//
//  ⭐ KĄTY SĄ FIZYCZNE. Serwer odwrócił już wzmocnienie osi, kierunek i strojenie (martwa strefa,
//  zakres, krzywa), więc `goals` to kąt ręki, nie liczba z reguły. Znaki jak w kaflach Mapowania
//  (rf-12c `TRIG_TILES`): pitch < 0 = do przodu, roll < 0 = w lewo, twist > 0 = obrót w lewo.
//
//  UCZCIWE GRANICE (konsultacja z Fable 26.11): ruchu NIE gramy dla nagranych gestów (zostaje opis
//  autora), surowych kanałów, warunku „NIE", odwołań, których nie da się rozwinąć, i reguł działających
//  w spoczynku. Taka reguła nie dostaje karty i zostaje na liście tekstem. Potrząśnięcie jest
//  stylizacją: czujnik nie widzi przesunięcia, więc drganie na karcie jest umowne.
//
//  Ładowany po rf-28e (nic nie wywołuje). Czyta `_gl`, `_lang`, `ruleKeyLabel` (rf-10).
// ==================================================================================================

function _rkT(pl, en) { return (typeof _gl === "function") ? _gl(pl, en) : pl; }
function _rkEn() { return typeof _lang !== "undefined" && _lang === "en"; }
// Kąt do zdania: zaokrąglony do 5° (ręka nie trafi w stopień), nigdy poniżej 5°.
function _rkDeg(v) { return Math.max(5, Math.round(Math.abs(v) / 5) * 5); }
// Pasmo do zdania: dolny brzeg w górę, górny w dół (do 5°), żeby podane liczby leżały W paśmie.
// Wąskie pasmo, które by się przy tym zamknęło, zostaje w pełnych stopniach.
function _rkBand(b) {
  let lo = Math.ceil(Math.abs(b[0]) / 5) * 5, hi = Math.floor(Math.abs(b[1]) / 5) * 5;
  if (hi <= lo) { lo = Math.ceil(Math.abs(b[0])); hi = Math.floor(Math.abs(b[1])); }
  return [lo, hi];
}
function _rkRate(v) { return Math.max(10, Math.round(Math.abs(v) / 10) * 10); }
function _rkSec(ms) {
  const s = (Number(ms) || 0) / 1000;
  const t = (Math.round(s * 10) / 10).toFixed(s >= 10 ? 0 : 1).replace(/\.0$/, "");
  return _rkEn() ? t : t.replace(".", ",");
}
function _rkDir(axis, v) {
  if (axis === "pitch") return v < 0 ? _rkT("do przodu", "forward") : _rkT("do tyłu", "back");
  if (axis === "roll") return v < 0 ? _rkT("w lewo", "left") : _rkT("w prawo", "right");
  if (axis === "twist") return v > 0 ? _rkT("w lewo", "left") : _rkT("w prawo", "right");
  return "";
}
function _rkWarunki(n) {
  if (_rkEn()) return "+ " + n + " more condition" + (n > 1 ? "s" : "");
  const w = (n === 1) ? "dodatkowy warunek" : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? "dodatkowe warunki" : "dodatkowych warunków";
  return "+ " + n + " " + w;
}

// Czy z tych faktów da się zagrać prawdziwy ruch (albo uczciwą stylizację)?
function rfRuchGra(f) {
  if (!f || typeof f !== "object") return false;
  if (f.note && f.note !== "unreachable" && f.note !== "ceiling") return false;
  if (f.note === "unreachable" || f.note === "ceiling") return true;   // karta ze stopklatką i ostrzeżeniem
  return ["lean", "tilt", "twist", "shake", "button", "gesture", "drive"].indexOf(f.kind) >= 0;
}

// ---------------------------------------------------------------------------------------------
//  ZDANIA. `jak` = co zrobić ręką (z zachowaniem), `akcja` = co się stanie, `uwaga` = ostrzeżenie.
// ---------------------------------------------------------------------------------------------
function _rkZach(f, przycisk) {
  const b = f.beh || "once";
  if (b === "hold") return przycisk ? "" : _rkT("i trzymaj", "and hold it there");
  if (b === "continuous") return _rkT("i trzymaj, powtarza co " + (f.every || 100) + " ms", "and hold, repeats every " + (f.every || 100) + " ms");
  if (b === "dwell") return przycisk ? "" : _rkT("i przytrzymaj " + _rkSec(f.dwell) + " s", "and hold it " + _rkSec(f.dwell) + " s");
  if (b === "multi") return przycisk ? "" : _rkT((f.n || 2) + "× w " + _rkSec(f.win) + " s", (f.n || 2) + "× within " + _rkSec(f.win) + " s");
  if (b === "taps") return przycisk ? "" : _rkT("dokładnie " + (f.n || 1) + "× w " + _rkSec(f.win) + " s", "exactly " + (f.n || 1) + "× within " + _rkSec(f.win) + " s");
  if (b === "latch") return _rkT(". Pierwszy raz włącza, drugi wyłącza", ". First time on, second time off");
  return "";
}
function _rkJak(f) {
  const g = Array.isArray(f.goals) ? f.goals : [];
  if (f.kind === "lean") {
    if (f.band && g.length) {
      const dirs = g.map(function (v) { return _rkDir(f.axis, v); }).join(_rkT(" albo ", " or "));
      const B = _rkBand(f.band);
      return _rkT("Pochyl " + dirs + " na " + B[0] + "–" + B[1] + "°", "Lean " + dirs + " to " + B[0] + "–" + B[1] + "°");
    }
    if (g.length >= 2 && _rkDeg(g[0]) === _rkDeg(g[1]))
      return _rkT("Pochyl " + _rkDir(f.axis, g[0]) + " albo " + _rkDir(f.axis, g[1]) + " o ok. " + _rkDeg(g[0]) + "°",
                  "Lean " + _rkDir(f.axis, g[0]) + " or " + _rkDir(f.axis, g[1]) + " by about " + _rkDeg(g[0]) + "°");
    return g.map(function (v, i) {
      return (i ? _rkT(" albo ", " or ") : _rkT("Pochyl ", "Lean ")) + _rkDir(f.axis, v) + _rkT(" o ok. ", " by about ") + _rkDeg(v) + "°";
    }).join("");
  }
  if (f.kind === "tilt") {
    const d = g.length ? g[0] : 0;
    if (d >= 140) return _rkT("Odwróć kapsel dnem do góry", "Turn the capsule upside down");
    if (f.band) { const B = _rkBand(f.band); return _rkT("Pochyl w dowolną stronę na " + B[0] + "–" + B[1] + "°", "Lean any way to " + B[0] + "–" + B[1] + "°"); }
    return _rkT("Pochyl w dowolną stronę o ok. " + _rkDeg(d) + "°", "Lean any way by about " + _rkDeg(d) + "°");
  }
  if (f.kind === "twist") {
    const r = g.length ? g[0] : 0;
    const tempo = Math.abs(r) < 90 ? _rkT("Obróć", "Turn") : _rkT("Szybko obróć", "Quickly turn");
    const dirs = (g.length >= 2) ? _rkDir("twist", g[0]) + _rkT(" albo ", " or ") + _rkDir("twist", g[1]) : _rkDir("twist", r);
    return tempo + " " + _rkT("kapsel ", "the capsule ") + dirs + " (" + _rkT("ok. ", "about ") + _rkRate(r) + " °/s)";
  }
  if (f.kind === "shake") {
    const lv = f.level || 2;
    return lv === 1 ? _rkT("Lekko potrząśnij kapslem", "Shake the capsule gently")
         : lv === 3 ? _rkT("Mocno potrząśnij kapslem", "Shake the capsule hard")
         : _rkT("Potrząśnij kapslem", "Shake the capsule");
  }
  if (f.kind === "button") {
    const b = f.beh || "once";
    if (b === "multi") return _rkT("Kliknij przycisk " + (f.n || 2) + "× w " + _rkSec(f.win) + " s", "Click the button " + (f.n || 2) + "× within " + _rkSec(f.win) + " s");
    if (b === "taps") return _rkT("Kliknij przycisk dokładnie " + (f.n || 1) + "× w " + _rkSec(f.win) + " s", "Click the button exactly " + (f.n || 1) + "× within " + _rkSec(f.win) + " s");
    if (b === "dwell") return _rkT("Przytrzymaj przycisk " + _rkSec(f.dwell) + " s", "Hold the button for " + _rkSec(f.dwell) + " s");
    if (b === "hold") return _rkT("Trzymaj przycisk wciśnięty", "Keep the button pressed");
    if (b === "continuous") return _rkT("Trzymaj przycisk", "Hold the button");
    if (b === "latch") return _rkT("Kliknij przycisk", "Click the button");
    return _rkT("Kliknij przycisk kapsla", "Click the capsule's button");
  }
  if (f.kind === "gesture")
    return f.desc ? _rkT("Nagrany gest: ", "Recorded gesture: ") + f.desc
                  : _rkT("Nagrany gest (autor nie opisał ruchu)", "Recorded gesture (the author did not describe it)");
  return "";
}
function rfRuchOpis(f) {
  f = f || {};
  let jak = _rkJak(f);
  const z = (f.kind === "gesture") ? "" : _rkZach(f, f.kind === "button");
  if (z) jak += (z.charAt(0) === "." ? "" : (f.kind === "button" ? ", " : " ")) + z;
  if (f.via) jak += _rkT(" (przez regułę „" + f.via + "”)", " (through the rule “" + f.via + "”)");
  if (f.more) jak += " " + _rkWarunki(f.more);
  let akcja = "";
  try { if (f.act && typeof ruleKeyLabel === "function") akcja = ruleKeyLabel(f.act); } catch (e) { }
  let uwaga = "";
  if (f.note === "unreachable") uwaga = _rkT("Tego progu nie da się osiągnąć ruchem ręki, reguła nie zadziała.", "This threshold cannot be reached by hand, the rule will not fire.");
  else if (f.note === "ceiling") uwaga = _rkT("Za szybki obrót: czujnik tyle nie zmierzy, reguła nie zadziała.", "Too fast a turn: the sensor cannot measure it, the rule will not fire.");
  else if (f.kind === "shake") uwaga = _rkT("Ruch na rysunku jest umowny.", "The movement in the picture is only a sketch.");
  let wzm = "";
  if (f.gain && Math.abs(f.gain - 1) > 0.01 && (f.kind === "lean" || f.kind === "tilt" || f.kind === "twist")) {
    const g0 = String(Math.round(f.gain * 100) / 100), g = _rkEn() ? g0 : g0.replace(".", ",");
    wzm = _rkT("Kąt ręki przy wzmocnieniu osi ×" + g + ".", "Hand angle at axis gain ×" + g + ".");
  }
  return { jak: jak.trim(), akcja: akcja, uwaga: uwaga, wzm: wzm };
}

// ---------------------------------------------------------------------------------------------
//  CHOREOGRAFIA. `at(ms, k)` → { up:[x,y,z] (pion ziemi w układzie kapsla), tw (obrót wokół osi, rad),
//  press 0..1, flash 0..1, ring 0..1|null, dots [zapalone, n]|null, held bool }. `k` = numer pętli,
//  żeby „w dowolną stronę" pochylało za każdym razem gdzie indziej. Wszystko analityczne: ta sama
//  chwila daje zawsze ten sam kadr (stopklatka = `still`).
// ---------------------------------------------------------------------------------------------
const _rkSmooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// Przestrzał jak w filmach z kapslem (antycypacja + lekkie przejście za cel), bez sprężyny z czasem rzeczywistym.
const _rkBack = t => { if (t <= 0) return 0; if (t >= 1) return 1; const s = 1.4; t -= 1; return t * t * ((s + 1) * t + s) + 1; };
const _RAD = Math.PI / 180;
function _rkUpLean(axis, deg) {
  const s = Math.sin(deg * _RAD);
  const x = axis === "pitch" ? s : 0, y = axis === "roll" ? s : 0;
  return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
}
function _rkUpTilt(deg, az) {
  const s = Math.sin(deg * _RAD);
  return [s * Math.cos(az), s * Math.sin(az), Math.cos(deg * _RAD)];
}
// Segmenty „wychyl → zostań → wróć" dla jednego celu; zwraca [{t0, t1, kind, ...}] i długość.
function _rkPlan(f, cel) {
  const b = f.beh || "once";
  const seg = [];
  let t = 0;
  const push = (d, o) => { seg.push(Object.assign({ t0: t, t1: t + d }, o)); t += d; };
  if (b === "multi" || b === "taps") {
    const n = Math.max(1, Math.min(5, f.n || 2)), each = Math.max(260, Math.min(600, (f.win || 600) / n));
    for (let i = 0; i < n; i++) { push(each * 0.5, { k: "go", to: 1, i: i, n: n }); push(each * 0.5, { k: "back", i: i, n: n }); }
    push(500, { k: "rest" });
    return { seg, dur: t };
  }
  push(160, { k: "ant" });
  push(420, { k: "go", to: 1 });
  const stay = b === "dwell" ? (f.dwell || 500) + 350 : (b === "hold" || b === "continuous") ? 1300 : 420;
  push(stay, { k: "stay" });
  push(520, { k: "back" });
  push(380, { k: "rest" });
  return { seg, dur: t };
}
function rfRuchKlip(f) {
  if (!rfRuchGra(f)) return null;
  const goals = (Array.isArray(f.goals) && f.goals.length) ? f.goals : [0];
  const stop = (f.note === "unreachable" || f.note === "ceiling");
  if (f.kind === "lean" || f.kind === "tilt") {
    const lim = f.kind === "tilt" ? 178 : 85;
    const plans = goals.map(g => _rkPlan(f, g));
    const dur = plans.reduce((s, p) => s + p.dur, 0);
    const ang = g => {   // cel na karcie: trochę za progiem (żeby było widać przekroczenie), w paśmie środek
      const over = f.band ? 1 : 1.15;
      const a = Math.min(lim, Math.abs(g) * over + (f.band ? 0 : 2));
      return g < 0 ? -a : a;
    };
    const pose = (g, amt, k) => {
      if (f.kind === "lean") return { up: _rkUpLean(f.axis, ang(g) * amt) };
      const flip = Math.abs(g) >= 140;
      const az = flip ? Math.PI / 2 : (k * 137.5 + 30) * _RAD;   // za każdym razem inna strona
      return { up: _rkUpTilt(Math.abs(ang(g)) * amt, az) };
    };
    const at = (ms, k) => {
      k = k || 0;
      if (stop) return Object.assign(pose(goals[0], 1, 0), { flash: 0 });
      let t = ((ms % dur) + dur) % dur, gi = 0;
      while (gi < plans.length - 1 && t >= plans[gi].dur) { t -= plans[gi].dur; gi++; }
      const g = goals[gi], P = plans[gi];
      const s = P.seg.find(x => t >= x.t0 && t < x.t1) || P.seg[P.seg.length - 1];
      const u = (t - s.t0) / Math.max(1, s.t1 - s.t0);
      let amt = 0, flash = 0, ring = null, dots = null, held = false;
      const thr = Math.abs(g) / Math.max(1e-6, Math.abs(ang(g)));   // ułamek drogi, na którym jest próg
      if (s.k === "ant") amt = -0.06 * Math.sin(Math.PI * u);
      else if (s.k === "go") {
        const e = (f.beh === "multi" || f.beh === "taps") ? _rkSmooth(u) : _rkBack(u);
        amt = e;
        if (s.n) { const lit = s.i + (e >= thr ? 1 : 0); dots = [lit, s.n]; }
      } else if (s.k === "stay") {
        amt = 1;
        const since = t - s.t0;
        if (f.beh === "dwell") { ring = Math.min(1, since / Math.max(1, f.dwell || 500)); if (ring >= 1) flash = Math.max(0, 1 - (since - (f.dwell || 500)) / 300); }
        else if (f.beh === "hold" || f.beh === "continuous") { held = true; if (f.beh === "continuous") flash = 0.6 * (1 - ((since % (f.every || 100)) / (f.every || 100))); }
        else flash = Math.max(0, 1 - since / 380);
      } else if (s.k === "back") {
        amt = 1 - _rkSmooth(u);
        if (s.n) dots = [s.i + 1, s.n];
        if (s.n && s.i === s.n - 1 && u < 0.6) flash = 1 - u / 0.6;
      } else if (s.k === "rest") { if (P.seg[0].n) dots = [P.seg[0].n, P.seg[0].n]; }
      return Object.assign(pose(g, amt, k + gi), { flash, ring, dots, held });
    };
    // Stopklatka: kapsel u celu (pierwszy cel) i nakładka z kierunkiem.
    return { dur, at, still: () => Object.assign(pose(goals[0], 1, 0), { flash: 0 }), goal: goals[0], ang };
  }
  if (f.kind === "twist") {
    // Obrót to PRĘDKOŚĆ, nie pozycja: kąt rośnie gładko, a szczyt prędkości (1,5× średniej przy
    // smoothstep) wypada ok. 10% ponad progiem. Powrót wolny (0,55 progu), więc sam by nie zadziałał.
    const plans = goals.map(g => {
      const rate = Math.min(RUCH_TWIST_DRAW_MAX, Math.abs(g) * 1.1), go = 600, sweep = rate / 1.5 * go / 1000;
      return { g, sweep: (g > 0 ? 1 : -1) * sweep * _RAD, go, back: Math.max(900, go * 1.1 / 0.55 * 0.9), dur: 200 + go + 300 + Math.max(900, go * 1.1 / 0.55 * 0.9) + 300 };
    });
    const dur = plans.reduce((s, p) => s + p.dur, 0);
    const at = (ms) => {
      if (stop) return { up: [0, 0, 1], tw: plans[0].sweep * 0.6, flash: 0 };
      let t = ((ms % dur) + dur) % dur, gi = 0;
      while (gi < plans.length - 1 && t >= plans[gi].dur) { t -= plans[gi].dur; gi++; }
      const P = plans[gi];
      let a = 0, flash = 0;
      if (t < 200) a = 0;
      else if (t < 200 + P.go) { const u = (t - 200) / P.go; a = _rkSmooth(u) * P.sweep; if (u > 0.4 && u < 0.6) flash = 1; else if (u >= 0.6) flash = Math.max(0, 1 - (u - 0.6) / 0.4); }
      else if (t < 500 + P.go) a = P.sweep;
      else if (t < 500 + P.go + P.back) a = P.sweep * (1 - _rkSmooth((t - 500 - P.go) / P.back));
      return { up: [0, 0, 1], tw: a, flash };
    };
    return { dur, at, still: () => ({ up: [0, 0, 1], tw: plans[0].sweep * 0.6, flash: 0 }), goal: goals[0] };
  }
  if (f.kind === "shake") {
    const A = [0, 5, 8, 12][f.level || 2];
    const dur = 2000;
    const at = (ms) => {
      const t = ((ms % dur) + dur) % dur;
      if (t < 300 || t > 1300) return { up: [0, 0, 1], tw: 0, flash: 0 };
      const u = (t - 300) / 1000, env = Math.sin(Math.PI * u), s = t / 1000;
      const p = A * env * Math.sin(2 * Math.PI * 7 * s), r = A * env * Math.sin(2 * Math.PI * 5.3 * s + 1.1);
      const x = Math.sin(p * _RAD), y = Math.sin(r * _RAD);
      return { up: [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))], tw: 0.4 * A * env * Math.sin(2 * Math.PI * 6.1 * s) * _RAD,
               flash: (u > 0.45 && u < 0.75) ? 1 - Math.abs(u - 0.6) / 0.15 : 0 };
    };
    return { dur, at, still: () => { const x = Math.sin(A * 0.7 * _RAD); return { up: [x, 0, Math.sqrt(1 - x * x)], tw: 0, flash: 0 }; } };
  }
  if (f.kind === "button") {
    const b = f.beh || "once";
    const presses = [];   // [od, do] w ms
    let dur = 1600, fire = [], ringSpan = null, held = null;
    if (b === "multi" || b === "taps") {
      const n = Math.max(1, Math.min(5, f.n || 2)), gap = Math.max(170, Math.min(320, (f.win || 600) / n));
      for (let i = 0; i < n; i++) presses.push([300 + i * gap, 300 + i * gap + 110]);
      fire.push(presses[n - 1][1] + (b === "taps" ? Math.min(450, f.win || 600) * 0.5 : 0));
      dur = fire[0] + 900;
    } else if (b === "dwell") {
      const d = Math.max(200, f.dwell || 500);
      presses.push([300, 300 + d + 250]); ringSpan = [300, 300 + d]; fire.push(300 + d); dur = 300 + d + 250 + 800;
    } else if (b === "hold" || b === "continuous") {
      presses.push([300, 1600]); held = [300, 1600]; fire.push(300); dur = 2300;
    } else if (b === "latch") {
      presses.push([300, 420], [1500, 1620]); fire.push(300, 1500); dur = 2600;
    } else { presses.push([300, 420]); fire.push(300); }
    const at = (ms) => {
      const t = ((ms % dur) + dur) % dur;
      let press = 0;
      presses.forEach(p => { if (t >= p[0] - 60 && t <= p[1] + 60) press = Math.max(press, Math.min(1, (t - (p[0] - 60)) / 60, ((p[1] + 60) - t) / 60)); });
      let flash = 0;
      fire.forEach(x => { if (t >= x) flash = Math.max(flash, 1 - (t - x) / 350); });
      flash = Math.max(0, flash);
      if (b === "continuous" && held && t >= held[0] && t <= held[1]) flash = Math.max(flash, 0.6 * (1 - (((t - held[0]) % (f.every || 100)) / (f.every || 100))));
      const ring = ringSpan ? (t < ringSpan[0] ? 0 : Math.min(1, (t - ringSpan[0]) / (ringSpan[1] - ringSpan[0]))) : null;
      let dots = null;
      if (b === "multi" || b === "taps") dots = [presses.filter(p => t >= p[0]).length, presses.length];
      const on = (b === "latch") ? (t >= 300 && t < 1500) : null;
      return { up: [0, 0, 1], tw: 0, press, flash, ring, dots, held: !!(held && t >= held[0] && t <= held[1]), latch: on };
    };
    return { dur, at, still: () => ({ up: [0, 0, 1], tw: 0, press: 1, flash: 0 }) };
  }
  if (f.kind === "gesture") {
    // Nagranego ruchu nie odtwarzamy (dryf, cudza kalibracja, brak przesunięć): kapsel stoi, opis mówi.
    return { dur: 1000, at: () => ({ up: [0, 0, 1], tw: 0 }), still: () => ({ up: [0, 0, 1], tw: 0 }), still_only: true };
  }
  if (f.kind === "drive") {
    // Sterowanie ruchem: stałe pochylenie, kierunek obiega okrąg — kropka drążka jedzie razem z nim.
    const dur = 3600, D = 22;
    const at = (ms) => {
      const t = ((ms % dur) + dur) % dur, u = t / dur;
      const amt = _rkSmooth(Math.min(1, u * 6)) * (1 - _rkSmooth(Math.max(0, (u - 0.85) / 0.15)));
      return { up: _rkUpTilt(D * amt, -Math.PI / 2 + u * 2 * Math.PI), tw: 0, stick: amt };
    };
    return { dur, at, still: () => ({ up: _rkUpTilt(D, -Math.PI / 2 + 0.7), tw: 0, stick: 1 }) };
  }
  return null;
}
// Na rysunku nie kręcimy szybciej niż czujnik umie zmierzyć (stopklatka „za szybko" i tak nie gra).
const RUCH_TWIST_DRAW_MAX = 260;
