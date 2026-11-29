"use strict";
// ==================================================================================================
//  ŚCIĄGA RUCHU JAKO GIF NA DISCORDA (2026-11-26)
//
//  Ta sama ściąga co karty „Jak ruszać kapslem" (rf-28g), złożona w jeden animowany GIF, który da się
//  wrzucić do posta na #zestawy obok pliku .json. Robi go SAMA APLIKACJA, w przeglądarce panelu:
//  karty, zdania i kapsel 3D z rf-28f/rf-28g, koder GIF poniżej. Bez bibliotek, bez sieci, bez serwera.
//
//  Skąd: przycisk „GIF na Discorda" w nagłówku ściągi w Bibliotece (jeden kapsel) i kreator posta
//  (rf-39f), który robi GIF sam, gdy człowiek dojdzie do podglądu (paczka = wszystkie kapsle, każdy
//  pod swoją rolą).
//
//  JAK WYGLĄDA (2026-11-29): dwa układy, opisane przy `UKLADY` niżej. „Plansza" to siatka kart jak
//  w panelu, w której gra jedna karta po kolei; „karuzela" to slajdy 640×360 z okładką i jednym ruchem
//  na slajd. Oba mają klawisz w ramce, kolor kapsla dla każdej ręki i pasek „Zanim zaczniesz".
//  Tego samego kodera używa blok „Ściąga ruchu" w nakładce (rf-28i): panel składa GIF raz, serwer go
//  trzyma, a okno nakładki pokazuje go jak zwykły obrazek, bez modelu 3D.
//
//  ROZMIAR: każda klatka po pierwszej niesie tylko prostokąt, który się zmienił, a piksele bez zmian są
//  przezroczyste, więc rysunek tekstu idzie raz. Paleta to 255 kolorów wspólnych dla całego GIF-a
//  (podział mediany), bez ditheringu: dithering migotałby między klatkami i psuł kompresję. Gdy plik
//  wyjdzie ponad limit (10 MB Discorda bez Nitro według stanu znanego przy pisaniu, mniej dla nakładki),
//  koder bierze co drugą, a potem co czwartą klatkę.
// ==================================================================================================

