"use strict";
// ==================================================================================================
//  ŚCIĄGA RUCHU W NAKŁADCE (2026-11-29)
//
//  Okno nakładki może pokazywać „Jak ruszać kapslem" swojego kapsla (blok „sciaga", rf-41). Pokazuje
//  GOTOWY GIF jako zwykły obrazek, bez modelu 3D, żeby w trakcie gry nie obciążać komputera. GIF składa
//  PANEL tym samym koderem co GIF na Discorda (rf-28h) i odkłada go na serwer (`POST /overlay/sciaga`).
//
//  KIEDY SKŁADA: gdy okno ma blok włączony, a GIF-a nie ma albo powstał z innej treści. Treść = zestaw
//  kapsla z `/setup` przepuszczony przez `/setup/analyze` (te same karty co w Bibliotece) + układ + język
//  + numer wyglądu `RFGIF.WYGLAD` (po zmianie rysowania w rf-28h zapisane GIF-y składają się od nowa).
//  Klucz tej treści leży na serwerze obok GIF-a, więc zmiana zestawu albo układu daje nowy GIF, a samo
//  otwarcie panelu nic nie składa. Sprawdzenie co 30 s przy widocznym panelu i chwilę po każdej zmianie
//  w edytorze okna; „Odśwież" w edytorze składa od nowa bez pytania o klucz.
// ==================================================================================================

