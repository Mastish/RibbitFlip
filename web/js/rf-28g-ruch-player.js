"use strict";
// ==================================================================================================
//  ŚCIĄGA RUCHU — odtwarzacz kart z kapslem 3D (2026-11-26)
//
//  Karty „Jak ruszać kapslem" w oknie importu (rf-28 `rfSafetyModal`) i w opisie zestawu w Bibliotece
//  (rf-28e `rfKasetaCoRobi`). Model i zdania: rf-28f. Tu tylko HTML, rysowanie i harmonogram.
//
//  ⭐ TA SAMA MACIERZ CO PODGLĄD NA ŻYWO. Orientację z choreografii (pion ziemi w układzie kapsla +
//  obrót wokół osi) zamieniamy na kwaternion i macierz dokładnie tak, jak robi to rf-14 w trybie
//  „accel + twist" (`quatFromTo(up,[0,0,1])` · `m_rotAxis([0,0,1], tw)`), a potem `poseViewMatrix`
//  i `poseMirrorX`. Dzięki temu „w lewo" na karcie jest tym samym „w lewo", które człowiek widzi na
//  czujniku, z jego kamerą i jego lustrem.
//
//  WYDAJNOŚĆ. Jedno rysowanie kapsla kosztuje ok. 3,5 ms (rf-14d), więc ruch gra zawsze w JEDNEJ karcie
//  naraz: karty widoczne na ekranie grają po kolei, a najechana albo wskazana klawiszem gra od razu.
//  Pozostałe pokazują stopklatkę rysowaną raz. Jedna pętla rAF na całą stronę; poza ekranem i przy
//  ukrytej karcie przeglądarki nic się nie rysuje. Przy `prefers-reduced-motion` nic nie gra samo,
//  ruch rusza dopiero po kliknięciu.
//
//  Model jeszcze się ściąga albo brak WebGL → `KAPSEL3D.draw` zwraca false: rysujemy wtedy płaski
//  krążek z tą samą nakładką i próbujemy znowu (model wczytuje się raz na całą stronę).
// ==================================================================================================

