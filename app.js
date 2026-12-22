/* =====================================================================
   app.js – das "Gehirn" der Website.
   Hier steht, was passiert, wenn du klickst: Karten auswählen, umdrehen,
   Karteikasten (Stapel) verwalten, Lernstand speichern, Aussprache abspielen.
   Die Vokabeln selbst kommen aus vokabeln.js (Variable KURSE).
   ===================================================================== */
{
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LAUTSPRECHER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';

  /* =====================================================================
     KARTEIKASTEN
     Jede Karte liegt in einem Stapel:
       Stapel 1 → sofort dran
       Stapel 2 → 1 Tag später
       Stapel 3 → 3 Tage später
       Stapel 4 → 8 Tage später
       Stapel 5 = "gekonnt" (wird nicht mehr abgefragt)
     Richtig → einen Stapel weiter. Falsch → bleibt auf seinem Stapel und
     kommt in derselben Sitzung nochmal, bis es einmal richtig war.
     ===================================================================== */
  const ABSTAND_TAGE = { 1: 0, 2: 1, 3: 3, 4: 8 };
  const GEKONNT = 5;
  const STAPEL_NAMEN = { 0: "Neu", 1: "Stapel 1", 2: "Stapel 2", 3: "Stapel 3", 4: "Stapel 4", 5: "Gekonnt" };

  // Datum als Text "2026-12-05" (lokale Zeit, nicht UTC)
  const heute = () => datumText(new Date());
  const datumText = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const plusTage = (tage) => { const d = new Date(); d.setDate(d.getDate() + tage); return datumText(d); };
  const schoenesDatum = (t) => {
    const [j, m, d] = t.split("-").map(Number);
    return new Date(j, m - 1, d).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  };

  /* ---------- Lernstand im Browser speichern ---------- */
  // stand[karte] = { s: Stapel 1–5, f: "fällig ab"-Datum, t: Zeitpunkt der letzten Änderung }.
  // Fehlt die Karte, ist sie neu. Mit t erkennt der Abgleich später, welches Gerät neuer ist.
  const SPEICHER = "vokabeln-karteikasten-v2";
  let stand = {};
  try { stand = JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { stand = {}; }
  const speichern = () => {
    try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch (e) {}
    if (window.Konto) Konto.geaendert(); // angemeldet? Dann gleich auch auf dem Server sichern (konto.js)
  };
  // Damit konto.js den Lernstand lesen und nach dem Abgleich ersetzen kann:
  window.Lernstand = {
    holen: () => stand,
    ersetzen: (neu) => {
      stand = neu;
      try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch (e) {}
      if (!$("ansicht-start").hidden) zeigeStart();      // Übersicht neu zeichnen
      else if (!$("ansicht-liste").hidden) fuelleListe(); // Wortliste neu zeichnen
    },
  };
  const einstellung = (name, wert) => {
    try {
      if (wert === undefined) return localStorage.getItem("vok-" + name);
      localStorage.setItem("vok-" + name, wert);
    } catch (e) { return null; }
  };
  const stapelVon = (k) => (stand[k.key] ? stand[k.key].s : 0);
  const istFaellig = (k) => { const z = stand[k.key]; return !!z && z.s < GEKONNT && z.f <= heute(); };
  const istNeu = (k) => !stand[k.key];

  /* ---------- Lektionen vorbereiten ---------- */
  const lektionen = {}; // id -> { titel, info, kurs, karten:[{it,de,hw,key}] }
  for (const kurs of KURSE) {
    for (const l of kurs.lektionen) {
      const karten = l.karten.map(([it, de, hw]) => ({ it, de, hw: hw || "", key: l.id + "|" + it }));
      lektionen[l.id] = { id: l.id, titel: l.titel, info: l.info, kurs, karten };
    }
  }
  function verteilung(karten) {
    const z = [0, 0, 0, 0, 0, 0];
    karten.forEach((k) => z[stapelVon(k)]++);
    return z;
  }
  function naechstesDatum(karten) {
    const d = karten.filter((k) => stand[k.key] && stand[k.key].s < GEKONNT).map((k) => stand[k.key].f).sort();
    return d[0] || null;
  }
  /* ---------- Karteikasten: sechs Fächer (Neu, 1–4, Gekonnt) ---------- */
  // z = Anzahl Karten pro Stapel: [neu, 1, 2, 3, 4, gekonnt]
  const KURZ = ["N", "1", "2", "3", "4", "✓"];
  function beschreibung(z) { return z.map((a, s) => STAPEL_NAMEN[s] + ": " + a).join(", "); }
  function stapelAnzeige(z) {
    const max = Math.max(...z, 1);
    const faecher = z.map((a, s) => {
      const hoehe = a ? Math.max(8, (a / max) * 100) : 0;
      return `<div class="fach s${s}" title="${STAPEL_NAMEN[s]}: ${a}"><b>${a || ""}</b><div class="fuellung" style="height:${hoehe}%"></div><span>${KURZ[s]}</span></div>`;
    }).join("");
    return `<div class="v-kasten" role="img" aria-label="${esc(beschreibung(z))}">${faecher}</div>`;
  }

  /* =====================================================================
     LERNMONSTER – jede Lektion hat ihr eigenes Wesen.
     Es entwickelt sich nach dem Durchschnitt aller Karten (Neu = 0 … Gekonnt = 5):
       0 Ei · 1 Es knackt · 2 Gleich ist es so weit · 3 Schlüpft · 4 Baby · 5 Jungtier
       6 Erwachsen (erst, wenn alle Karten mindestens auf Stapel 4 sind)
       7 Königlich mit Krone (alle Karten gekonnt)
     Die erwachsene Form bleibt bis dahin geheim.
     ===================================================================== */
  const STUFEN = ["Ei", "Es knackt", "Gleich ist es so weit", "Schlüpft!", "Baby", "Jungtier", "Erwachsen", "Königlich"];
  const ARTEN = [ // Farbe, helle Eierschale, Name, besonderes Merkmal (erst erwachsen sichtbar)
    { farbe: "#7fb7a0", hell: "#e3f1ea", name: "Pino", merkmal: "fluegel" },
    { farbe: "#e07a5f", hell: "#f9e0d8", name: "Lella", merkmal: "hoerner" },
    { farbe: "#4a90c8", hell: "#dcebf7", name: "Gigi", merkmal: "antennen" },
    { farbe: "#f2b84b", hell: "#fcefd2", name: "Tito", merkmal: "stacheln" },
    { farbe: "#b48ad8", hell: "#efe5f8", name: "Nina", merkmal: "ohren" },
    { farbe: "#ef8fb0", hell: "#fce4ec", name: "Bubu", merkmal: "schwanz" },
    { farbe: "#5bb5c9", hell: "#dcf0f4", name: "Lulù", merkmal: "flossen" },
    { farbe: "#d9a441", hell: "#f7ead0", name: "Ciccio", merkmal: "maehne" },
    { farbe: "#8fa86b", hell: "#e8eedd", name: "Zeta", merkmal: "dreiauge" },
    { farbe: "#9b7fe0", hell: "#ebe4fa", name: "Mimì", merkmal: "punkte" },
  ];

  function monsterStufe(z) {
    const n = z.reduce((a, b) => a + b, 0) || 1;
    if (z[GEKONNT] === n) return 7;
    if (z[4] + z[5] === n) return 6;
    const schnitt = z.reduce((summe, a, s) => summe + a * s, 0) / n;
    return schnitt < 0.5 ? 0 : schnitt < 1.2 ? 1 : schnitt < 2 ? 2 : schnitt < 2.8 ? 3 : schnitt < 3.6 ? 4 : 5;
  }

  function zeichneMonster(art, stufe, stil, groesse) {
    const linie = stil === "linie";
    const ink = linie ? "var(--ink)" : "#0d1b2a";
    const r = `stroke="${ink}" stroke-width="${linie ? 1.8 : 1.6}" stroke-linejoin="round" stroke-linecap="round"`;
    const koerperFarbe = linie ? "var(--karte)" : art.farbe;
    const schale = linie ? "var(--karte)" : art.hell;
    const akzent = art.farbe;
    const svg = (inhalt, klasse) => `<svg class="monster ${klasse}" viewBox="0 0 60 60" width="${groesse}" height="${groesse}" aria-hidden="true">${inhalt}</svg>`;
    const boden = linie ? "" : `<ellipse cx="30" cy="56.5" rx="16" ry="2.5" fill="#0d1b2a" opacity=".12"/>`;

    // --- Ei-Stufen ---
    if (stufe <= 2) {
      const flecken = `<circle cx="24" cy="30" r="3" fill="${akzent}" opacity="${linie ? .9 : .55}"/><circle cx="35" cy="40" r="2.2" fill="${akzent}" opacity="${linie ? .9 : .55}"/><circle cx="33" cy="25" r="1.6" fill="${akzent}" opacity="${linie ? .9 : .55}"/>`;
      const riss1 = stufe >= 1 ? `<path d="M19 36 l4 -3 l3 4 l4 -5 l3 3" fill="none" ${r} stroke-width="1.3"/>` : "";
      const riss2 = stufe >= 2 ? `<path d="M33 35 l3 -4 l3 3 l2 -3 M27 22 l2 4 l-2 3" fill="none" ${r} stroke-width="1.3"/>` : "";
      const glanz = linie ? "" : `<path d="M22 22 q3 -5 7 -6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
      return svg(`${boden}<g class="ei"><ellipse cx="30" cy="37" rx="14" ry="18" fill="${schale}" ${r}/>${flecken}${glanz}${riss1}${riss2}</g>`, "stufe" + stufe);
    }

    const auge = (x, y, gr) => `<circle cx="${x}" cy="${y}" r="${gr}" fill="#fff" ${r} stroke-width="1"/><circle cx="${x + .5}" cy="${y + .6}" r="${gr * .48}" fill="${ink}"/><circle cx="${x + 1.1}" cy="${y - .4}" r="${gr * .16}" fill="#fff"/>`;
    const lacheln = (y, b) => `<path d="M${30 - b} ${y} q${b} ${b * .9} ${b * 2} 0" fill="none" ${r}/>`;
    const backen = (y, d) => `<circle cx="${30 - d}" cy="${y}" r="2.3" fill="#ff8fa3" opacity="${linie ? .8 : .55}"/><circle cx="${30 + d}" cy="${y}" r="2.3" fill="#ff8fa3" opacity="${linie ? .8 : .55}"/>`;

    // --- Schlüpfen: Baby schaut aus der Schale ---
    if (stufe === 3) {
      return svg(`${boden}
        <path d="M18 47 Q17 28 30 27 Q43 28 42 47 Z" fill="${koerperFarbe}" ${r}/>
        <g class="augen">${auge(25, 37, 3.4)}${auge(35, 37, 3.4)}</g>
        <path d="M21 29 q9 -13 18 0 l-3 -2 l-3 3 l-3 -3 l-3 3 l-3 -3 z" fill="${schale}" ${r} transform="rotate(-12 30 26)"/>
        <path d="M16 42 Q15 56 30 56 Q45 56 44 42 l-4 -4 l-3 4 l-4 -5 l-3 5 l-4 -5 l-3 4 l-3 -4 z" fill="${schale}" ${r}/>
        <circle cx="24" cy="49" r="2" fill="${akzent}" opacity="${linie ? .9 : .55}"/><circle cx="36" cy="51" r="1.5" fill="${akzent}" opacity="${linie ? .9 : .55}"/>`, "stufe3");
    }
    // --- Baby ---
    if (stufe === 4) {
      return svg(`${boden}<g class="koerper">
        <ellipse cx="24" cy="55" rx="3.5" ry="2" fill="${koerperFarbe}" ${r}/><ellipse cx="36" cy="55" rx="3.5" ry="2" fill="${koerperFarbe}" ${r}/>
        <path d="M18 54 Q16 33 30 32 Q44 33 42 54 Z" fill="${koerperFarbe}" ${r}/>
        ${backen(47, 8)}<g class="augen">${auge(25, 42, 3.6)}${auge(35, 42, 3.6)}</g>${lacheln(48, 2.5)}</g>`, "stufe4");
    }
    // --- Jungtier: größer, ein kleiner Knubbel verrät, dass noch etwas kommt ---
    if (stufe === 5) {
      return svg(`${boden}<g class="koerper">
        <ellipse cx="22" cy="55" rx="4" ry="2.2" fill="${koerperFarbe}" ${r}/><ellipse cx="38" cy="55" rx="4" ry="2.2" fill="${koerperFarbe}" ${r}/>
        <circle cx="30" cy="25" r="3" fill="${linie ? "var(--karte)" : akzent}" ${r}/>
        <path d="M15 54 Q12 27 30 26 Q48 27 45 54 Z" fill="${koerperFarbe}" ${r}/>
        <path d="M15 44 q-5 1 -5 6 M45 44 q5 1 5 6" fill="none" ${r} stroke-width="2.4"/>
        ${backen(44, 10)}<g class="augen">${auge(24, 38, 4)}${auge(36, 38, 4)}</g>${lacheln(45, 3)}</g>`, "stufe5");
    }

    // --- Erwachsen (und königlich): jetzt sieht man das besondere Merkmal ---
    const hell = linie ? "var(--karte)" : art.hell;
    const m = art.merkmal;
    const hinten = {
      fluegel: `<path class="fluegel" d="M14 34 q-14 -8 -11 -24 q8 8 14 14 z M46 34 q14 -8 11 -24 q-8 8 -14 14 z" fill="${hell}" ${r}/>`,
      ohren: `<path d="M15 30 q-13 0 -12 16 q9 -2 14 -9 z M45 30 q13 0 12 16 q-9 -2 -14 -9 z" fill="${koerperFarbe}" ${r}/>`,
      schwanz: `<path d="M44 48 q14 0 12 -14 q-1 -4 -4 -3" fill="none" ${r} stroke-width="3"/>`,
      maehne: [[14, 26], [19, 18], [26, 14], [34, 14], [41, 18], [46, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${linie ? "var(--karte)" : akzent}" ${r}/>`).join(""),
      antennen: `<path d="M24 20 L19 6 M36 20 L41 6" fill="none" ${r}/><circle cx="19" cy="6" r="2.6" fill="${akzent}" ${r} stroke-width="1"/><circle cx="41" cy="6" r="2.6" fill="${akzent}" ${r} stroke-width="1"/>`,
      flossen: `<path d="M27 19 q5 -13 12 -3 z" fill="${hell}" ${r}/><path d="M12 42 q-9 -2 -9 6 q5 1 10 -1 z M48 42 q9 -2 9 6 q-5 1 -10 -1 z" fill="${hell}" ${r}/>`,
    }[m] || "";
    const vorne = {
      hoerner: `<path d="M21 23 q-9 -5 -6 -16 q3 7 10 10 z M39 23 q9 -5 6 -16 q-3 7 -10 10 z" fill="#fffdf8" ${r}/>`,
      stacheln: `<path d="M17 27 l2 -9 l5 6 l3 -10 l3 10 l3 -10 l3 10 l5 -6 l2 9" fill="${linie ? "var(--karte)" : akzent}" ${r}/>`,
      dreiauge: auge(30, 26, 3),
      punkte: `<circle cx="20" cy="45" r="2.6" fill="${linie ? akzent : hell}"/><circle cx="41" cy="47" r="2.2" fill="${linie ? akzent : hell}"/><circle cx="37" cy="27" r="1.8" fill="${linie ? akzent : hell}"/><circle cx="23" cy="29" r="1.6" fill="${linie ? akzent : hell}"/>`,
    }[m] || "";
    const krone = stufe === 7
      ? `<path d="M21 17 l2 -11 l4 6 l3 -8 l3 8 l4 -6 l2 11 z" fill="#f5c518" ${r} stroke-width="1.3"/><circle cx="30" cy="5" r="1.6" fill="#e0457b"/>
         <g class="funkeln"><path d="M8 12 l1.5 3 l3 1.5 l-3 1.5 l-1.5 3 l-1.5 -3 l-3 -1.5 l3 -1.5 z" fill="#f5c518"/><path d="M52 20 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z" fill="#f5c518"/></g>`
      : "";
    return svg(`${boden}<g class="koerper">${hinten}
      <ellipse cx="21" cy="55" rx="4.5" ry="2.4" fill="${koerperFarbe}" ${r}/><ellipse cx="39" cy="55" rx="4.5" ry="2.4" fill="${koerperFarbe}" ${r}/>
      <path d="M12 54 Q8 19 30 18 Q52 19 48 54 Z" fill="${koerperFarbe}" ${r}/>
      ${vorne}${backen(41, 12)}<g class="augen">${auge(23, 34, 4.4)}${auge(37, 34, 4.4)}</g>${lacheln(42, 3.5)}${krone}</g>`, "stufe" + stufe);
  }


  /* =====================================================================
     WESEN – neue Monster-Designs (Ei und Risse bleiben wie gehabt).
     Jede Lektion hat ein eigenes Wesen. Baby und Jungtier sind kleinere
     Versionen derselben Körperform, erwachsen kommen die Besonderheiten dazu.
     ===================================================================== */
  const INK = "#0d1b2a";
  const R = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const A = (x, y, g) => `<circle cx="${x}" cy="${y}" r="${g}" fill="#fff" ${R} stroke-width="1"/><circle cx="${x + .5}" cy="${y + .6}" r="${g * .48}" fill="${INK}"/><circle cx="${x + 1.1}" cy="${y - .5}" r="${g * .16}" fill="#fff"/>`;
  const L = (x, y, b) => `<path d="M${x - b} ${y} q${b} ${b * .9} ${b * 2} 0" fill="none" ${R}/>`;
  const B = (x, y, d) => `<circle cx="${x - d}" cy="${y}" r="2.2" fill="#ff8fa3" opacity=".55"/><circle cx="${x + d}" cy="${y}" r="2.2" fill="#ff8fa3" opacity=".55"/>`;
  const dick = (d, farbe, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${farbe}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const augen = (inhalt) => `<g class="augen">${inhalt}</g>`;
  const stern = (cx, cy, aussen, innen, n) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const w = (Math.PI * i) / n - Math.PI / 2, rr = i % 2 ? innen : aussen;
      p.push(`${(cx + rr * Math.cos(w)).toFixed(1)},${(cy + rr * Math.sin(w)).toFixed(1)}`);
    }
    return p.join(" ");
  };

  /* ---------------------------------------------------------------------
     Erwachsene Wesen im Original-Stil („Bisher“): gleiche Linien, Augen,
     Bäckchen und Farben, aber ganz verschiedene Körperformen.
     Alle passen ungefähr in den Platz des Eis (x 10–50, y 14–56).
     --------------------------------------------------------------------- */
  const ton = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)).toString(16).padStart(2, "0")).join("");
  };
  const spiegel = (inhalt) => `${inhalt}<g transform="translate(60 0) scale(-1 1)">${inhalt}</g>`;
  const fuss = (x, c, y = 55) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2" fill="${c}" ${R}/>`;
  const bein = (x, c, oben = 48) => `<rect x="${x - 2.8}" y="${oben}" width="5.6" height="${56 - oben}" rx="2.4" fill="${c}" ${R}/>`;
  const punkte = (liste, farbe) => liste.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}"/>`).join("");
  const zacke = (x, y, rot, s, farbe) => `<path d="M-4 0 L0 -8 L4 0 Z" fill="${farbe}" ${R} stroke-width="1.3" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"/>`;

  const WESEN = {
    trex: { krone: [33, 15], form: (c, h, d) => `
      <path d="M22 50 Q10 53 7 41 Q13 47 23 43 Z" fill="${c}" ${R}/>${fuss(22, c)}${fuss(33, c)}
      <ellipse cx="27" cy="45" rx="10" ry="10" fill="${c}" ${R}/><ellipse cx="29" cy="48" rx="6" ry="6" fill="${h}"/>
      ${zacke(20, 37, -40, .6, d)}${zacke(16, 43, -70, .5, d)}
      <path d="M22 35 Q19 20 33 20 Q47 20 46 30 Q46 37 37 37 L26 38 Z" fill="${c}" ${R}/>
      ${dick("M33 42 q4 0 5 3", c, 2.2)}${B(34, 32, 9)}${augen(A(29, 26.5, 3.2) + A(38, 26.5, 3.2))}
      <path d="M30 32.5 q8 4 14 -1" fill="none" ${R}/><path d="M34 34.2 l1 2 l1 -1.7 M39.5 34.3 l1 1.8 l.8 -2" fill="#fff" ${R} stroke-width=".8"/>` },
    flugsaurier: { krone: [30, 18], form: (c, h, d) => `
      ${spiegel(`<path d="M27 36 Q17 25 6 29 Q10 33 9 38 Q14 36 16 40 Q20 37 28 42 Z" fill="${h}" ${R}/><path d="M26 37 L9 31" stroke="${c}" stroke-width="1.2"/>`)}
      <path d="M27 47 v4 M33 47 v4" fill="none" ${R}/><ellipse cx="30" cy="41" rx="6.5" ry="8" fill="${c}" ${R}/><ellipse cx="30" cy="43" rx="3.5" ry="4.5" fill="${h}"/>
      <path d="M29 24 Q35 12 45 14 Q38 18 34 25 Z" fill="${d}" ${R}/>
      <circle cx="30" cy="29" r="7.5" fill="${c}" ${R}/><path d="M27 32 L30 38 L33 32 Z" fill="#f2b84b" ${R} stroke-width="1.2"/>
      ${B(30, 31, 6)}${augen(A(27.3, 28, 2.6) + A(32.7, 28, 2.6))}` },
    raptor: { krone: [37, 17], form: (c, h, d) => `
      <path d="M22 44 Q12 42 6 33 Q14 40 23 40 Z" fill="${c}" ${R}/>
      ${dick("M24 49 L22 55", c, 3)}${dick("M30 49 L32 55", c, 3)}
      <ellipse cx="27" cy="43" rx="8" ry="8" fill="${c}" ${R}/><ellipse cx="28" cy="45" rx="4.5" ry="4.5" fill="${h}"/>
      <path d="M33 25 q-7 -1 -11 2 q3 -5 11 -5 z M35 24 q-5 -5 -10 -5 q5 -3 11 2 z" fill="${d}" ${R} stroke-width="1.2"/>
      <ellipse cx="37" cy="30" rx="8.5" ry="6.8" fill="${c}" ${R}/>${dick("M32 41 q4 1 5 4", c, 2)}
      ${B(37, 33, 6)}${augen(A(34, 29, 2.8) + A(40, 29, 2.8))}${L(37, 33.5, 2.4)}` },
    stielaugen: { krone: [30, 6], form: (c, h, d) => `
      ${dick("M24 32 Q20 23 18 19", c, 2.4)}${dick("M36 32 Q40 23 42 19", c, 2.4)}${dick("M30 31 V18", c, 2.4)}
      ${fuss(20, c)}${fuss(30, c, 55.5)}${fuss(40, c)}
      <path d="M15 55 Q13 30 30 30 Q47 30 45 55 Z" fill="${c}" ${R}/>${punkte([[20, 47, 2.2], [40, 49, 1.8], [37, 37, 1.4]], h)}
      ${augen(A(18, 17, 3.5) + A(42, 17, 3.5) + A(30, 14, 3.7))}${B(30, 41, 10)}<path d="M25 41 q5 6 10 0 z" fill="${INK}"/><path d="M28 44 q2 1.6 4 0" fill="#ff8fa3"/>` },
    schnecke: { krone: [24, 25], form: (c, h, d) => `
      <path d="M8 56 Q6 50 13 50 H38 V40 Q38 31 44 31 Q50 31 50 40 V56 Z" fill="${c}" ${R}/>
      ${dick("M41.5 33 L39 25", c, 1.8)}${dick("M47 33 L49.5 25", c, 1.8)}
      <circle cx="24" cy="40" r="11.5" fill="${h}" ${R}/><path d="M24 40 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -9.5 0 a8 8 0 1 1 16 -1" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
      ${augen(A(39, 24, 2.6) + A(49.5, 24, 2.6))}${B(44, 41, 3.5)}${L(44, 41, 2)}` },
    antennen: { krone: [30, 15], form: (c, h, d) => `
      ${dick("M24 24 L19 15", c, 1.8)}${dick("M36 24 L41 15", c, 1.8)}<circle cx="19" cy="14" r="2.3" fill="${h}" ${R} stroke-width="1"/><circle cx="41" cy="14" r="2.3" fill="${h}" ${R} stroke-width="1"/>
      ${fuss(25, c)}${fuss(35, c)}${dick("M24 47 q-5 1 -7 -4", c, 2.4)}${dick("M36 47 q5 1 7 -4", c, 2.4)}
      <ellipse cx="30" cy="48" rx="7" ry="6.5" fill="${c}" ${R}/><ellipse cx="30" cy="49" rx="3.5" ry="3.5" fill="${h}"/>
      <ellipse cx="30" cy="32" rx="12.5" ry="10.5" fill="${c}" ${R}/>
      ${B(30, 36, 9)}${augen(A(24.5, 32, 3.2) + A(35.5, 32, 3.2) + A(30, 26.5, 2.6))}${L(30, 37.5, 2.2)}` },
    spinne: { krone: [30, 25], form: (c, h, d) => `
      ${spiegel([[33, 13, 48], [36, 9, 52], [40, 10, 55], [44, 14, 56]].map(([y, x, ey]) => dick(`M24 ${y + 2} Q${x} ${y - 6} ${x - 2} ${ey}`, c, 2.2)).join(""))}
      <circle cx="30" cy="40" r="11" fill="${c}" ${R}/>${punkte([[30, 48, 2.5]], h)}
      ${B(30, 42, 8)}${augen(A(26, 37, 3.2) + A(34, 37, 3.2) + A(22, 32.5, 1.8) + A(38, 32.5, 1.8))}
      ${L(30, 42.5, 2.2)}<path d="M27.5 44.2 l.8 2.2 l1 -1.8 M32.5 44.2 l-.8 2.2 l-1 -1.8" fill="#fff" ${R} stroke-width=".8"/>` },
    yeti: { krone: [30, 13], form: (c, h, d) => `
      <path d="M22 18 q-4 -2 -4 -7 q3 3 7 4 z M38 18 q4 -2 4 -7 q-3 3 -7 4 z" fill="#fffdf8" ${R} stroke-width="1.2"/>
      ${fuss(23, c)}${fuss(37, c)}
      <path d="M16 54 L14 49 L16 44 L13 39 L16 33 L14 27 L19 22 L22 17 L27 19 L30 16 L33 19 L38 17 L41 22 L46 27 L44 33 L47 39 L44 44 L46 49 L44 54 Z" fill="${c}" ${R}/>
      ${dick("M15 39 q-4 4 -3 9", c, 3)}${dick("M45 39 q4 4 3 9", c, 3)}
      <ellipse cx="30" cy="32" rx="9.5" ry="8" fill="${h}" ${R} stroke-width="1"/>
      ${B(30, 35, 6.5)}${augen(A(26.5, 31, 2.8) + A(33.5, 31, 2.8))}${L(30, 36, 2.2)}` },
    zweikopf: { krone: [38.5, 17], form: (c, h, d) => `
      ${fuss(22, c)}${fuss(38, c)}${dick("M22 33 L22 38", c, 4)}${dick("M38 33 L38 38", c, 4)}
      <ellipse cx="30" cy="46" rx="14" ry="9.5" fill="${c}" ${R}/><ellipse cx="30" cy="49" rx="8" ry="5" fill="${h}"/>
      <path d="M17 24 q-2 -6 2 -9 q0 4 3 6 z" fill="#fffdf8" ${R} stroke-width="1.2"/>
      <circle cx="21.5" cy="30" r="7" fill="${c}" ${R}/>${augen(A(19, 29.5, 2.4) + A(24, 29.5, 2.4))}${L(21.5, 33, 1.5)}
      <circle cx="38.5" cy="28" r="7.5" fill="${h}" ${R}/>${augen(A(36, 27, 2.5) + A(41, 27, 2.5))}${L(38.5, 31, 1.5)}${B(30, 32, 11.5)}` },
    riesenmaul: { krone: [30, 19], form: (c, h, d) => `
      ${fuss(22, c)}${fuss(38, c)}<rect x="14" y="23" width="32" height="32" rx="8" fill="${c}" ${R}/>
      <path d="M18 37 Q18 50 30 50 Q42 50 42 37 Z" fill="${INK}"/><path d="M24 47 q6 -4 12 0 q-3 3 -6 3 q-3 0 -6 -3" fill="#ff8fa3"/>
      <path d="M19 37 h22 l-2 3 l-2 -3 l-2 3 l-2 -3 l-2 3 l-2 -3 l-2 3 l-2 -3 l-2 3 l-2 -3 z" fill="#fff" ${R} stroke-width=".8"/>
      ${augen(A(24, 30, 3.2) + A(36, 30, 3.2))}<circle cx="16.5" cy="36" r="1.8" fill="#ff8fa3" opacity=".55"/><circle cx="43.5" cy="36" r="1.8" fill="#ff8fa3" opacity=".55"/>` },
  };

  // Welches Wesen in welcher Lektion schlüpft (Reihenfolge = Lektionen). Jede Art passt zum Thema:
  // Yeti winkt zum Kennenlernen, schlaues Drei-Augen-Alien für die Uni, neugierige Stielaugen für Fragewörter,
  // schneller Raptor für Verben, Schnecke mit Haus für Zuhause, T-Rex frisst, Flugsaurier reist,
  // Riesenmaul redet, Spinne zählt mit 8 Beinen, Zweikopf hat zwei Gesichter wie tückische Wörter.
  // Für neue Lektionen geht es einfach von vorne los.
  const WESEN_REIHE = ["yeti", "antennen", "stielaugen", "raptor", "schnecke", "trex", "flugsaurier", "riesenmaul", "spinne", "zweikopf"];

  function zeichneWesen(lektionIndex, stufe, groesse) {
    const i = lektionIndex || 0, art = ARTEN[i % ARTEN.length];
    if (stufe <= 4) return zeichneMonster(art, stufe, "knuddel", groesse); // Ei, Risse, Schlüpfen, Baby wie bisher
    if (stufe === 5) { // Jungtier wie bisher, nur etwas kleiner
      return zeichneMonster(art, 5, "knuddel", groesse).replace(/^(<svg[^>]*>)([\s\S]*)(<\/svg>)$/, `$1<g transform="translate(30 56) scale(.86) translate(-30 -56)">$2</g>$3`);
    }
    const w = WESEN[WESEN_REIHE[i % WESEN_REIHE.length]];
    const bild = `<g class="koerper">${w.form(art.farbe, art.hell, ton(art.farbe, -.2))}</g>`, [kx, ky] = w.krone;
    const krone = stufe === 7
      ? `<g transform="translate(${kx} ${ky}) scale(.7) translate(-30 -12)"><path d="M21 17 l2 -11 l4 6 l3 -8 l3 8 l4 -6 l2 11 z" fill="#f5c518" ${R} stroke-width="1.3"/><circle cx="30" cy="5" r="1.6" fill="#e0457b"/></g>
         <g class="funkeln"><path d="M8 14 l1.5 3 l3 1.5 l-3 1.5 l-1.5 3 l-1.5 -3 l-3 -1.5 l3 -1.5 z" fill="#f5c518"/><path d="M52 22 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z" fill="#f5c518"/></g>`
      : "";
    return `<svg class="monster stufe${stufe}" viewBox="0 0 60 60" width="${groesse}" height="${groesse}" aria-hidden="true">
      <ellipse cx="30" cy="56.5" rx="16" ry="2.5" fill="${INK}" opacity=".12"/>${bild}${krone}</svg>`;
  }

  // Das Monster einer Lektion – ohne Text, nur das Wesen
  function lernmonster(z, lektionIndex, klein) {
    const stufe = monsterStufe(z), groesse = klein ? 64 : 80;
    const bild = zeichneWesen(lektionIndex, stufe, groesse);
    return `<div class="tier" title="${esc(STUFEN[stufe])}">${bild}</div>`;
  }

  /* ---------- Vorschau der Monster-Entwicklung ----------
     Nur zum Zeigen: Ein Schieberegler bewegt die Karten aller Lektionen
     ausgedacht durch den Karteikasten. Der echte Lernstand bleibt unberührt. */
  let vorschau = { an: false, wert: 0, timer: null };
  function vorschauVerteilung(l, i) {
    const z = [0, 0, 0, 0, 0, 0], p = vorschau.wert / 100, tempo = .85 + ((i * 37) % 10) / 40; // jede Lektion etwas anders schnell
    l.karten.forEach((k, j) => {
      const f = .8 + (((j * 7919 + i * 104729) % 97) / 97) * .45; // jede Karte etwas anders schnell
      z[Math.max(0, Math.min(GEKONNT, Math.floor(p * 7.6 * f * tempo)))]++;
    });
    return z;
  }
  function zeichneTiere() {
    document.querySelectorAll("#ansicht-start .mit-tier[data-lektion]").forEach((el) => {
      const i = Number(el.dataset.i), l = lektionen[el.dataset.lektion];
      const z = vorschau.an ? vorschauVerteilung(l, i) : verteilung(l.karten);
      el.innerHTML = lernmonster(z, i) + stapelAnzeige(z);
    });
    const w = $("vorschau-wert");
    if (w) w.textContent = vorschau.wert + " %";
  }
  function spieleVorschau() {
    clearInterval(vorschau.timer);
    if (vorschau.wert >= 100) vorschau.wert = 0;
    vorschau.timer = setInterval(() => {
      vorschau.wert = Math.min(100, vorschau.wert + 1);
      const r = $("vorschau-regler");
      if (r) r.value = vorschau.wert;
      zeichneTiere();
      if (vorschau.wert >= 100 || !vorschau.an) clearInterval(vorschau.timer);
    }, 70);
  }

  /* ---------- Startseite ---------- */
  function zeigeStart() {
    const html = KURSE.map((kurs) => {
      const alle = kurs.lektionen.flatMap((l) => lektionen[l.id].karten);
      const kachel = (l, i) => {
        const faellig = l.karten.filter(istFaellig).length, neu = l.karten.filter(istNeu).length;
        const gekonnt = verteilung(l.karten)[GEKONNT];
        let status;
        if (gekonnt === l.karten.length) status = "Alle Karten gekonnt!";
        else if (faellig) status = `<b>${faellig} fällig</b> · ${neu} neu`;
        else if (neu) status = `Nichts fällig · ${neu} neu`;
        else status = `Nächste Wiederholung: ${esc(schoenesDatum(naechstesDatum(l.karten)))}`;
        return `<article class="lektion">
          <h3>${esc(l.titel)}</h3>
          <p class="info">${esc(l.info)} · ${l.karten.length} Karten</p>
          <div class="mit-tier" data-lektion="${esc(l.id)}" data-i="${i}"></div>
          <p class="stand">${status}</p>
          <div class="knoepfe">
            <a class="knopf klein haupt" href="#lernen-${esc(l.id)}">Lernen</a>
            <a class="knopf klein" href="#liste-${esc(l.id)}">Wortliste</a>
          </div>
        </article>`;
      };
      const z = verteilung(alle);
      return `<div class="ordner"${kurs.farbe ? ` style="--set-farbe:${esc(kurs.farbe)}"` : ""}>
        <div class="ordner-kopf">
          <div><h2>${esc(kurs.titel)}</h2><p>${esc(kurs.untertitel || "")}</p></div>
          <p class="ordner-zahlen">${alle.length} Karten · ${alle.filter(istFaellig).length} fällig · ${z[GEKONNT]} gekonnt</p>
        </div>
        <div class="lektionen">${kurs.lektionen.map((l, i) => kachel(lektionen[l.id], i)).join("")}</div>
        <div class="zuruecksetzen">
          <button type="button" class="knopf klein" data-reset="${esc(kurs.id)}">Lernstand für „${esc(kurs.titel)}“ zurücksetzen</button>
        </div>
      </div>`;
    }).join("");
    const box = `<section class="vorschau${vorschau.an ? " an" : ""}" aria-label="Vorschau der Monster-Entwicklung">
      <label class="haken"><input type="checkbox" id="vorschau-an" ${vorschau.an ? "checked" : ""}> Monster-Entwicklung ausprobieren</label>
      <p class="vorschau-text">${vorschau.an
        ? "Vorschau: Die Zahlen oben sind ausgedacht. Dein echter Lernstand bleibt, wie er ist."
        : "Zeigt, wie die Monster wachsen, wenn du lernst. Ändert nichts an deinem Lernstand."}</p>
      ${vorschau.an ? `<div class="vorschau-regler">
        <span aria-hidden="true">🥚</span>
        <input type="range" id="vorschau-regler" min="0" max="100" step="1" value="${vorschau.wert}" aria-label="Ausgedachter Lernfortschritt">
        <span aria-hidden="true">👑</span>
        <output id="vorschau-wert">${vorschau.wert} %</output>
        <button type="button" class="knopf klein" id="vorschau-spielen">▶ Abspielen</button>
      </div>` : ""}
    </section>`;
    // Seitenkopf: Summe über alle Sets
    const gesamt = KURSE.flatMap((kurs) => kurs.lektionen.flatMap((l) => lektionen[l.id].karten));
    const kopf = `<div class="seiten-kopf">
      <h1 class="seiten-titel">Meine Karteikarten</h1>
      <div class="ordner-statistik">
        <div><span class="zahl">${gesamt.length}</span><span class="zahl-text">Karten</span></div>
        <div><span class="zahl">${gesamt.filter(istFaellig).length}</span><span class="zahl-text">heute fällig</span></div>
        <div><span class="zahl">${verteilung(gesamt)[GEKONNT]}</span><span class="zahl-text">gekonnt</span></div>
      </div>
    </div>`;
    $("ansicht-start").innerHTML = kopf + html + box;
    zeichneTiere();
  }

  /* ---------- Aussprache (Sprachausgabe des Browsers) ---------- */
  let stimmen = [];
  const ladeStimmen = () => { try { stimmen = speechSynthesis.getVoices(); } catch (e) {} pruefeStimme(); };
  const italienischeStimme = () =>
    stimmen.find((v) => /^it[-_]IT/i.test(v.lang) && /alice|federica|paola|luca|google|emma/i.test(v.name)) ||
    stimmen.find((v) => /^it/i.test(v.lang));
  function pruefeStimme() {
    if (!("speechSynthesis" in window)) {
      $("stimmen-info").textContent = "Dein Browser kann leider nichts vorlesen. Probier Safari oder Chrome.";
    } else if (stimmen.length && !italienischeStimme()) {
      $("stimmen-info").textContent = "Keine italienische Stimme gefunden. Auf dem Mac: Systemeinstellungen › Bedienungshilfen › Gesprochene Inhalte › Systemstimme › Stimmen verwalten › Italienisch hinzufügen.";
    }
  }
  if ("speechSynthesis" in window) {
    ladeStimmen();
    speechSynthesis.onvoiceschanged = ladeStimmen;
  }
  let letzterText = "", letzteZeit = 0;
  function sprich(text, knopf) {
    if (!("speechSynthesis" in window)) return;
    const sauber = text.replace(/\s\/\s/g, ", ").replace(/…/g, "").replace(/[()]/g, "");
    const langsam = text === letzterText && Date.now() - letzteZeit < 5000;
    letzterText = text; letzteZeit = Date.now();
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(sauber);
      u.lang = "it-IT";
      const v = italienischeStimme();
      if (v) u.voice = v;
      u.rate = langsam ? 0.6 : 0.9;
      if (knopf) {
        knopf.classList.add("spielt");
        u.onend = u.onerror = () => knopf.classList.remove("spielt");
      }
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------- Lernen: eine Sitzung pro Lektion ---------- */
  const lern = { lektion: null, schlange: [], karte: null, umgedreht: false, gesamt: 0, erledigt: 0, versucht: new Map(), weiter: 0, bleibt: 0 };
  lern.richtung = einstellung("richtung") || "it-de";
  lern.modus = einstellung("modus") || "karten"; // "karten" oder "tippen"
  $("block").value = einstellung("block") || "10";
  const blockGroesse = () => Number($("block").value) || 10;

  const mischen = (liste) => {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // Sitzung zusammenstellen: erst alle fälligen Karten, dann ein Block neuer Karten
  function starteSitzung(nurNeu) {
    const l = lern.lektion;
    const faellig = nurNeu ? [] : mischen(l.karten.filter(istFaellig)).sort((a, b) => stapelVon(a) - stapelVon(b));
    const neu = mischen(l.karten.filter(istNeu).slice(0, blockGroesse())); // neue Karten in der Reihenfolge der Liste
    lern.schlange = [...faellig, ...neu];
    lern.gesamt = lern.schlange.length;
    lern.erledigt = 0;
    lern.versucht = new Map(); // Karte → Ergebnis des ersten Versuchs in dieser Sitzung
    lern.weiter = 0;
    lern.bleibt = 0;
    $("fertig").hidden = true;
    $("karten-bereich").hidden = false;
    naechsteKarte();
  }

  function zeigeLernen(id) {
    const l = lektionen[id];
    if (!l) return (location.hash = "start");
    lern.lektion = l;
    $("lern-titel").textContent = l.titel;
    document.querySelectorAll("#richtungen button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.richtung === lern.richtung));
    document.querySelectorAll("[data-modus]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modus === lern.modus));
    const tippen = lern.modus === "tippen";
    $("karte").classList.toggle("tippmodus", tippen);
    $("richtungen").hidden = tippen;
    $("tipp-info").hidden = !tippen;
    $("tipp-form").hidden = !tippen;
    $("karten-knoepfe").hidden = tippen;
    $("tasten").hidden = tippen;
    starteSitzung(false);
  }

  function naechsteKarte() {
    if (!lern.schlange.length) return zeigeFertig();
    const k = lern.schlange.shift();
    lern.karte = k;
    const r = lern.modus === "tippen" ? "de-it" : lern.richtung === "mix" ? (Math.random() < 0.5 ? "it-de" : "de-it") : lern.richtung;
    k.frageIt = r === "it-de";
    const s = stapelVon(k);
    $("karte-stapel").textContent = (lern.versucht.has(k.key) ? "Nochmal · " : "") + STAPEL_NAMEN[s];
    $("karte-stapel").className = "stapel-marke s" + s;
    $("vorne-sprache").textContent = k.frageIt ? "Italienisch" : "Deutsch";
    $("hinten-sprache").textContent = k.frageIt ? "Deutsch" : "Italienisch";
    $("vorne-wort").textContent = k.frageIt ? k.it : k.de;
    // Rückseite erst nach dem Umdrehen füllen, damit man sie beim Drehen nicht durchscheinen sieht
    $("hinten-wort").textContent = "";
    $("hinten-hinweis").textContent = "";
    $("vorne-ton").hidden = !k.frageIt;
    setzeUmgedreht(false);
    aktualisiereZaehler();
    if (lern.modus === "tippen") neueTippKarte();
  }

  function fuelleRueckseite() {
    const k = lern.karte;
    $("hinten-wort").textContent = k.frageIt ? k.de : k.it;
    const hw = $("hinten-hinweis");
    hw.textContent = "";
    const z1 = document.createElement("span");
    z1.textContent = k.frageIt ? k.it : k.de; // klein darunter: die Frage
    hw.append(z1);
    if (k.hw) {
      hw.append(document.createElement("br"));
      const z = document.createElement("span");
      if (k.hw.startsWith("⚠")) z.className = "achtung";
      z.textContent = k.hw;
      hw.append(z);
    }
  }

  function setzeUmgedreht(an) {
    lern.umgedreht = an;
    if (an) fuelleRueckseite();
    $("karte").classList.toggle("umgedreht", an);
    $("btn-aufdecken").hidden = an;
    $("btn-nochmal").hidden = !an;
    $("btn-gewusst").hidden = !an;
  }

  function aktualisiereZaehler() {
    $("lern-zaehler").textContent = `${lern.erledigt} / ${lern.gesamt}`;
    $("lern-balken").style.width = (lern.gesamt ? (lern.erledigt / lern.gesamt) * 100 : 0) + "%";
  }

  // Die Karteikasten-Regel. Nur der ERSTE Versuch in einer Sitzung bewegt die Karte.
  function werte(k, richtig) {
    if (!lern.versucht.has(k.key)) {
      const vorher = stand[k.key] ? { ...stand[k.key] } : null;
      lern.versucht.set(k.key, { vorher, richtig });
      const s = vorher ? vorher.s : 1; // neue Karten starten auf Stapel 1
      if (richtig) {
        const neuS = s + 1;
        stand[k.key] = { s: neuS, f: neuS >= GEKONNT ? heute() : plusTage(ABSTAND_TAGE[neuS]), t: Date.now() };
        lern.weiter++;
      } else {
        stand[k.key] = { s, f: heute(), t: Date.now() };
        lern.bleibt++;
      }
      speichern();
    }
    if (richtig) lern.erledigt++;
    else lern.schlange.splice(Math.min(3, lern.schlange.length), 0, k); // kommt gleich nochmal
    aktualisiereZaehler();
  }

  // "Doch richtig": die letzte Falsch-Wertung zurücknehmen und als richtig zählen
  function korrigiereZuRichtig(k, warErsterVersuch) {
    const i = lern.schlange.indexOf(k);
    if (i >= 0) lern.schlange.splice(i, 1);
    const v = lern.versucht.get(k.key);
    if (warErsterVersuch && v) {
      if (v.vorher) stand[k.key] = v.vorher; else delete stand[k.key];
      lern.versucht.delete(k.key);
      lern.bleibt--;
      werte(k, true); // jetzt als richtiger erster Versuch: Karte rückt weiter
    } else {
      lern.erledigt++;
      aktualisiereZaehler();
    }
  }

  function antworte(gewusst) {
    if (!lern.umgedreht || !lern.karte) return;
    werte(lern.karte, gewusst);
    naechsteKarte();
  }

  /* ---------- Eintippen ---------- */
  // Vergleich: Groß-/Kleinschreibung egal, Satzzeichen egal, doppelte Leerzeichen egal,
  // ’ und ' gleich. Akzente und Artikel zählen!
  const normal = (t) => t.toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?¿¡…,;:]/g, "").replace(/\s+/g, " ").trim();
  function richtigeAntworten(k) {
    const loesungen = new Set([k.it]);
    // Was in Klammern steht, darf man weglassen: "la camera (da letto)"
    loesungen.add(k.it.replace(/\s*\([^)]*\)/g, ""));
    loesungen.add(k.it.replace(/[()]/g, ""));
    // "Benvenuto! / Benvenuta!" → eine Variante reicht, wenn Deutsch nur eine Bedeutung hat
    if (k.it.includes(" / ") && !k.de.includes(" / ")) k.it.split(" / ").forEach((t) => loesungen.add(t));
    return [...loesungen].map(normal);
  }
  let tipp = { geprueft: false, richtig: false, erster: false, nachtippen: false };
  const TIPP_PLATZHALTER = "Italienisch eintippen und Enter drücken";
  function neueTippKarte() {
    tipp = { geprueft: false, richtig: false, erster: false, nachtippen: false };
    const ein = $("tipp-eingabe");
    ein.value = "";
    ein.placeholder = TIPP_PLATZHALTER;
    $("btn-pruefen").textContent = "Prüfen";
    ein.readOnly = false;
    ein.className = "";
    $("rueckmeldung").hidden = true;
    $("tipp-knoepfe").hidden = true;
    $("btn-pruefen").hidden = false;
    ein.focus({ preventScroll: true });
  }
  function pruefe() {
    const k = lern.karte;
    if (!k) return;
    const ein = $("tipp-eingabe");
    if (tipp.nachtippen) return pruefeNachtippen();
    if (tipp.geprueft) return naechsteKarte();
    if (!ein.value.trim()) return ein.focus();
    tipp.geprueft = true;
    tipp.richtig = richtigeAntworten(k).includes(normal(ein.value));
    tipp.erster = !lern.versucht.has(k.key);
    ein.readOnly = true;
    ein.className = tipp.richtig ? "richtig" : "falsch";
    setzeUmgedreht(true);
    werte(k, tipp.richtig);
    const r = $("rueckmeldung");
    r.className = "rueckmeldung " + (tipp.richtig ? "richtig" : "falsch");
    const wohin = tipp.erster
      ? (tipp.richtig ? `Weiter auf ${STAPEL_NAMEN[stapelVon(k)]}.` : `Bleibt auf ${STAPEL_NAMEN[stapelVon(k)]} und kommt gleich nochmal.`)
      : (tipp.richtig ? "Diesmal geschafft." : "Kommt gleich nochmal.");
    r.innerHTML = tipp.richtig
      ? `<b>Richtig!</b>${esc(wohin)}`
      : `<b>Leider falsch.</b>Richtig ist: <strong>${esc(k.it)}</strong><br>Deine Antwort: <s>${esc(ein.value.trim())}</s><br>${esc(wohin)}`;
    r.hidden = false;
    $("tipp-knoepfe").hidden = false;
    $("btn-pruefen").hidden = !!tipp.richtig;
    $("btn-doch-richtig").hidden = tipp.richtig;
    $("btn-weiter").hidden = !tipp.richtig;
    if (!tipp.richtig) { // Nach einem Fehler: das Wort einmal richtig eintippen, dann geht es mit Enter weiter
      tipp.nachtippen = true;
      r.insertAdjacentHTML("beforeend", `<p class="nachtippen-text" id="nachtippen-text">Tippe das Wort jetzt einmal richtig ein. Mit Enter geht es dann weiter.</p>`);
      ein.value = "";
      ein.readOnly = false;
      ein.className = "nachtippen";
      ein.placeholder = "Richtiges Wort eintippen und Enter drücken";
      $("btn-pruefen").textContent = "Weiter";
    }
    $("tipp-knoepfe").scrollIntoView({ block: "nearest", behavior: "smooth" });
    sprich(k.it, null);
    ein.focus({ preventScroll: true });
  }
  function pruefeNachtippen() {
    const ein = $("tipp-eingabe"), k = lern.karte;
    if (!ein.value.trim()) return ein.focus();
    if (richtigeAntworten(k).includes(normal(ein.value))) return naechsteKarte(); // Lernstand ändert sich dadurch nicht
    ein.className = "nachtippen falsch";
    $("nachtippen-text").innerHTML = `Noch nicht ganz. Schau genau hin: <strong>${esc(k.it)}</strong>`;
    ein.select();
  }
  function dochRichtig() {
    const k = lern.karte;
    if (!k || !tipp.geprueft || tipp.richtig) return;
    tipp.richtig = true;
    korrigiereZuRichtig(k, tipp.erster);
    naechsteKarte();
  }

  /* ---------- Ende der Sitzung ---------- */
  function zeigeFertig() {
    $("karten-bereich").hidden = true;
    lern.karte = null;
    aktualisiereZaehler();
    const l = lern.lektion, f = $("fertig");
    const neuUebrig = l.karten.filter(istNeu).length;
    const naechster = Math.min(blockGroesse(), neuUebrig);
    const naechstesMal = naechstesDatum(l.karten);
    const alleGekonnt = verteilung(l.karten)[GEKONNT] === l.karten.length;
    const blockKnopf = neuUebrig ? `<button type="button" class="knopf haupt" id="btn-block">Nächster Block: ${naechster} neue Karten</button>` : "";
    const wann = alleGekonnt
      ? "Alle Karten dieser Lektion sind gekonnt. Complimenti!"
      : naechstesMal && naechstesMal > heute()
        ? `Nächste Wiederholung: ${esc(schoenesDatum(naechstesMal))}.`
        : "";
    if (lern.gesamt === 0) {
      f.innerHTML = `<h2>Für heute erledigt</h2>
        <p>In dieser Lektion ist gerade nichts fällig.</p><p>${wann}</p>
        <div class="mit-tier">${lernmonster(verteilung(l.karten), l.kurs.lektionen.findIndex((x) => x.id === l.id), true)}${stapelAnzeige(verteilung(l.karten))}</div>
        <div class="knoepfe">${blockKnopf}<a class="knopf" href="#start">Zur Übersicht</a></div>`;
    } else {
      f.innerHTML = `<h2>${lern.bleibt === 0 ? "Perfetto!" : "Brava!"}</h2>
        <p>Alle Karten dieser Runde waren einmal richtig.</p>
        <div class="ergebnis">
          <div><span class="zahl">${lern.weiter}</span><span class="zahl-text">einen Stapel weiter</span></div>
          <div><span class="zahl">${lern.bleibt}</span><span class="zahl-text">bleiben auf ihrem Stapel</span></div>
        </div>
        <div class="mit-tier">${lernmonster(verteilung(l.karten), l.kurs.lektionen.findIndex((x) => x.id === l.id), true)}${stapelAnzeige(verteilung(l.karten))}</div>
        <p>${wann}</p>
        <div class="knoepfe">${blockKnopf}<a class="knopf" href="#start">Zur Übersicht</a></div>`;
    }
    f.hidden = false;
    if ($("btn-block")) $("btn-block").onclick = () => starteSitzung(true);
  }

  /* ---------- Wortliste ---------- */
  function zeigeListe(id) {
    const l = lektionen[id];
    if (!l) return (location.hash = "start");
    lern.lektion = l;
    $("liste-titel").textContent = l.titel;
    $("liste-lernen").href = "#lernen-" + l.id;
    $("liste-balken").innerHTML = `<div class="mit-tier">${lernmonster(verteilung(l.karten), l.kurs.lektionen.findIndex((x) => x.id === l.id), true)}${stapelAnzeige(verteilung(l.karten))}</div>`;
    $("suche").value = "";
    fuelleListe();
  }
  function fuelleListe() {
    const l = lern.lektion, q = $("suche").value.trim().toLowerCase();
    const karten = l.karten.filter((k) => !q || (k.it + " " + k.de + " " + k.hw).toLowerCase().includes(q));
    $("liste-inhalt").innerHTML = karten.length
      ? karten.map((k) => {
          const s = stapelVon(k), z = stand[k.key];
          const ab = z && s < GEKONNT && z.f > heute() ? ` · ab ${esc(schoenesDatum(z.f).split(",")[0])}` : "";
          return `<tr>
          <td>${esc(k.it)}</td>
          <td>${esc(k.de)}</td>
          <td class="hw">${esc(k.hw)}</td>
          <td><span class="chip s${s}">${STAPEL_NAMEN[s]}${ab}</span></td>
          <td><button type="button" class="ton" data-it="${esc(k.it)}" aria-label="Aussprache anhören">${LAUTSPRECHER}</button></td>
        </tr>`;
        }).join("")
      : `<tr><td colspan="5">Nichts gefunden.</td></tr>`;
  }

  /* ---------- Lernstand zurücksetzen (mit Sicherheitsabfrage) ---------- */
  let resetKurs = null;
  function frageReset(kursId) {
    const kurs = KURSE.find((k) => k.id === kursId);
    if (!kurs) return;
    resetKurs = kurs;
    $("dialog-text").textContent = `Alle Karten in „${kurs.titel}“ werden wieder neu. Das kann man nicht rückgängig machen.`;
    $("dialog").hidden = false;
    $("dialog-nein").focus();
  }
  function fuehreResetAus() {
    if (!resetKurs) return;
    const weg = resetKurs.lektionen.flatMap((l) => lektionen[l.id].karten.map((k) => k.key)).filter((key) => stand[key]);
    if (window.Konto) Konto.merkeGeloescht(weg); // damit andere Geräte den Reset mitbekommen
    weg.forEach((key) => delete stand[key]);
    speichern();
    resetKurs = null;
    $("dialog").hidden = true;
    zeigeStart();
  }

  /* ---------- Navigation über die Adresse (#start, #lernen-…, #liste-…) ---------- */
  function navigiere() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const h = location.hash.slice(1) || "start";
    const zeige = (welche) => ["start", "lernen", "liste"].forEach((n) => ($("ansicht-" + n).hidden = n !== welche));
    if (h.startsWith("lernen-")) { zeige("lernen"); zeigeLernen(h.slice(7)); }
    else if (h.startsWith("liste-")) { zeige("liste"); zeigeListe(h.slice(6)); }
    else { zeige("start"); zeigeStart(); }
    window.scrollTo(0, 0);
  }

  /* ---------- Klicks und Tasten ---------- */
  $("vorne-ton").innerHTML = LAUTSPRECHER;
  $("hinten-ton").innerHTML = LAUTSPRECHER;
  $("karte").addEventListener("click", () => { if (lern.modus !== "tippen") setzeUmgedreht(!lern.umgedreht); });
  $("vorne-ton").addEventListener("click", (e) => { e.stopPropagation(); if (lern.karte) sprich(lern.karte.it, e.currentTarget); });
  $("hinten-ton").addEventListener("click", (e) => { e.stopPropagation(); if (lern.karte) sprich(lern.karte.it, e.currentTarget); });
  $("btn-aufdecken").addEventListener("click", () => setzeUmgedreht(true));
  $("btn-nochmal").addEventListener("click", () => antworte(false));
  $("btn-gewusst").addEventListener("click", () => antworte(true));
  document.querySelectorAll("[data-modus]").forEach((b) =>
    b.addEventListener("click", () => {
      lern.modus = b.dataset.modus;
      einstellung("modus", lern.modus);
      zeigeLernen(lern.lektion.id);
    })
  );
  document.querySelectorAll("#richtungen button").forEach((b) =>
    b.addEventListener("click", () => {
      lern.richtung = b.dataset.richtung;
      einstellung("richtung", lern.richtung);
      zeigeLernen(lern.lektion.id);
    })
  );
  $("block").addEventListener("change", () => {
    einstellung("block", $("block").value);
    zeigeLernen(lern.lektion.id);
  });
  $("tipp-form").addEventListener("submit", (e) => { e.preventDefault(); pruefe(); });
  $("btn-weiter").addEventListener("click", () => naechsteKarte());
  $("btn-doch-richtig").addEventListener("click", dochRichtig);
  document.querySelectorAll(".akzente button").forEach((b) =>
    b.addEventListener("click", () => {
      const ein = $("tipp-eingabe");
      if (ein.readOnly) return;
      const a = ein.selectionStart ?? ein.value.length, z = ein.selectionEnd ?? ein.value.length;
      ein.value = ein.value.slice(0, a) + b.textContent + ein.value.slice(z);
      ein.focus();
      ein.setSelectionRange(a + 1, a + 1);
    })
  );
  $("suche").addEventListener("input", fuelleListe);
  $("liste-inhalt").addEventListener("click", (e) => {
    const b = e.target.closest(".ton");
    if (b) sprich(b.dataset.it, b);
  });
  $("ansicht-start").addEventListener("click", (e) => {
    const b = e.target.closest("[data-reset]");
    if (b) frageReset(b.dataset.reset);
    if (e.target.closest("#vorschau-spielen")) spieleVorschau();
  });
  $("ansicht-start").addEventListener("input", (e) => {
    if (e.target.id === "vorschau-regler") { clearInterval(vorschau.timer); vorschau.wert = Number(e.target.value); zeichneTiere(); }
  });
  $("ansicht-start").addEventListener("change", (e) => {
    if (e.target.id === "vorschau-an") { vorschau.an = e.target.checked; clearInterval(vorschau.timer); setTimeout(() => { zeigeStart(); if (vorschau.an) $("vorschau-regler").focus({ preventScroll: true }); }); }
  });
  $("dialog-nein").addEventListener("click", () => { $("dialog").hidden = true; resetKurs = null; });
  $("dialog-ja").addEventListener("click", fuehreResetAus);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("dialog").hidden) { $("dialog").hidden = true; resetKurs = null; return; }
    if ($("ansicht-lernen").hidden || !lern.karte || e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || lern.modus === "tippen") return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); setzeUmgedreht(!lern.umgedreht); }
    else if (e.key === "ArrowLeft") antworte(false);
    else if (e.key === "ArrowRight") antworte(true);
    else if (e.key.toLowerCase() === "a" && (lern.karte.frageIt || lern.umgedreht)) sprich(lern.karte.it, null);
  });

  window.addEventListener("hashchange", navigiere);
  navigiere();
}