const RFGIF = (() => {
  // ------------------------------------------------------------------ bajty
  function Bajty() {
    let buf = new Uint8Array(1 << 20), n = 0;
    const need = k => {
      if (n + k <= buf.length) return;
      let m = buf.length * 2; while (m < n + k) m *= 2;
      const nb = new Uint8Array(m); nb.set(buf.subarray(0, n)); buf = nb;
    };
    return {
      b(x) { need(1); buf[n++] = x & 255; },
      w(x) { need(2); buf[n++] = x & 255; buf[n++] = (x >> 8) & 255; },
      s(t) { need(t.length); for (let i = 0; i < t.length; i++) buf[n++] = t.charCodeAt(i) & 255; },
      a(arr, off, len) { need(len); buf.set(arr.subarray(off, off + len), n); n += len; },
      get n() { return n; },
      out() { return buf.slice(0, n); },
    };
  }

  // ------------------------------------------------------------------ LZW
  // Klasyczny kompresor GIF (tablica mieszająca 5003, kody do 12 bitów, kod czyszczenia po
  // zapełnieniu słownika), ten sam układ co w każdym koderze GIF od czasów Netscape.
  const BITS = 12, HSIZE = 5003;
  const MASKS = [0, 1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095, 8191, 16383, 32767, 65535];
  const htab = new Int32Array(HSIZE), codetab = new Int32Array(HSIZE), accum = new Uint8Array(256);
  function lzw(px, out) {
    const initBits = 9, ClearCode = 256, EOFCode = 257;
    out.b(8);
    let nBits = initBits, maxcode = (1 << nBits) - 1, clearFlg = false;
    let freeEnt = ClearCode + 2, aCount = 0, curAccum = 0, curBits = 0;
    const flushChar = () => { if (aCount > 0) { out.b(aCount); out.a(accum, 0, aCount); aCount = 0; } };
    const charOut = c => { accum[aCount++] = c; if (aCount >= 254) flushChar(); };
    const output = code => {
      curAccum &= MASKS[curBits];
      curAccum = curBits > 0 ? (curAccum | (code << curBits)) : code;
      curBits += nBits;
      while (curBits >= 8) { charOut(curAccum & 255); curAccum >>= 8; curBits -= 8; }
      if (freeEnt > maxcode || clearFlg) {
        if (clearFlg) { nBits = initBits; maxcode = (1 << nBits) - 1; clearFlg = false; }
        else { ++nBits; maxcode = nBits === BITS ? (1 << BITS) : (1 << nBits) - 1; }
      }
      if (code === EOFCode) {
        while (curBits > 0) { charOut(curAccum & 255); curAccum >>= 8; curBits -= 8; }
        flushChar();
      }
    };
    let hshift = 0; for (let fc = HSIZE; fc < 65536; fc *= 2) ++hshift; hshift = 8 - hshift;
    htab.fill(-1);
    output(ClearCode);
    let ent = px[0];
    outer: for (let p = 1; p < px.length; p++) {
      const c = px[p];
      const fcode = (c << BITS) + ent;
      let i = (c << hshift) ^ ent;
      if (htab[i] === fcode) { ent = codetab[i]; continue; }
      if (htab[i] >= 0) {
        const disp = i === 0 ? 1 : HSIZE - i;
        do {
          if ((i -= disp) < 0) i += HSIZE;
          if (htab[i] === fcode) { ent = codetab[i]; continue outer; }
        } while (htab[i] >= 0);
      }
      output(ent); ent = c;
      if (freeEnt < (1 << BITS)) { codetab[i] = freeEnt++; htab[i] = fcode; }
      else { htab.fill(-1); freeEnt = ClearCode + 2; clearFlg = true; output(ClearCode); }
    }
    output(ent); output(EOFCode);
    out.b(0);
  }

  // ------------------------------------------------------------------ paleta
  // Histogram na 15 bitach (5 na kanał) z sumami prawdziwych kolorów, potem podział mediany na 255
  // pudełek. Indeks 255 zostaje na przezroczystość, więc żaden piksel obrazu go nie dostanie.
  function Hist() {
    const cnt = new Float64Array(32768), sr = new Float64Array(32768), sg = new Float64Array(32768), sb = new Float64Array(32768);
    return {
      cnt, sr, sg, sb,
      add(d) {
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2], k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
          cnt[k]++; sr[k] += r; sg[k] += g; sb[k] += b;
        }
      },
    };
  }
  const _ch = (k, c) => c === 0 ? (k >> 10) & 31 : c === 1 ? (k >> 5) & 31 : k & 31;
  function pudlo(ks, h) {
    const lo = [31, 31, 31], hi = [0, 0, 0]; let n = 0;
    for (let j = 0; j < ks.length; j++) {
      const k = ks[j]; n += h.cnt[k];
      for (let c = 0; c < 3; c++) { const v = _ch(k, c); if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    }
    const rg = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const c = rg[0] >= rg[1] && rg[0] >= rg[2] ? 0 : rg[1] >= rg[2] ? 1 : 2;
    return { ks, n, c, range: rg[c] };
  }
  function paleta(h) {
    const keys = [];
    for (let k = 0; k < 32768; k++) if (h.cnt[k]) keys.push(k);
    const boxes = [pudlo(keys, h)];
    while (boxes.length < 255) {
      let bi = -1, best = 0;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.ks.length < 2 || !b.range) continue;
        const sc = b.range * Math.sqrt(b.n);   // pierwiastek: drobne akcenty (strzałki, kropki) też dostają kolor
        if (sc > best) { best = sc; bi = i; }
      }
      if (bi < 0) break;
      const b = boxes[bi], c = b.c;
      const ks = b.ks.slice().sort((x, y) => _ch(x, c) - _ch(y, c));
      let acc = 0, cut = 1;
      for (let j = 0; j < ks.length; j++) { acc += h.cnt[ks[j]]; if (acc >= b.n / 2) { cut = j + 1; break; } }
      cut = Math.max(1, Math.min(ks.length - 1, cut));
      boxes.splice(bi, 1, pudlo(ks.slice(0, cut), h), pudlo(ks.slice(cut), h));
    }
    const pal = new Uint8Array(256 * 3);
    boxes.forEach(function (b, i) {
      let r = 0, g = 0, bl = 0, n = 0;
      b.ks.forEach(function (k) { r += h.sr[k]; g += h.sg[k]; bl += h.sb[k]; n += h.cnt[k]; });
      n = n || 1;
      pal[i * 3] = Math.round(r / n); pal[i * 3 + 1] = Math.round(g / n); pal[i * 3 + 2] = Math.round(bl / n);
    });
    const N = boxes.length;
    const lut = new Int16Array(32768).fill(-1);
    const idx = k => {
      let v = lut[k];
      if (v >= 0) return v;
      const n = h.cnt[k];
      const r = n ? h.sr[k] / n : ((k >> 10) << 3) + 4, g = n ? h.sg[k] / n : (((k >> 5) & 31) << 3) + 4, b = n ? h.sb[k] / n : ((k & 31) << 3) + 4;
      let bd = 1e12;
      for (let i = 0; i < N; i++) {
        const dr = pal[i * 3] - r, dg = pal[i * 3 + 1] - g, db = pal[i * 3 + 2] - b, d = dr * dr * 2 + dg * dg * 3 + db * db;
        if (d < bd) { bd = d; v = i; }
      }
      lut[k] = v;
      return v;
    };
    return { pal, idx };
  }
  const _key = (d, i) => ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);


  // ------------------------------------------------------------------ wspólne
  // DWA UKŁADY (2026-11-29):
  //  • „plansza" — wszystkie karty naraz, jak w panelu. Gra JEDNA karta po kolei (ramka w kolorze
  //    kapsla), reszta stoi w spoczynku: przy dziewięciu kartach ruszających się naraz oko nie wie,
  //    gdzie patrzeć. Do nakładki i do posta, gdy ktoś chce całość na jednym obrazku.
  //  • „karuzela" — 640×360, czyli format podglądu Discorda: okładka ze spisem całego zestawu, potem
  //    jeden ruch na slajd z dużym kapslem i klawiszem w ramce. Czytelna w miniaturze na czacie.
  // Pierwsza klatka obu układów jest pełną ściągą: kto ma wyłączone odtwarzanie GIF-ów, widzi tylko ją.
  const UKLADY = ["plansza", "karuzela"];
  const CV = 96, CW = 300, GAP = 8, M = 16, LOGO_H = 30, MAX_KART = 24;
  const DELAY_PL = 7, DELAY_KA = 8;   // setne sekundy
  // Kolory kapsli w kolejności sekcji: lewa i prawa ręka mają się różnić na pierwszy rzut oka.
  const KOLORY = ["#e8578f", "#2fa59a", "#d99a1e", "#7b61c9"];
  // Stopka: skąd wziąć aplikację i ten zestaw. Tekst, nie odnośnik (GIF nie ma linków), więc krótko,
  // bez https://. `git grep "Mastish/RibbitFlip"` znajduje i tę kopię adresu.
  const STRONA = "mastish.github.io/RibbitFlip", REPO = "github.com/Mastish/RibbitFlip";
  const LIMIT = 9.5 * 1024 * 1024;
  const FB = "'Nunito', sans-serif", FH = "'Baloo 2', 'Nunito', sans-serif";
  const col = (n, d) => { try { return (typeof cv === "function" && cv(n)) || d; } catch (e) { return d; } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function czcionki() {
    if (!document.fonts || !document.fonts.load) return;
    const prob = "Aaąćęłńóśźż→°⌨×";
    try {
      await Promise.all(["800 14px " + FB, "700 13px " + FB, "600 13px " + FB, "800 10.5px " + FB, "800 24px " + FH, "800 30px " + FH]
        .map(f => document.fonts.load(f, prob)));
    } catch (e) { }
  }
  // Napis-logo z paska aplikacji (filcowe litery „RIBBIT" + różowe „FLIP"), ten sam plik co `--ic-wordmark`.
  function logo() {
    return new Promise(function (res) {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => res(null);
      im.src = "/web/assets/icons/wordmark.png";
      setTimeout(() => res(null), 3000);
    });
  }
  // Model kapsla ściąga się raz na stronę; zanim GIF ruszy, czekamy aż da się go narysować.
  async function model(skin) {
    if (typeof KAPSEL3D === "undefined") return false;
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const x = c.getContext("2d");
    for (let i = 0; i < 40; i++) {
      try { if (KAPSEL3D.draw(x, 16, 16, 10, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, skin || "")) return true; } catch (e) { }
      await sleep(150);
    }
    return false;
  }
  function zawin(ctx, txt, maxW) {
    const words = String(txt || "").split(/\s+/).filter(Boolean), lines = [];
    let cur = "";
    words.forEach(function (w) {
      const t = cur ? cur + " " + w : w;
      if (!cur || ctx.measureText(t).width <= maxW) cur = t; else { lines.push(cur); cur = w; }
      while (cur.length > 1 && ctx.measureText(cur).width > maxW) {
        let k = cur.length - 1;
        while (k > 1 && ctx.measureText(cur.slice(0, k)).width > maxW) k--;
        lines.push(cur.slice(0, k)); cur = cur.slice(k);
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function przytnij(ctx, txt, maxW) {
    let t = String(txt || "");
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  // KLAWISZ W RAMCE. `ruleKeyLabel` daje „⌨ q", „⌨ ␣ Spacja", „🖱 Klik lewy": znaczek klawiatury
  // wypada (ramka mówi to samo), pojedyncza litera idzie wielką, reszta zostaje słowami autora.
  function klawisz(akcja) {
    let t = String(akcja || "").trim().replace(/^⌨\s*/, "");
    if (t.length === 1) t = t.toUpperCase();
    else if (/^[a-z]/.test(t)) t = t.charAt(0).toUpperCase() + t.slice(1);   // „shift” → „Shift”
    return t;
  }
  // Rysuje klawisz i zwraca jego szerokość. `h` = wysokość, czcionka dobrana do niej.
  function rysujKlawisz(g, x, y, txt, h, maxW) {
    g.font = "800 " + Math.round(h * 0.56) + "px " + FB;
    const t = przytnij(g, txt, maxW - 18);
    const w = Math.max(h + 4, g.measureText(t).width + 18);
    rr(g, x, y, w, h, 7); g.fillStyle = "#b9ad95"; g.fill();
    rr(g, x, y, w, h - 3, 7); g.fillStyle = "#ffffff"; g.fill();
    g.lineWidth = 1.2; g.strokeStyle = "#b9ad95"; rr(g, x + 0.6, y + 0.6, w - 1.2, h - 1.2, 7); g.stroke();
    g.fillStyle = "#211f1d"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(t, x + w / 2, y + (h - 3) / 2 + 1);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    return w;
  }
  function plakietka(g, im, x, y) {
    const lw = Math.round(im.width * LOGO_H / im.height), PX = 10, PY = 7, pw = lw + 2 * PX, ph = LOGO_H + 2 * PY;
    rr(g, x, y, pw, ph, 10); g.fillStyle = "#211f1d"; g.fill();   // kolor paska aplikacji (07-felt-core `header`)
    g.save(); g.setLineDash([4, 3]); g.lineWidth = 1; g.strokeStyle = "rgba(255,248,236,.32)";
    rr(g, x + 3.5, y + 3.5, pw - 7, ph - 7, 7); g.stroke(); g.restore();
    g.drawImage(im, x + PX, y + PY, lw, LOGO_H);
    return { w: pw, h: ph };
  }
  const plakietkaW = im => im ? Math.round(im.width * LOGO_H / im.height) + 20 : 0;
  // Teksty jednej karty: te same zdania co w panelu (rf-28f `rfRuchOpis`), w języku panelu.
  function opis(it) {
    const op = rfRuchOpis(it.f);
    if (it.jak) op.jak = it.jak;
    return {
      title: String(it.title || it.f.label || "").trim(), jak: op.jak, klawisz: klawisz(op.akcja),
      // „Sterowanie ruchem" nie ma klawisza: zamiast niego zdanie, dokąd idzie ruch (rf-28c `rfMotionText`).
      dokad: String(it.dokad || "").trim(),
      uwaga: it.off ? _rkT("Reguła wyłączona w zestawie, po wczytaniu trzeba ją włączyć.", "This rule is switched off in the setup; switch it on after loading.") : op.uwaga,
      stop: it.f.note === "unreachable" || it.f.note === "ceiling", wzm: op.wzm, off: !!it.off,
    };
  }
  // Czego zestaw potrzebuje, w kilku słowach: liczba kapsli, wejście, które naciska, i to, co serwer
  // wypisał w `requires` (`setup_requirements`). Na okładce i pod nagłówkiem planszy.
  function wymagania(e, sekcje, ops) {
    const out = [];
    out.push(sekcje.length > 1 ? _rkT(sekcje.length + " kapsle", sekcje.length + " capsules") : _rkT("1 kapsel", "1 capsule"));
    const ak = ops.map(o => o.klawiszSur || "").join(" ");
    if (/⌨/.test(ak)) out.push(_rkT("klawiatura", "keyboard"));
    if (/🖱|klik|click|scroll/i.test(ak)) out.push(_rkT("mysz", "mouse"));
    const nazwy = { pad: _rkT("wirtualny pad (ViGEmBus)", "virtual pad (ViGEmBus)"), midi: "MIDI", osc: "OSC",
                    screenpoint: _rkT("klik w punkt ekranu", "click at a screen point") };
    (Array.isArray(e.wymaga) ? e.wymaga : []).forEach(function (k) { if (nazwy[k] && out.indexOf(nazwy[k]) < 0) out.push(nazwy[k]); });
    return out;
  }
  const START = () => _rkT("Zacznij z kapslem płasko w dłoni, nadrukiem do góry, jak na rysunkach w spoczynku.",
                           "Start with the capsule flat in your hand, print facing up, as in the pictures at rest.");
  function rysujChipy(g, x, y, chips, maxX, C) {
    g.font = "800 12px " + FB;
    let cx = x;
    chips.forEach(function (t) {
      const w = g.measureText(t).width + 16;
      if (cx + w > maxX) return;
      rr(g, cx, y, w, 22, 11); g.fillStyle = C.panel; g.fill(); g.lineWidth = 1.2; g.strokeStyle = C.line; g.stroke();
      g.fillStyle = C.dim; g.fillText(t, cx + 8, y + 15);
      cx += w + 6;
    });
    return cx;
  }

  // Wspólne przygotowanie: karty z limitem, kolory sekcji, teksty.
  function przygotuj(e) {
    let left = MAX_KART, cut = 0;
    const sekcje = (e.sekcje || []).map(function (s, si) {
      const all = (s.items || []).filter(it => it && it.f && rfRuchGra(it.f));
      const items = all.slice(0, Math.max(0, left)); left -= items.length; cut += all.length - items.length;
      return { role: String(s.role || "").trim(), items, kolor: s.kolor || KOLORY[si % KOLORY.length], skin: s.skin != null ? s.skin : (e.skin || "") };
    }).filter(s => s.items.length);
    if (!sekcje.length) throw new Error("pusto");
    const ops = [];
    sekcje.forEach(function (s) {
      s.karty = s.items.map(function (it) {
        const o = opis(it), klip = rfRuchKlip(it.f);
        o.klawiszSur = rfRuchOpis(it.f).akcja || "";
        ops.push(o);
        return { it, o, d: { f: it.f, klip, skin: s.skin }, gra: !!(klip && !klip.still_only && !o.stop), s };
      });
    });
    const tytul = String(e.gra || "").trim() || String(e.name || "").trim() || _rkT("Zestaw bez nazwy", "Unnamed setup");
    return { sekcje, cut, ops, tytul, autor: String(e.autor || "").trim(), chips: wymagania(e, sekcje, ops) };
  }
  function kolory() {
    return { bg: col("--bg", "#efe9dd"), panel: col("--panel", "#faf6ee"), line: col("--line", "#d8cdb8"), ink: col("--ink", "#211f1d"),
             dim: col("--dim", "#57503f"), warn: col("--warn-ink", "#8a5a00"), bad: col("--bad-ink", "#a3262a"), ok: col("--ok", "#4f9d2d") };
  }
  // Kapsel jednej karty w chwili `fr` na płótnie `ctx`, w kwadracie (x, y, n).
  const _pl = new Map();
  function kapsel(ctx, k, fr, live, x, y, n, tlo) {
    ctx.fillStyle = tlo; ctx.fillRect(x, y, n, n);
    if (!fr) return;
    let sc = _pl.get(n);
    if (!sc) { sc = document.createElement("canvas"); sc.width = sc.height = n; _pl.set(n, sc); }
    RFRUCH.paint(sc.getContext("2d"), n, n, k.d, fr, live, k.o.stop, true);
    ctx.drawImage(sc, x, y);
  }
  // Klatka klipu w chwili t od startu odtwarzania: przed startem i po końcu kapsel stoi w spoczynku.
  const klatkaKlipu = (k, t) => { const kl = k.d.klip; return t <= 0 ? kl.at(0, 0) : t >= kl.dur ? kl.at(kl.dur - 1, 0) : kl.at(t, 0); };

  // ------------------------------------------------------------------ silnik klatek
  // `klatki` = [{delay (setne s), rysuj(ctx) → prostokąty, które mogły się zmienić ([x,y,w,h]) albo "full"}].
  // Dwa przejścia: pierwsze zbiera kolory do palety, drugie koduje. Każda klatka rysuje SWOJE prostokąty
  // od nowa (z tła), więc przy pomijaniu klatek wystarczy zsumować prostokąty pominiętych.
  async function koduj(W, H, klatki, prog, limit) {
    const fc = document.createElement("canvas"); fc.width = W; fc.height = H;
    const f = fc.getContext("2d", { willReadFrequently: true });
    const hist = Hist();
    const pelne = r => r === "full" ? [[0, 0, W, H]] : r;
    for (let i = 0; i < klatki.length; i++) {
      const rs = pelne(klatki[i].rysuj(f));
      rs.forEach(function (q) { if (q[2] > 0 && q[3] > 0) hist.add(f.getImageData(q[0], q[1], q[2], q[3]).data); });
      prog(0.45 * (i + 1) / klatki.length);
      if (i % 4 === 3) await sleep(0);
    }
    const P = paleta(hist);
    const przebieg = async function (krok, p0, p1) {
      const out = Bajty();
      out.s("GIF89a"); out.w(W); out.w(H); out.b(0xF7); out.b(0); out.b(0);
      out.a(P.pal, 0, 768);
      out.b(0x21); out.b(0xFF); out.b(11); out.s("NETSCAPE2.0"); out.b(3); out.b(1); out.w(0); out.b(0);   // pętla bez końca
      let pend = null;
      const flush = function () {
        if (!pend) return;
        out.b(0x21); out.b(0xF9); out.b(4); out.b((1 << 2) | (pend.tr ? 1 : 0)); out.w(Math.min(65535, pend.delay)); out.b(pend.tr ? 255 : 0); out.b(0);
        out.b(0x2C); out.w(pend.x); out.w(pend.y); out.w(pend.w); out.w(pend.h); out.b(0);
        lzw(pend.px, out);
        pend = null;
      };
      const prev = new Uint8Array(W * H);
      let zbior = [], opozn = 0;
      for (let i = 0; i < klatki.length; i++) {
        const rs = pelne(klatki[i].rysuj(f));
        zbior = zbior.concat(rs); opozn += klatki[i].delay;
        const ostatnia = i === klatki.length - 1;
        if (i > 0 && (i % krok) && !ostatnia) continue;
        if (i === 0) {
          const d = f.getImageData(0, 0, W, H).data;
          for (let p = 0, j = 0; p < W * H; p++, j += 4) prev[p] = P.idx(_key(d, j));
          pend = { x: 0, y: 0, w: W, h: H, px: prev.slice(), tr: false, delay: opozn };
          zbior = []; opozn = 0;
          continue;
        }
        let x0 = W, y0 = H, x1 = -1, y1 = -1;
        const zm = [];
        zbior.forEach(function (q) {
          const qx = Math.max(0, q[0]), qy = Math.max(0, q[1]), qw = Math.min(W, q[0] + q[2]) - qx, qh = Math.min(H, q[1] + q[3]) - qy;
          if (qw <= 0 || qh <= 0) return;
          const d = f.getImageData(qx, qy, qw, qh).data;
          for (let yy = 0; yy < qh; yy++) for (let xx = 0; xx < qw; xx++) {
            const X = qx + xx, Y = qy + yy, v = P.idx(_key(d, (yy * qw + xx) * 4)), pi = Y * W + X;
            if (prev[pi] !== v) {
              zm.push(pi, v);
              if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
            }
          }
        });
        zbior = [];
        if (x1 < 0) { pend.delay += opozn; opozn = 0; continue; }
        const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h).fill(255);
        for (let j = 0; j < zm.length; j += 2) {
          const pi = zm[j], v = zm[j + 1], X = pi % W, Y = (pi - X) / W;
          px[(Y - y0) * w + (X - x0)] = v; prev[pi] = v;
        }
        flush();
        pend = { x: x0, y: y0, w, h, px, tr: true, delay: opozn };
        opozn = 0;
        if (i % 6 === 0) { prog(p0 + (p1 - p0) * i / klatki.length); await sleep(0); }
      }
      flush();
      out.b(0x3B);
      return out.out();
    };
    let bytes = await przebieg(1, 0.45, 1);
    if (bytes.length > limit && klatki.length > 8) bytes = await przebieg(2, 0.7, 1);
    if (bytes.length > limit && klatki.length > 16) bytes = await przebieg(4, 0.85, 1);
    prog(1);
    return bytes;
  }

  // ------------------------------------------------------------------ PLANSZA
  async function plansza(e, prog, limit) {
    await czcionki();
    const [im] = await Promise.all([logo(), model(e.skin)]);
    const C = kolory(), Z = przygotuj(e);
    const { sekcje, cut } = Z;
    // „Kąt ręki przy wzmocnieniu osi ×2." jest na każdej karcie z kątem. Gdy wszędzie brzmi tak samo,
    // plansza mówi to raz, pod kartami.
    const wz = Z.ops.map(o => o.wzm).filter(Boolean);
    const wspolny = (wz.length > 1 && wz.every(w => w === wz[0])) ? wz[0] : "";
    const most = Math.max.apply(null, sekcje.map(s => s.items.length));
    const cols = most >= 5 ? 3 : most >= 2 ? 2 : 1;
    const W = 2 * M + cols * CW + (cols - 1) * GAP;
    const meas = document.createElement("canvas").getContext("2d");
    const TX = 4 + CV + 10, TW = CW - TX - 12;
    const showRole = sekcje.length > 1 || sekcje.some(s => s.role);
    // NAGŁÓWEK: po lewej gra (najwyżej dwa wiersze) i autor, po prawej plakietka z logo i podpis.
    const lab = _rkT("JAK RUSZAĆ KAPSLEM", "HOW TO MOVE THE CAPSULE");
    meas.font = "800 10.5px " + FB;
    const rightW = Math.max(plakietkaW(im), meas.measureText(lab).width + lab.length * 0.6);
    const LW = W - 2 * M - rightW - 16;
    const tFont = "800 " + (cols > 1 ? 24 : 20) + "px " + FH, tLh = cols > 1 ? 27 : 23;
    meas.font = tFont;
    let tl = zawin(meas, Z.tytul, LW);
    if (tl.length > 2) tl = [tl[0], przytnij(meas, tl.slice(1).join(" "), LW)];
    const leftH = tl.length * tLh + (Z.autor ? 20 : 0);
    const HEAD = Math.max(leftH, (im ? LOGO_H + 14 : 0) + 19);
    // PASEK „ZANIM ZACZNIESZ": pozycja startowa i to, czego zestaw potrzebuje.
    meas.font = "700 13px " + FB;
    const startL = zawin(meas, START(), W - 2 * M - 24);
    const stripY = M + HEAD + 8, stripH = 12 + startL.length * 17 + 30;
    let y = stripY + stripH + GAP + 6;
    const cards = [], heads = [];
    sekcje.forEach(function (s) {
      if (showRole) { heads.push({ y, t: s.role || _rkT("Kapsel", "Capsule"), kolor: s.kolor }); y += 26; }
      for (let r = 0; r < s.karty.length; r += cols) {
        const row = s.karty.slice(r, r + cols).map(function (k) {
          const o = k.o, b = [];
          if (o.title) b.push({ t: o.title, font: "800 14px " + FB, c: C.ink, lh: 18 });
          b.push({ t: o.jak, font: "700 13px " + FB, c: C.ink, lh: 17 });
          if (o.dokad) b.push({ t: "→ " + o.dokad, font: "700 12px " + FB, c: C.dim, lh: 16 });
          if (o.uwaga) b.push({ t: o.uwaga, font: "700 12px " + FB, c: o.stop ? C.bad : C.warn, lh: 16 });
          if (o.wzm && !wspolny) b.push({ t: o.wzm, font: "600 11.5px " + FB, c: C.dim, lh: 15 });
          let th = 0;
          b.forEach(function (bl) { meas.font = bl.font; bl.lines = zawin(meas, bl.t, TW); th += bl.lines.length * bl.lh; });
          th += 3 * Math.max(0, b.length - 1);
          if (o.klawisz) th += 30;
          return { k, b, th };
        });
        const rh = Math.max(CV + 10, Math.max.apply(null, row.map(c => c.th + 18)));
        row.forEach(function (c, i) {
          const x = M + i * (CW + GAP);
          Object.assign(c.k, { x, y, h: rh, cvx: x + 6, cvy: Math.round(y + (rh - CV) / 2), b: c.b, th: c.th });
          cards.push(c.k);
        });
        y += rh + GAP;
      }
      y += 4;
    });
    const yb = y - GAP - 4;
    const notes = (cut ? 20 : 0) + (wspolny ? 20 : 0);
    const ys = yb + notes + 10;
    const H = Math.round(ys + 20 + M - 2);

    // TŁO: wszystko w spoczynku, bez podświetlenia.
    const base = document.createElement("canvas"); base.width = W; base.height = H;
    const g = base.getContext("2d");
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.ink; g.font = tFont;
    tl.forEach(function (ln, i) { g.fillText(ln, M, M + tLh * (i + 1) - 6); });
    if (Z.autor) { g.fillStyle = C.dim; g.font = "700 13.5px " + FB; g.fillText(przytnij(g, _rkT("autor: ", "by ") + Z.autor, LW), M, M + tl.length * tLh + 12); }
    let pl = { w: 0, h: 0 };
    if (im) pl = plakietka(g, im, W - M - plakietkaW(im), M);
    g.fillStyle = C.dim; g.font = "800 10.5px " + FB; g.textAlign = "right";
    try { g.letterSpacing = "0.6px"; } catch (er) { }
    g.fillText(lab, W - M, M + pl.h + 15);
    try { g.letterSpacing = "0px"; } catch (er) { }
    g.textAlign = "left";
    rr(g, M, stripY, W - 2 * M, stripH, 10); g.fillStyle = C.panel; g.fill(); g.lineWidth = 1.2; g.strokeStyle = C.line; g.stroke();
    g.fillStyle = C.ink; g.font = "700 13px " + FB;
    startL.forEach(function (ln, i) { g.fillText(ln, M + 12, stripY + 20 + i * 17); });
    rysujChipy(g, M + 12, stripY + 12 + startL.length * 17 + 4, Z.chips, W - M - 12, C);
    heads.forEach(function (hd) {
      g.fillStyle = hd.kolor; rr(g, M, hd.y + 4, 14, 14, 7); g.fill();
      g.fillStyle = C.ink; g.font = "800 14px " + FB; g.fillText(przytnij(g, hd.t, W - 2 * M - 24), M + 21, hd.y + 16);
    });
    const ramka = function (ctx, c, aktywna) {
      ctx.save();
      if (c.o.off) ctx.globalAlpha = 0.62;
      rr(ctx, c.x + 0.75, c.y + 0.75, CW - 1.5, c.h - 1.5, 10); ctx.fillStyle = C.panel; ctx.fill();
      ctx.lineWidth = aktywna ? 3 : 1.5; ctx.strokeStyle = aktywna ? c.s.kolor : C.line;
      rr(ctx, c.x + (aktywna ? 1.5 : 0.75), c.y + (aktywna ? 1.5 : 0.75), CW - (aktywna ? 3 : 1.5), c.h - (aktywna ? 3 : 1.5), 10); ctx.stroke();
      ctx.fillStyle = c.s.kolor; ctx.fillRect(c.x + 1.5, c.y + 12, 3, c.h - 24);
      let ty = c.y + (c.h - c.th) / 2;
      c.b.forEach(function (bl) {
        ctx.font = bl.font; ctx.fillStyle = bl.c;
        bl.lines.forEach(function (ln) { ctx.fillText(ln, c.x + TX, ty + bl.lh * 0.78); ty += bl.lh; });
        ty += 3;
      });
      if (c.o.klawisz) rysujKlawisz(ctx, c.x + TX, ty + 3, c.o.klawisz, 24, TW);
      ctx.restore();
    };
    cards.forEach(function (c) { ramka(g, c, false); kapsel(g, c, c.d.klip ? c.d.klip.still() : null, false, c.cvx, c.cvy, CV, C.panel); });
    {
      let fy = yb + 16;
      g.fillStyle = C.dim; g.font = "700 12px " + FB;
      if (wspolny) { g.fillText(przytnij(g, wspolny, W - 2 * M), M, fy); fy += 20; }
      if (cut) g.fillText(_rkT("…i jeszcze " + cut + " w panelu RibbitFlip", "…and " + cut + " more in the RibbitFlip panel"), M, fy);
      stopka(g, W, ys, C);
    }

    // KLATKI: karty grające po kolei. Każda gra swój ruch raz, od spoczynku do spoczynku, w ramce.
    const gra = cards.filter(c => c.gra);
    const klatki = [{ delay: gra.length ? 90 : 100, rysuj: ctx => { ctx.drawImage(base, 0, 0); return "full"; } }];
    const rect = c => [c.x - 1, c.y - 1, CW + 2, c.h + 2];
    gra.forEach(function (c, gi) {
      const D = Math.max(1400, Math.min(4200, c.d.klip.dur + 300));
      const n = Math.ceil(D / (DELAY_PL * 10));
      const poprz = gi ? gra[gi - 1] : null;
      for (let j = 0; j < n; j++) {
        klatki.push({ delay: DELAY_PL, rysuj: function (ctx) {
          const rs = [];
          if (j === 0 && poprz) { ctx.drawImage(base, poprz.x - 1, poprz.y - 1, CW + 2, poprz.h + 2, poprz.x - 1, poprz.y - 1, CW + 2, poprz.h + 2); rs.push(rect(poprz)); }
          if (j === 0) { ctx.drawImage(base, c.x - 1, c.y - 1, CW + 2, c.h + 2, c.x - 1, c.y - 1, CW + 2, c.h + 2); ramka(ctx, c, true); rs.push(rect(c)); }
          kapsel(ctx, c, klatkaKlipu(c, j * DELAY_PL * 10 - 150), true, c.cvx, c.cvy, CV, C.panel);
          rs.push([c.cvx, c.cvy, CV, CV]);
          return rs;
        } });
      }
    });
    if (gra.length) {
      const last = gra[gra.length - 1];
      klatki.push({ delay: 40, rysuj: function (ctx) { ctx.drawImage(base, last.x - 1, last.y - 1, CW + 2, last.h + 2, last.x - 1, last.y - 1, CW + 2, last.h + 2); return [rect(last)]; } });
    }
    const bytes = await koduj(W, H, klatki, prog, limit);
    return { bytes, w: W, h: H, frames: klatki.length };
  }
  function stopka(g, W, ys, C) {
    g.fillStyle = C.line; g.fillRect(M, ys, W - 2 * M, 1);
    const by = ys + 19;
    g.font = "700 12.5px " + FB;
    const lS = _rkT("Strona projektu: ", "Project page: "), lR = _rkT("Kod: ", "Code: ");
    const wS = g.measureText(lS + STRONA).width, wR = g.measureText(lR + REPO).width;
    const pair = function (x, a, b, right) {
      g.textAlign = "left";
      const wa = g.measureText(a).width, wb = g.measureText(b).width, x0 = right ? x - wa - wb : x;
      g.fillStyle = C.dim; g.fillText(a, x0, by);
      g.fillStyle = C.ink; g.fillText(b, x0 + wa, by);
    };
    if (wS + 24 + wR <= W - 2 * M) { pair(M, lS, STRONA, false); pair(W - M, lR, REPO, true); }
    else pair(M, wS <= W - 2 * M ? lS : "", STRONA, false);
    g.textAlign = "left";
  }

  // ------------------------------------------------------------------ KARUZELA
  const KW = 640, KH = 360, STAGE = 236, KCV = 200;
  async function karuzela(e, prog, limit) {
    await czcionki();
    const [im] = await Promise.all([logo(), model(e.skin)]);
    const C = kolory(), Z = przygotuj(e);
    const karty = [];
    Z.sekcje.forEach(s => s.karty.forEach(k => karty.push(k)));
    const N = karty.length;
    const wiele = Z.sekcje.length > 1;
    const plW = plakietkaW(im);
    const sl = document.createElement("canvas"); sl.width = KW; sl.height = KH;
    const g = sl.getContext("2d");
    // Wspólne dla każdego slajdu: tło, plakietka, stopka z kropkami postępu.
    const rama = function (aktywny, chip, kolorChip) {
      g.fillStyle = C.bg; g.fillRect(0, 0, KW, KH);
      if (im) plakietka(g, im, KW - 18 - plW, 12);
      g.font = "800 13px " + FB;
      const t = przytnij(g, chip, KW - 18 - plW - 60);
      const cw = g.measureText(t).width + (kolorChip ? 34 : 22);
      rr(g, 18, 16, cw, 26, 13); g.fillStyle = C.panel; g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.line; g.stroke();
      if (kolorChip) { g.fillStyle = kolorChip; rr(g, 27, 23, 12, 12, 6); g.fill(); }
      g.fillStyle = C.ink; g.fillText(t, kolorChip ? 45 : 29, 34);
      // Kropki: jedna na ruch, w kolorze kapsla; aktywna szersza. Okładka = szara pierwsza.
      let dx = 18;
      const dy = KH - 24;
      for (let i = 0; i <= N; i++) {
        const on = i === aktywny, k = i ? karty[i - 1] : null;
        const w = on ? 18 : 8;
        rr(g, dx, dy, w, 8, 4);
        g.fillStyle = k ? k.s.kolor : C.ink; g.globalAlpha = on ? 1 : 0.35; g.fill(); g.globalAlpha = 1;
        dx += w + 5;
        if (dx > KW / 2) break;
      }
      g.font = "700 12px " + FB; g.fillStyle = C.dim;
      g.fillText(aktywny ? aktywny + " / " + N : _rkT("spis", "contents"), dx + 6, dy + 8);
      g.textAlign = "right"; g.fillText(STRONA, KW - 18, dy + 8); g.textAlign = "left";
    };
    // OKŁADKA: tytuł, autor, wymagania, pozycja startowa i spis ruchów z klawiszami.
    const okladka = function () {
      rama(0, _rkT("Ściąga ruchu", "Motion cheat sheet"), "");
      g.fillStyle = C.ink; g.font = "800 30px " + FH;
      const tl = zawin(g, Z.tytul, 300).slice(0, 2);
      tl.forEach((ln, i) => g.fillText(i === 1 ? przytnij(g, ln, 300) : ln, 18, 84 + i * 32));
      let y = 84 + (tl.length - 1) * 32;
      if (Z.autor) { g.font = "700 13px " + FB; g.fillStyle = C.dim; g.fillText(przytnij(g, _rkT("autor: ", "by ") + Z.autor, 300), 18, y + 22); y += 22; }
      // Wymagania w dwóch rzędach chipów, jeśli trzeba.
      y += 14;
      let ch = Z.chips.slice();
      for (let r = 0; r < 2 && ch.length; r++) {
        g.font = "800 12px " + FB;
        let used = 0, cx = 18;
        for (; used < ch.length; used++) { const w = g.measureText(ch[used]).width + 22; if (cx + w > 318 && used) break; cx += w; }
        rysujChipy(g, 18, y, ch.slice(0, used), 330, C);
        ch = ch.slice(used); y += 28;
      }
      y += 4;
      g.font = "700 13px " + FB;
      const st = zawin(g, START(), 276);
      const bh = 30 + st.length * 17;
      rr(g, 18, y, 300, bh, 10); g.fillStyle = C.panel; g.fill(); g.lineWidth = 1.2; g.strokeStyle = C.line; g.stroke();
      g.fillStyle = C.ink; g.font = "800 13px " + FB; g.fillText(_rkT("Zanim zaczniesz", "Before you start"), 30, y + 19);
      g.font = "700 13px " + FB; st.forEach((ln, i) => g.fillText(ln, 30, y + 37 + i * 17));
      // Spis po prawej: sekcja (kropka + rola), pod nią „Ruch — klawisz".
      let ly = 66;
      const LX = 340, LWd = KW - LX - 18, dol = KH - 44;
      let pokazane = 0;
      for (const s of Z.sekcje) {
        if (ly + 20 > dol) break;
        if (wiele || s.role) {
          g.fillStyle = s.kolor; rr(g, LX, ly - 10, 11, 11, 5.5); g.fill();
          g.fillStyle = C.ink; g.font = "800 13px " + FB; g.fillText(przytnij(g, s.role || _rkT("Kapsel", "Capsule"), LWd - 18), LX + 17, ly);
          ly += 20;
        }
        for (const k of s.karty) {
          if (ly + 4 > dol) break;
          g.font = "700 12.5px " + FB; g.fillStyle = C.ink;
          const kl = k.o.klawisz;
          let kw = 0;
          if (kl) { g.font = "800 10px " + FB; kw = Math.min(110, Math.max(22, g.measureText(kl).width + 18)); }
          g.font = "700 12.5px " + FB;
          g.fillText(przytnij(g, k.o.title || k.o.jak, LWd - 17 - (kw ? kw + 8 : 0)), LX + 17, ly);
          if (kl) rysujKlawisz(g, KW - 18 - kw, ly - 13, kl, 18, 110);
          ly += 22; pokazane++;
        }
        ly += 4;
      }
      if (pokazane < N) { g.font = "700 12px " + FB; g.fillStyle = C.dim; g.fillText(_rkT("…i jeszcze " + (N - pokazane) + " na slajdach", "…and " + (N - pokazane) + " more on the slides"), LX + 17, Math.min(ly, dol)); }
      if (Z.cut) { g.font = "700 12px " + FB; g.fillStyle = C.dim; g.fillText(_rkT("Pełna lista w panelu RibbitFlip", "Full list in the RibbitFlip panel"), LX + 17, dol + 4); }
    };
    // SLAJD RUCHU: duży kapsel po lewej, po prawej nazwa, zdanie i klawisz.
    const SX = 18, SY = 56;
    const slajd = function (i) {
      const k = karty[i - 1], o = k.o;
      rama(i, Z.tytul + (k.s.role ? " · " + k.s.role : ""), k.s.kolor);
      rr(g, SX, SY, STAGE, STAGE, 14); g.fillStyle = C.panel; g.fill(); g.lineWidth = 2.5; g.strokeStyle = k.s.kolor; g.stroke();
      const RX = SX + STAGE + 22, RW = KW - RX - 18;
      const b = [];
      g.font = "800 12px " + FB;
      b.push({ t: _rkT("RUCH " + i + " Z " + N, "MOVE " + i + " OF " + N), font: "800 12px " + FB, c: C.dim, lh: 18, max: 1 });
      if (o.title) b.push({ t: o.title, font: "800 28px " + FH, c: C.ink, lh: 31, max: 2 });
      b.push({ t: o.jak, font: "700 18px " + FB, c: C.ink, lh: 24, max: 4 });
      if (o.dokad) b.push({ t: "→ " + o.dokad, font: "700 14px " + FB, c: C.dim, lh: 19, max: 3 });
      if (o.uwaga) b.push({ t: o.uwaga, font: "700 13px " + FB, c: o.stop ? C.bad : C.warn, lh: 17, max: 2 });
      if (o.wzm) b.push({ t: o.wzm, font: "600 12.5px " + FB, c: C.dim, lh: 17, max: 2 });
      let th = 0;
      b.forEach(function (bl) {
        g.font = bl.font; let ls = zawin(g, bl.t, RW);
        if (ls.length > bl.max) ls = ls.slice(0, bl.max - 1).concat([przytnij(g, ls.slice(bl.max - 1).join(" "), RW)]);
        bl.lines = ls; th += ls.length * bl.lh + 6;
      });
      if (o.klawisz) th += 46;
      let ty = SY + Math.max(0, (STAGE - th) / 2);
      b.forEach(function (bl) {
        g.font = bl.font; g.fillStyle = bl.c;
        bl.lines.forEach(ln => { g.fillText(ln, RX, ty + bl.lh * 0.8); ty += bl.lh; });
        ty += 6;
      });
      if (o.klawisz) {
        g.font = "700 14px " + FB; g.fillStyle = C.dim;
        const lw = g.measureText(_rkT("w grze", "in game")).width;
        g.fillText(_rkT("w grze", "in game"), RX, ty + 27);
        rysujKlawisz(g, RX + lw + 10, ty + 6, o.klawisz, 34, RW - lw - 10);
      }
    };
    const cvx = SX + (STAGE - KCV) / 2, cvy = SY + (STAGE - KCV) / 2;
    const klatki = [{ delay: 380, rysuj: ctx => { okladka(); ctx.drawImage(sl, 0, 0); return "full"; } }];
    karty.forEach(function (k, idx) {
      const i = idx + 1;
      const D = k.gra ? Math.max(2000, Math.min(3600, k.d.klip.dur + 700)) : 2600;
      const n = k.gra ? Math.ceil(D / (DELAY_KA * 10)) : 1;
      for (let j = 0; j < n; j++) {
        klatki.push({ delay: k.gra ? DELAY_KA : 260, rysuj: function (ctx) {
          if (j === 0) {
            slajd(i);
            kapsel(g, k, k.d.klip ? (k.gra ? klatkaKlipu(k, -1) : k.d.klip.still()) : null, k.gra, cvx, cvy, KCV, C.panel);
            ctx.drawImage(sl, 0, 0);
            return "full";
          }
          kapsel(ctx, k, klatkaKlipu(k, j * DELAY_KA * 10 - 250), true, cvx, cvy, KCV, C.panel);
          return [[cvx, cvy, KCV, KCV]];
        } });
      }
    });
    const bytes = await koduj(KW, KH, klatki, prog, limit);
    return { bytes, w: KW, h: KH, frames: klatki.length };
  }

  // ------------------------------------------------------------------ wejście
  // e = {name, gra?, autor?, skin, wymaga?: [klucze `requires`], sekcje: [{role, kolor?, skin?, items: [{f, title?, jak?, off?, dokad?}]}]}
  // items z `RFRUCH.lista`. `o.uklad` = "plansza" (domyślnie) albo "karuzela"; `o.limit` = górna granica
  // rozmiaru pliku (dla nakładki mniej niż dla Discorda, bo idzie POST-em do serwera).
  async function zrob(e, prog, o) {
    prog = prog || function () { };
    o = o || {};
    if (typeof RFRUCH === "undefined" || typeof rfRuchKlip !== "function") throw new Error("brak ściągi");
    const uklad = UKLADY.indexOf(o.uklad) >= 0 ? o.uklad : "plansza";
    const r = await (uklad === "karuzela" ? karuzela : plansza)(e, prog, o.limit || LIMIT);
    return { blob: new Blob([r.bytes], { type: "image/gif" }), w: r.w, h: r.h, bytes: r.bytes.length, frames: r.frames, uklad };
  }

  // Jedno składanie naraz: kapsel 3D rysuje się na jednym wspólnym kontekście WebGL (rf-14d).
  let kolejka = Promise.resolve();
  function zrobKolejka(e, prog, o) {
    const p = kolejka.then(() => zrob(e, prog, o));
    kolejka = p.catch(() => { });
    return p;
  }
  function nazwa(e, uklad) {
    const base = (typeof rfSetupFileBase === "function") ? rfSetupFileBase(e.name) : (e.name || "zestaw");
    const one = (e.sekcje || []).length === 1 ? String(e.sekcje[0].role || "").trim() : "";
    const role = one && typeof rfSetupFileBase === "function" ? "-" + rfSetupFileBase(one) : "";
    const k = uklad === "karuzela" ? (_rkEn() ? "-slides" : "-slajdy") : "";
    return (_rkEn() ? "ribbitflip-cheatsheet-" : "ribbitflip-sciaga-") + base + role + k + ".gif";
  }
  function mb(n) { const v = (n / 1048576).toFixed(1); return (_rkEn() ? v : v.replace(".", ",")) + " MB"; }
  function zapisz(blob, file) {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  // Uwaga o rozmiarze: Discord bez Nitro przyjmuje 10 MB (stan znany przy pisaniu). Plik i tak schodzi
  // na dysk, bo z Nitro albo po przycięciu w innym programie da się go wrzucić.
  function zaDuzy(n) { return n > 10 * 1024 * 1024; }

  // Przyciski w nagłówku ściągi (rf-28g): składa GIF w danym układzie i od razu go pobiera.
  async function pobierz(e, btn, uklad) {
    if (btn && btn.disabled) return;
    const label = btn ? btn.textContent : "";
    const set = t => { if (btn) btn.textContent = t; };
    if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
    try {
      const r = await zrobKolejka(e, v => set(_rkT("Robię GIF… ", "Making the GIF… ") + Math.round(v * 100) + "%"), { uklad });
      zapisz(r.blob, nazwa(e, r.uklad));
      set(zaDuzy(r.bytes) ? _rkT("GIF ma " + mb(r.bytes) + ", Discord bez Nitro przyjmie 10 MB", "The GIF is " + mb(r.bytes) + ", Discord without Nitro takes 10 MB")
                          : _rkT("Pobrano GIF, " + mb(r.bytes), "GIF downloaded, " + mb(r.bytes)));
    } catch (er) {
      set(_rkT("Nie udało się zrobić GIF-a", "Could not make the GIF"));
    }
    if (btn) {
      btn.removeAttribute("aria-busy");
      setTimeout(() => { btn.disabled = false; btn.textContent = label; }, 4500);
    }
  }
  return { zrob: zrobKolejka, pobierz, nazwa, mb, zaDuzy, zapisz, UKLADY };
})();

function rfRuchGifPobierz(e, btn, uklad) { return RFGIF.pobierz(e, btn, uklad); }