const RFRUCH = (() => {
  const reg = new Map();
  let seq = 0;
  const S = { cards: new Set(), play: null, t0: 0, pinned: null, raf: 0, cycleAt: 0, io: null };
  const SIZE = 88;
  const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const esc = s => (typeof miEsc === "function") ? miEsc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const col = (n, d) => { try { return (typeof cv === "function" && cv(n)) || d; } catch (e) { return d; } };

  // ---------------------------------------------------------------- HTML
  function cardHtml(f, o) {
    const op = rfRuchOpis(f);
    if (o.jak) op.jak = o.jak;
    const id = "rk" + (++seq);
    if (reg.size > 400) reg.clear();
    reg.set(id, { f: f, klip: rfRuchKlip(f), skin: o.skin || "" });
    const title = String(o.title || f.label || "").trim();
    const stop = (f.note === "unreachable" || f.note === "ceiling");
    return '<div class="rk-card' + (o.off ? ' off' : '') + (stop ? ' stop' : '') + '" data-rk="' + id + '" tabindex="0"' +
      ' aria-label="' + esc((title ? title + ": " : "") + op.jak + (op.akcja ? " → " + op.akcja : "")) + '">' +
      '<canvas class="rk-cv" aria-hidden="true"></canvas>' +
      '<div class="rk-t">' +
        (title ? '<div class="rk-n" data-noi18n>' + esc(title) + '</div>' : '') +
        '<div class="rk-jak" data-noi18n>' + esc(op.jak) + '</div>' +
        (op.akcja ? '<div class="rk-ak" data-noi18n><span class="rk-ar">→</span> ' + esc(op.akcja) + '</div>' : '') +
        (o.off ? '<div class="rk-uw" data-noi18n>' + esc(_rkT("Reguła wyłączona w zestawie, po wczytaniu trzeba ją włączyć.", "This rule is switched off in the setup; switch it on after loading.")) + '</div>' : '') +
        (op.uwaga ? '<div class="rk-uw' + (stop ? ' bad' : '') + '" data-noi18n>' + esc(op.uwaga) + '</div>' : '') +
        (op.wzm ? '<div class="rk-wzm" data-noi18n>' + esc(op.wzm) + '</div>' : '') +
      '</div></div>';
  }
  // Lista kart jednej sekcji (kapsla): dla HTML-a tutaj i dla GIF-a na Discorda (rf-28h), żeby obie
  // ściągi mówiły dokładnie to samo. `sec` = sekcja z `/setup/analyze` (reguły z faktami `ruch`, `motion`).
  function lista(sec) {
    if (!sec || typeof sec !== "object" || typeof rfRuchKlip !== "function") return [];
    const out = [];
    const m = sec.motion;
    const mv = (m && !m.parked && typeof rfMotionText === "function") ? rfMotionText(m) : "";
    if (mv) out.push({ f: { kind: "drive" }, title: _rkT("Sterowanie ruchem", "Motion control"),
      jak: _rkT("Pochylaj kapsel w stronę, w którą ma iść ruch.", "Lean the capsule the way the movement should go."),
      // Dokąd idzie ruch („wciska klawisze kierunku (WSAD)”): GIF (rf-28h) pisze to tam, gdzie inne karty mają klawisz.
      dokad: mv });
    (Array.isArray(sec.rules) ? sec.rules : []).forEach(function (r) {
      if (!r || !rfRuchGra(r.ruch)) return;
      out.push({ f: r.ruch, off: r.enabled === false });
    });
    return out;
  }
  // Sekcja jednego kapsla. `o.gif` = {name, gra, autor, role}: w nagłówku staje przycisk „GIF na Discorda" (rf-28h).
  const gifReg = new Map();
  function sciagaHtml(sec, o) {
    o = o || {};
    const items = lista(sec);
    if (!items.length) return "";
    const cards = items.map(function (it) { return cardHtml(it.f, { skin: o.skin, title: it.title, jak: it.jak, off: it.off }); });
    let gif = "";
    if (o.gif && typeof rfRuchGifPobierz === "function") {
      const gid = "rg" + (++seq);
      if (gifReg.size > 60) gifReg.clear();
      gifReg.set(gid, { name: o.gif.name || "", gra: o.gif.gra || "", autor: o.gif.autor || "",
                        sekcje: [{ role: o.gif.role || "", items: items }], skin: o.skin || "" });
      // Dwa układy (rf-28h): plansza = wszystkie karty na jednym obrazku, slajdy = jeden ruch na slajd
      // w formacie podglądu Discorda, czytelny w miniaturze na czacie.
      const btn = (uk, label, tip) => '<button type="button" class="btn sm rk-gif" data-rkgif="' + gid + '" data-uklad="' + uk + '" data-noi18n title="' +
        esc(tip) + '">' + '<span class="bic bic-discord" aria-hidden="true"></span>' + esc(label) + '</button>';
      gif = '<span class="rk-gifs">' +
        btn("plansza", _rkT("GIF: plansza", "GIF: board"), _rkT("Wszystkie ruchy tego kapsla na jednym animowanym obrazku, do posta na Discordzie", "Every move of this capsule in one animated picture, for a Discord post")) +
        btn("karuzela", _rkT("GIF: slajdy", "GIF: slides"), _rkT("Okładka ze spisem, potem jeden ruch na slajd; czytelne w miniaturze na czacie Discorda", "A contents cover, then one move per slide; readable as a thumbnail in Discord chat")) +
        '</span>';
    }
    return '<div class="rk-sciaga"><div class="rk-h">' + esc(_rkT("Jak ruszać kapslem", "How to move the capsule")) +
      '<span class="rk-hint">' + esc(reduced() ? _rkT("kliknij kartę, żeby zobaczyć ruch", "click a card to see the movement")
                                               : _rkT("najedź na kartę, żeby ją powtórzyć", "hover a card to replay it")) + '</span>' + gif + '</div>' +
      '<div class="rk-grid">' + cards.join("") + '</div></div>';
  }
  // Które reguły sekcji mają kartę (Biblioteka chowa je z listy tekstowej, żeby nie mówić dwa razy).
  function hasCard(r) { return !!(r && rfRuchGra(r.ruch)); }

  // ---------------------------------------------------------------- rysowanie
  function matOf(fr) {
    const up = fr.up || [0, 0, 1];
    let R = poseMatrix(quatFromTo(up, [0, 0, 1]));
    if (fr.tw) R = m_m(R, m_rotAxis([0, 0, 1], fr.tw));
    return R;
  }
  // KAMERA KARTY. Podgląd na żywo patrzy z przodu i z góry (`POSE.camPitch` ≈ 54°), więc pochylenie
  // do przodu i do tyłu idzie tam w głąb ekranu i przy kilkunastu stopniach prawie go nie widać
  // (sprawdzone na zrzucie 26.11). Karta patrzy więc z ukosa: niżej i z obrotem o ~35° wokół pionu,
  // dzięki czemu każdy kierunek pochylenia ma składową w poprzek ekranu. Osie i lustro (`poseMirrorX`)
  // zostają te same co w podglądzie, zmienia się tylko miejsce, z którego patrzymy.
  const CAM_PITCH = 0.62, CAM_YAW = -0.62;
  const _rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  function cardView(R) { return m_m(m_rotX(CAM_PITCH), m_m(POSE_E, m_m(_rotZ(CAM_YAW), R))); }
  function draw(card, fr, live) {
    const d = reg.get(card.getAttribute("data-rk"));
    const c = card._rkCv;
    if (!d || !c) return true;
    return paint(c.getContext("2d"), c.width, c.height, d, fr, live, card.classList.contains("stop"));
  }
  // Rysuje kartę na DOWOLNYM płótnie (karta w panelu albo klatka GIF-a w rf-28h). `d` = {f, klip, skin}.
  // `gif`: w GIF-ie wszystkie karty grają naraz i nikt nie najedzie myszą, więc kąt stoi przy strzałce cały czas.
  function paint(ctx, W, H, d, fr, live, stop, gif) {
    const dpr = W / SIZE;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const f = d.f, k = d.klip;
    const press = fr.press || 0;
    const cx = W / 2, cy = H * 0.55 + 2.5 * dpr * press, scale = W * 0.31 * (1 - 0.06 * press);
    const R = matOf(fr), C = cardView(R), mx = poseMirrorX();
    const Cw = cardView([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    const P = (M, v) => { const p = m_v(M, v); return { x: cx + mx * p[0] * scale, y: cy - p[1] * scale, z: p[2] }; };
    if (stop) ctx.globalAlpha = 0.5;
    let ok = (typeof KAPSEL3D !== "undefined") && KAPSEL3D.draw(ctx, cx, cy, scale, C, mx, d.skin);
    if (!ok) {   // zastępnik: obrys krążka i znacznik przodu (+X)
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) { const a = i / 32 * 2 * Math.PI, p = P(C, [Math.cos(a), Math.sin(a), 0.15]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
      ctx.fillStyle = col("--panel2", "#eee"); ctx.fill(); ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = col("--dim", "#888"); ctx.stroke();
      const fr0 = P(C, [0.7, 0, 0.15]); ctx.beginPath(); ctx.arc(fr0.x, fr0.y, 2.5 * dpr, 0, 2 * Math.PI); ctx.fillStyle = col("--ink", "#333"); ctx.fill();
    }
    ctx.globalAlpha = 1;
    overlay(ctx, d, fr, { W, H, cx, cy, scale, dpr, mx, Cw, P, live, stop, gif: !!gif });
    return ok;
  }
  function arrowHead(ctx, a, b, sz) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - sz * Math.cos(ang - 0.5), b.y - sz * Math.sin(ang - 0.5));
    ctx.lineTo(b.x - sz * Math.cos(ang + 0.5), b.y - sz * Math.sin(ang + 0.5));
    ctx.closePath(); ctx.fill();
  }
  function axisTip(up) { const R = poseMatrix(quatFromTo(up, [0, 0, 1])); return [R[2], R[5], R[8]]; }
  function slerpV(a, b, t) {
    const v = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n];
  }
  const AXCOL = { pitch: ["--ax", "#d9534f"], roll: ["--ay", "#4f9d2d"], tilt: ["--az", "#3b7dd8"], twist: ["--gx", "#c58a00"] };
  function overlay(ctx, d, fr, g) {
    const f = d.f, k = d.klip, dpr = g.dpr;
    const ac = f.kind === "drive" ? col("--ink", "#333") : col.apply(null, AXCOL[f.axis] || ["--pink", "#d6336c"]);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // Kierunek pochylenia: piktogram „przechyl w tę stronę" — łuk nad kapslem, który schodzi w stronę,
    // w którą kapsel się pochyla. Kierunek z RZUTU (czubek osi kapsla w spoczynku → u celu), więc
    // zgadza się z kamerą karty i z lustrem; długość stała, bo kąt mówi sam kapsel i liczba przy strzałce.
    if ((f.kind === "lean" || (f.kind === "tilt" && Math.abs(k.goal) >= 140)) && k && k.ang) {
      const goals = (f.goals && f.goals.length) ? f.goals : [0];
      goals.forEach(function (gv) {
        const up = (f.kind === "lean") ? _rkUpLean(f.axis, k.ang(gv)) : _rkUpTilt(Math.abs(k.ang(gv)), Math.PI / 2);
        // Łuk w 3D: po kuli o promieniu ~1,4 od pionu w stronę, w którą schyla się czubek osi kapsla,
        // aż prawie do poziomu. Rzut przez kamerę karty pokazuje głębię: „do przodu" ucieka w głąb,
        // „w prawo" idzie do patrzącego — dwa kierunki nie zlewają się w jedną strzałkę w prawo.
        const tip = axisTip(up); let hx = tip[0], hy = tip[1]; const hn = Math.hypot(hx, hy) || 1; hx /= hn; hy /= hn;
        const rr = 1.38, pts = [];
        for (let i = 0; i <= 16; i++) { const th = (8 + i / 16 * 70) * _RAD; pts.push(g.P(g.Cw, [hx * Math.sin(th) * rr, hy * Math.sin(th) * rr, Math.cos(th) * rr * 0.92])); }
        ctx.strokeStyle = ac; ctx.fillStyle = ac; ctx.lineWidth = 2.4 * dpr; ctx.globalAlpha = (g.live && !g.gif) ? 0.6 : 1;
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
        arrowHead(ctx, pts[pts.length - 3], pts[pts.length - 1], 6.5 * dpr);
        if ((!g.live || g.gif) && f.kind === "lean") {
          const m = pts[6], dx = m.x - g.cx, dy = m.y - g.cy, n = Math.hypot(dx, dy) || 1;
          ctx.globalAlpha = 1; ctx.font = "700 " + (10 * dpr) + "px " + (col("--mono", "monospace"));
          ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = col("--ink", "#222");
          ctx.fillText(_rkDeg(gv) + "°", Math.max(11 * dpr, Math.min(g.W - 11 * dpr, m.x + dx / n * 11 * dpr)), Math.max(7 * dpr, Math.min(g.H - 7 * dpr, m.y + dy / n * 9 * dpr)));
        }
      });
      ctx.globalAlpha = 1;
    }
    // „W dowolną stronę": przerywany okrąg czubka osi na kącie progu.
    if (f.kind === "tilt" && Math.abs(k.goal) < 140) {
      const th = Math.abs(f.goals[0]) * _RAD, rr = 1.42;
      ctx.setLineDash([3 * dpr, 3 * dpr]); ctx.strokeStyle = ac; ctx.lineWidth = 1.8 * dpr; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * Math.PI, p = g.P(g.Cw, [Math.sin(th) * Math.cos(a) * rr, Math.sin(th) * Math.sin(a) * rr, Math.cos(th) * rr]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
      ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // Obrót: łuk dookoła kapsla ze strzałką w stronę obrotu (twist > 0 = przeciwnie do zegara z góry = w lewo).
    if (f.kind === "twist") {
      (f.goals && f.goals.length ? f.goals : [1]).forEach(function (gv, gi) {
        const sgn = gv > 0 ? 1 : -1, rr = 1.3, z = 0.12, a0 = (gi ? 90 : -90) * _RAD - sgn * 55 * _RAD;
        const pts = [];
        for (let i = 0; i <= 18; i++) { const a = a0 + sgn * (i / 18) * 110 * _RAD; pts.push(g.P(g.Cw, [Math.cos(a) * rr, Math.sin(a) * rr, z])); }
        ctx.strokeStyle = ac; ctx.fillStyle = ac; ctx.lineWidth = 2.2 * dpr; ctx.globalAlpha = 0.9;
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
        arrowHead(ctx, pts[pts.length - 2], pts[pts.length - 1], 6 * dpr);
      });
      ctx.globalAlpha = 1;
    }
    // Potrząśnięcie: zygzaki po bokach (umowne, patrz rf-28f).
    if (f.kind === "shake") {
      ctx.strokeStyle = col("--gz", "#7a5cc8"); ctx.lineWidth = 1.8 * dpr;
      [-1, 1].forEach(function (s) {
        const x0 = g.cx + s * g.scale * 1.32;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) { const y = g.cy - g.scale * 0.5 + i * g.scale * 0.25, x = x0 + (i % 2 ? s * 4 * dpr : 0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      });
    }
    // Przycisk: strzałka w dół nad kapslem, przy wciśnięciu przysiada razem z nim.
    if (f.kind === "button") {
      const y = g.cy - g.scale * 1.18 + (fr.press || 0) * 3 * dpr;
      ctx.strokeStyle = col("--pink", "#d6336c"); ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath(); ctx.moveTo(g.cx, y - 9 * dpr); ctx.lineTo(g.cx, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g.cx - 5 * dpr, y - 4 * dpr); ctx.lineTo(g.cx, y + 1 * dpr); ctx.lineTo(g.cx + 5 * dpr, y - 4 * dpr); ctx.stroke();
      if (fr.latch != null) {
        const x = g.W - 15 * dpr, yy = g.H - 9 * dpr;
        ctx.fillStyle = fr.latch ? col("--ok", "#4f9d2d") : col("--line", "#ccc");
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 9 * dpr, yy - 4 * dpr, 18 * dpr, 8 * dpr, 4 * dpr) : ctx.rect(x - 9 * dpr, yy - 4 * dpr, 18 * dpr, 8 * dpr); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + (fr.latch ? 5 : -5) * dpr, yy, 3 * dpr, 0, 2 * Math.PI); ctx.fill();
      }
    }
    if (f.kind === "gesture") {
      ctx.font = (18 * dpr) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✋", g.W - 14 * dpr, 14 * dpr);
    }
    // Sterowanie ruchem: mały drążek, którego kropka idzie w stronę pochylenia.
    if (f.kind === "drive") {
      const x = g.W - 14 * dpr, y = g.H - 14 * dpr, r = 10 * dpr;
      ctx.strokeStyle = col("--dim", "#888"); ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
      const tip = axisTip(fr.up || [0, 0, 1]), a = g.P(g.Cw, [0, 0, 1]), b = g.P(g.Cw, tip);
      const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy);
      const amt = Math.min(1, fr.stick == null ? 1 : fr.stick);
      const ox = n > 0.5 ? dx / n * r * 0.7 * amt : 0, oy = n > 0.5 ? dy / n * r * 0.7 * amt : 0;
      ctx.fillStyle = col("--pink", "#d6336c"); ctx.beginPath(); ctx.arc(x + ox, y + oy, 3.5 * dpr, 0, 2 * Math.PI); ctx.fill();
    }
    // Zachowanie: błysk akcji, pierścień „przytrzymaj chwilę", kropki „N razy", pasek „trzymane".
    if (fr.flash > 0) {
      ctx.strokeStyle = col("--ok", "#4f9d2d"); ctx.lineWidth = 3 * dpr; ctx.globalAlpha = Math.min(1, fr.flash);
      ctx.beginPath(); ctx.arc(g.cx, g.cy, g.scale * (1.12 + 0.12 * (1 - fr.flash)), 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (fr.ring != null || (!g.live && f.beh === "dwell")) {
      const x = 13 * dpr, y = g.H - 13 * dpr, r = 8 * dpr, v = fr.ring == null ? 1 : fr.ring;
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = col("--line", "#ddd"); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = v >= 1 ? col("--ok", "#4f9d2d") : col("--amber", "#e0a000");
      ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * v); ctx.stroke();
    }
    const nn = (f.beh === "multi" || f.beh === "taps") ? Math.max(1, Math.min(5, f.n || 2)) : 0;
    if (nn) {
      const lit = fr.dots ? fr.dots[0] : (g.live ? 0 : nn);
      for (let i = 0; i < nn; i++) {
        ctx.fillStyle = i < lit ? col("--ok", "#4f9d2d") : col("--line", "#ccc");
        ctx.beginPath(); ctx.arc(g.cx + (i - (nn - 1) / 2) * 9 * dpr, g.H - 6 * dpr, 3 * dpr, 0, 2 * Math.PI); ctx.fill();
      }
    }
    if ((f.beh === "hold" || f.beh === "continuous") && f.kind !== "drive" && (fr.held || !g.live)) {
      ctx.fillStyle = col("--ok", "#4f9d2d");
      ctx.fillRect(g.cx - 12 * dpr, g.H - 7 * dpr, 24 * dpr, 4 * dpr);
    }
  }

  // ---------------------------------------------------------------- harmonogram
  function frameNow() { return (typeof performance !== "undefined" ? performance.now() : Date.now()); }
  function kick() { if (!S.raf) S.raf = requestAnimationFrame(tick); }
  function stopPlay() {
    const c = S.play; S.play = null;
    if (c) { c.classList.remove("on"); c._rkDrawn = false; }
  }
  function startPlay(card) {
    if (S.play === card) return;
    stopPlay();
    const d = reg.get(card.getAttribute("data-rk"));
    if (!d || !d.klip || d.klip.still_only || card.classList.contains("stop")) return;
    S.play = card; S.t0 = frameNow(); card.classList.add("on");
    kick();
  }
  function nextAuto(now) {
    if (reduced() || S.pinned) return;
    const vis = Array.from(S.cards).filter(c => c._rkVis && c.isConnected && !c.classList.contains("stop") && (reg.get(c.getAttribute("data-rk")) || {}).klip && !(reg.get(c.getAttribute("data-rk")).klip.still_only));
    if (!vis.length) { stopPlay(); return; }
    vis.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
    const i = S.play ? vis.indexOf(S.play) : -1;
    startPlay(vis[(i + 1) % vis.length]);
    const d = reg.get(S.play && S.play.getAttribute("data-rk"));
    S.cycleAt = now + Math.max(2600, d && d.klip ? d.klip.dur * (d.klip.dur < 1800 ? 2 : 1) : 2600);
  }
  function tick(now) {
    S.raf = 0;
    if (document.hidden) { setTimeout(kick, 500); return; }
    let pending = false;
    for (const c of Array.from(S.cards)) {
      if (!c.isConnected) { S.cards.delete(c); if (S.play === c) stopPlay(); if (S.pinned === c) S.pinned = null; continue; }
      if (c === S.play || c._rkDrawn || !c._rkVis) continue;
      if ((c._rkTry || 0) > 0 && now - (c._rkLast || 0) < 250) { pending = true; continue; }
      const d = reg.get(c.getAttribute("data-rk"));
      if (!d || !d.klip) { c._rkDrawn = true; continue; }
      const ok = draw(c, d.klip.still(), false);
      c._rkLast = now; c._rkTry = (c._rkTry || 0) + 1;
      c._rkDrawn = ok || c._rkTry > 40;   // brak WebGL: zostaje zastępnik
      if (!c._rkDrawn) pending = true;
    }
    if (S.play) {
      const d = reg.get(S.play.getAttribute("data-rk"));
      if (d && d.klip) { const t = now - S.t0; draw(S.play, d.klip.at(t, Math.floor(t / d.klip.dur)), true); }
    }
    if (!S.pinned && !reduced() && (!S.play || now >= S.cycleAt)) nextAuto(now);
    if (S.play || pending) kick();
  }
  function mount(root) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!S.io && typeof IntersectionObserver === "function")
      S.io = new IntersectionObserver(es => { es.forEach(e => { e.target._rkVis = e.isIntersecting; }); kick(); }, { threshold: 0.4 });
    root.querySelectorAll("button.rk-gif").forEach(function (b) {
      if (b._rkGif) return;
      b._rkGif = true;
      b.addEventListener("click", function () { const e = gifReg.get(b.getAttribute("data-rkgif")); if (e) rfRuchGifPobierz(e, b, b.getAttribute("data-uklad") || "plansza"); });
    });
    root.querySelectorAll(".rk-card").forEach(function (card) {
      if (card._rkCv) return;
      const c = card.querySelector("canvas.rk-cv");
      if (!c) return;
      c.width = c.height = Math.round(SIZE * dpr);
      card._rkCv = c; card._rkVis = !S.io;
      S.cards.add(card);
      if (S.io) S.io.observe(card);
      const pin = () => { S.pinned = card; startPlay(card); };
      const unpin = () => { if (S.pinned === card) { S.pinned = null; S.cycleAt = 0; if (reduced()) stopPlay(); kick(); } };
      card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !reduced()) pin(); });
      card.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") unpin(); });
      card.addEventListener("focus", pin);
      card.addEventListener("blur", unpin);
      card.addEventListener("click", function () { if (S.play === card && S.pinned === card && reduced()) { S.pinned = null; stopPlay(); kick(); } else pin(); });
    });
    kick();
  }
  return { sciagaHtml, mount, hasCard, lista, paint, SIZE };
})();

// Wejścia dla okna importu i Biblioteki.
function rfRuchSciagaHtml(sec, opts) { return RFRUCH.sciagaHtml(sec, opts); }
function rfRuchMount(root) { RFRUCH.mount(root); }
function rfRuchMaKarte(r) { return RFRUCH.hasCard(r); }
// Skin do kart: zestaw na jeden kapsel trafi do kapsla, który człowiek ma teraz przed sobą, więc
// karta pokazuje ten kapsel. Paczka na kilka kapsli rozdziela role dopiero po decyzji: model klasyczny.
function rfRuchSkin(bundle) {
  if (bundle) return "";
  try { return (typeof kapselSkinOf === "function" && typeof kapselViewDev === "function") ? (kapselSkinOf(kapselViewDev()) || "") : ""; }
  catch (e) { return ""; }
}