const RFSCIAGA_OVL = (() => {
  const LIMIT = 1350000;            // surowy GIF; base64 musi wejść pod 2 MB ciała POST-a (serwer)
  const stan = new Map();           // "dev|uklad" → {st: "busy"|"ok"|"err"|"none", pct, ts, bytes}
  let biegnie = false, czekaTimer = 0;
  const post = (u, b) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json());
  const ukladOf = cfg => (cfg && cfg.sciagaUklad === "karuzela") ? "karuzela" : "plansza";
  // Krótki skrót treści (FNV-1a, 2 × 32 bity): do porównania, nie do bezpieczeństwa.
  function skrot(t) {
    let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); }
    return (a >>> 0).toString(16) + (b >>> 0).toString(16);
  }
  function kolorKapsla(dev) {
    try { const D = state.devices[dev], c = D && D.meta && D.meta.color; return /^#[0-9a-fA-F]{6}$/.test(c || "") ? c : ""; } catch (e) { return ""; }
  }
  // Źródło GIF-a dla jednego kapsla: jego bieżący zestaw, w tym samym kształcie co w kreatorze posta (rf-39f).
  async function zrodlo(dev) {
    const env = await fetch("/setup?dev=" + encodeURIComponent(dev)).then(r => r.json());
    const cfg = (env && env.config && typeof env.config === "object") ? env.config : {};
    const a = await post("/setup/analyze?dev=" + encodeURIComponent(dev), { config: cfg, envelope: env });
    const items = (typeof RFRUCH !== "undefined" && RFRUCH.lista) ? RFRUCH.lista({ motion: a.motion, rules: a.rules }) : [];
    const kol = kolorKapsla(dev);
    return {
      name: (env && env.name) || "", gra: (env && env.forApp) || "", autor: (env && env.author) || "",
      skin: (typeof kapselSkinOf === "function" ? kapselSkinOf(dev) : "") || "",
      wymaga: (Array.isArray(a.requires) ? a.requires : []).map(r => r && r.key).filter(Boolean),
      sekcje: [{ role: "", kolor: kol || undefined, items }],
    };
  }
  function ustaw(dev, uklad, s) { stan.set(dev + "|" + uklad, Object.assign(stan.get(dev + "|" + uklad) || {}, s)); malujStan(); }
  // Jeden kapsel, jeden układ. `force` = bez porównania klucza (przycisk „Odśwież").
  const wToku = new Set();          // "dev|uklad" składane teraz: drugie wywołanie czeka na pierwsze, nie składa drugi raz
  async function zapewnij(dev, uklad, force) {
    if (typeof RFGIF === "undefined" || wToku.has(dev + "|" + uklad)) return;
    wToku.add(dev + "|" + uklad);
    try { await _zapewnij(dev, uklad, force); } finally { wToku.delete(dev + "|" + uklad); }
  }
  async function _zapewnij(dev, uklad, force) {
    const e = await zrodlo(dev);
    if (!e.sekcje[0].items.length) { ustaw(dev, uklad, { st: "none" }); return; }
    const key = skrot((RFGIF.WYGLAD || 1) + "|" + (typeof _lang !== "undefined" ? _lang : "") + "|" + uklad + "|" + JSON.stringify(e));
    const info = await fetch("/overlay/sciaga?dev=" + encodeURIComponent(dev) + "&uklad=" + uklad).then(r => r.json()).catch(() => ({}));
    if (!force && info && info.have && info.key === key) { ustaw(dev, uklad, { st: "ok", ts: info.ts, bytes: info.bytes }); return; }
    ustaw(dev, uklad, { st: "busy", pct: 0 });
    try {
      const r = await RFGIF.zrob(e, v => ustaw(dev, uklad, { st: "busy", pct: v }), { uklad, limit: LIMIT });
      const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || "")); fr.onerror = rej; fr.readAsDataURL(r.blob); });
      const j = await post("/overlay/sciaga", { dev, uklad, gif: data, key, w: r.w, h: r.h });
      if (!j || !j.ok || !j.have) throw new Error((j && j.error) || "zapis");
      ustaw(dev, uklad, { st: "ok", ts: j.ts, bytes: j.bytes });
    } catch (er) {
      ustaw(dev, uklad, { st: "err" });
    }
  }
  // Wszystkie okna z włączonym blokiem. Po kolei: kapsel 3D rysuje się na jednym kontekście WebGL.
  async function sprawdz() {
    if (biegnie || document.hidden) return;
    biegnie = true;
    try {
      const st = await fetch("/overlay").then(r => r.json());
      const wins = st && st.windows ? Object.values(st.windows) : [];
      const zrobione = new Set();
      for (const w of wins) {
        const c = w && w.config;
        if (!c || !c.show || !c.show.sciaga || !w.dev) continue;
        const k = w.dev + "|" + ukladOf(c);
        if (zrobione.has(k)) continue;
        zrobione.add(k);
        await zapewnij(w.dev, ukladOf(c), false);
      }
    } catch (e) { /* następna próba za 30 s */ }
    biegnie = false;
  }
  function wkrotce(ms) { clearTimeout(czekaTimer); czekaTimer = setTimeout(sprawdz, ms || 1500); }

  // Edytor okna (rf-41c): wiersz stanu pod przyciskami bloku.
  function malujStan() {
    const el = document.querySelector(".ovm-sciaga-stan");
    if (!el || typeof _ovmCur !== "function") return;
    const w = _ovmCur(); if (!w) return;
    const s = stan.get(w.dev + "|" + ukladOf(w.cfg)) || {};
    const T = (pl, en) => (typeof _gl === "function") ? _gl(pl, en) : pl;
    el.textContent = s.st === "busy" ? T("Składam ściągę… ", "Making the cheat sheet… ") + Math.round((s.pct || 0) * 100) + "%"
      : s.st === "ok" ? T("Ściąga gotowa", "Cheat sheet ready") + (s.bytes ? " (" + RFGIF.mb(s.bytes) + ")" : "") + "."
      : s.st === "err" ? T("Nie udało się złożyć ściągi. Spróbuj „Odśwież”.", "Could not make the cheat sheet. Try “Refresh”.")
      : s.st === "none" ? T("Ten zestaw nie ma ruchów do pokazania na ściądze.", "This setup has no moves to show on the cheat sheet.")
      : (w.cfg && w.cfg.show && w.cfg.show.sciaga) ? T("Sprawdzam ściągę…", "Checking the cheat sheet…") : "";
  }
  document.addEventListener("click", function (ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest(".ovm-sciaga-uk, .ovm-sciaga-odswiez") : null;
    if (!t || typeof _ovmCur !== "function") return;
    const w = _ovmCur(); if (!w) return;
    if (t.classList.contains("ovm-sciaga-uk")) {
      const u = t.dataset.uklad === "karuzela" ? "karuzela" : "plansza";
      if (typeof ovmSend === "function") ovmSend(w.wid, { sciagaUklad: u }, true);
      wkrotce(800);
    } else {
      zapewnij(w.dev, ukladOf(w.cfg), true);
    }
  });
  // Każda zmiana w edytorze okna (np. włączenie bloku) → sprawdzenie chwilę później.
  document.addEventListener("change", function (ev) { if (ev.target && ev.target.closest && ev.target.closest("[class*='ovm']")) wkrotce(1500); });
  // Tylko w panelu: okno nakładki ładuje tę samą stronę, ale samo niczego nie składa.
  if (!/[?&]overlay=1/.test(location.search)) {
    setTimeout(sprawdz, 6000);
    setInterval(sprawdz, 30000);
  }
  return { sprawdz, zapewnij, malujStan };
})();

function rfSciagaOvlStan() { RFSCIAGA_OVL.malujStan(); }
