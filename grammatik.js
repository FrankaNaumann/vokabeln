/*
  grammatik.js = was auf der Grammatik-Seite passiert.

  Logik der Reiter (wie Stufen einer Treppe):
  - Klick auf B1 → du siehst A1 + A2 + B1.
  - Klick auf einen schon gewählten Reiter → die Stufe darunter bleibt übrig
    (A2 abwählen = nur noch A1).
  - Der Stempel "Exam" ist nur bei genau A1 da. Er graut Themen aus,
    die nicht im Midterm drankommen.
  Die Auswahl merkt sich der Browser (localStorage).
*/

// Damit der Anmelden-Knopf (konto.js) auch hier funktioniert: Zugriff auf den
// Lernstand der Karteikarten (gleicher Speicher wie in app.js).
if (!window.Lernstand) {
  const LERN = "vokabeln-karteikasten-v2";
  window.Lernstand = {
    holen: () => { try { return JSON.parse(localStorage.getItem(LERN)) || {}; } catch (e) { return {}; } },
    ersetzen: (neu) => { try { localStorage.setItem(LERN, JSON.stringify(neu)); } catch (e) {} }
  };
}

(function () {
  const { KATEGORIEN, THEMEN } = window.GRAMMATIK;
  const LEVEL = [
    { id: "A1", farbe: "#0f5c9a" },
    { id: "A2", farbe: "#2a6f60" },
    { id: "B1", farbe: "#6e4596" },
    { id: "B2", farbe: "#9b3462" }
  ];
  const SPEICHER = "grammatik-auswahl-v1";

  let zustand = { max: "A1", exam: false };
  try { Object.assign(zustand, JSON.parse(localStorage.getItem(SPEICHER) || "{}")); } catch (e) {}

  const reiterBox = document.getElementById("gr-reiter");
  const blatt = document.getElementById("gr-blatt");
  const stempel = document.getElementById("gr-stempel");
  const info = document.getElementById("gr-info");
  const inhalt = document.getElementById("gr-inhalt");

  // Kleiner Helfer: Element bauen
  function el(tag, klasse, text) {
    const e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text != null) e.textContent = text;
    return e;
  }

  // Text mit [Markierung] → Elemente (das in Klammern bekommt den Textmarker)
  function markiert(text) {
    const frag = document.createDocumentFragment();
    String(text).split(/(\[[^\]]*\])/).forEach((teil) => {
      if (!teil) return;
      if (teil.startsWith("[") && teil.endsWith("]")) frag.appendChild(el("mark", "gr-mark", teil.slice(1, -1)));
      else frag.appendChild(document.createTextNode(teil));
    });
    return frag;
  }

  function levelIndex(id) { return LEVEL.findIndex((l) => l.id === id); }

  function klickLevel(i) {
    const jetzt = zustand.max ? levelIndex(zustand.max) : -1;
    zustand.max = i <= jetzt ? (i > 0 ? LEVEL[i - 1].id : null) : LEVEL[i].id;
    if (zustand.max !== "A1") zustand.exam = false;
    zeichnen();
  }

  function zeichneReiter() {
    reiterBox.textContent = "";
    const jetzt = zustand.max ? levelIndex(zustand.max) : -1;
    LEVEL.forEach((l, i) => {
      const an = i <= jetzt;
      const b = el("button", "gr-tab" + (an ? " an" : "") + (i === jetzt ? " oben" : ""));
      b.type = "button";
      b.style.setProperty("--tab", l.farbe);
      b.style.setProperty("--stufe", i);
      b.setAttribute("aria-pressed", an ? "true" : "false");
      const kasten = el("span", "gr-haken");
      kasten.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.append(kasten, el("span", "gr-tab-name", l.id));
      b.addEventListener("click", () => klickLevel(i));
      reiterBox.appendChild(b);
    });
  }

  function zeichneArtikel(art) {
    const g = el("div", "gr-art");
    ["Singular", "Plural", "unbestimmt"].forEach((k) => g.appendChild(el("div", "gr-art-kopf", k)));
    art.forEach((gesch) => {
      const t = el("div", "gr-art-gesch", gesch.geschlecht);
      g.appendChild(t);
      gesch.gruppen.forEach((gr) => {
        gr.faelle.forEach((f, j) => {
          const s = el("div", "gr-art-sing");
          s.append(el("b", "gr-art-art", f.art + " "), markiert(f.wort), el("span", "gr-art-fall", f.fall));
          g.appendChild(s);
          if (j === 0) {
            const p = el("div", "gr-art-plural");
            p.style.gridRow = "span " + gr.faelle.length;
            p.innerHTML = '<svg viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1 Q6 1 6 8 L6 42 Q6 50 11 50 Q6 50 6 58 L6 92 Q6 99 1 99" fill="none" stroke="currentColor" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
            const innen = el("span", "gr-art-pl-innen");
            innen.append(el("b", "gr-art-art", gr.plural + " "), markiert(gr.pluralWort));
            p.appendChild(innen);
            g.appendChild(p);
          }
          const u = el("div", "gr-art-unb");
          u.append(el("b", "gr-art-art", f.unbest + " "), markiert(f.wort));
          g.appendChild(u);
        });
      });
    });
    return g;
  }

  function zeichneTabelle(t) {
    const tab = el("div", "gr-konj");
    tab.style.setProperty("--spalten", t.kopf.length);
    if (t.kopf.length >= 3 && t.zeilen.some((z) => z.slice(1).join("").replace(/[\[\]]/g, "").length > 30)) tab.dataset.viele = "";
    tab.appendChild(el("div", "gr-konj-kopf", ""));
    t.kopf.forEach((k) => tab.appendChild(el("div", "gr-konj-kopf", k)));
    t.zeilen.forEach((z) => {
      tab.appendChild(el("div", "gr-konj-person", z[0]));
      z.slice(1).forEach((f) => { const c = el("div", "gr-konj-form"); c.appendChild(markiert(f)); tab.appendChild(c); });
    });
    return tab;
  }

  function zeichneThema(t, kat) {
    const box = el("article", "gr-thema" + (zustand.exam && !t.exam ? " grau" : ""));
    const kopf = el("header", "gr-thema-kopf");
    kopf.append(el("h3", "gr-thema-titel", t.titel), el("span", "gr-thema-level", t.level));
    box.appendChild(kopf);
    const rumpf = el("div", "gr-thema-rumpf");
    if (t.artikel) rumpf.appendChild(zeichneArtikel(t.artikel));
    (t.tabellen || []).forEach((tab) => rumpf.appendChild(zeichneTabelle(tab)));
    if (t.zeilen && t.zeilen.length) {
      const z = el("div", "gr-zeilen");
      t.zeilen.forEach(([k, v]) => {
        z.appendChild(el("div", "gr-schluessel", k));
        const w = el("div", "gr-wert"); w.appendChild(markiert(v)); z.appendChild(w);
      });
      rumpf.appendChild(z);
    }
    box.appendChild(rumpf);
    return box;
  }

  function zeichnen() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(zustand)); } catch (e) {}
    zeichneReiter();
    const jetzt = zustand.max ? levelIndex(zustand.max) : -1;
    const farbe = jetzt >= 0 ? LEVEL[jetzt].farbe : "#c9b48a";
    blatt.style.setProperty("--blatt", farbe);

    stempel.hidden = zustand.max !== "A1";
    stempel.classList.toggle("an", zustand.exam);
    stempel.setAttribute("aria-pressed", zustand.exam ? "true" : "false");

    const sichtbar = THEMEN.filter((t) => levelIndex(t.level) <= jetzt);
    inhalt.textContent = "";
    if (!sichtbar.length) {
      info.textContent = "Kein Niveau gewählt";
      return;
    }
    const examZahl = sichtbar.filter((t) => t.exam).length;
    info.textContent = "Spickzettel " + (jetzt === 0 ? "A1" : "A1–" + zustand.max) + " · " + sichtbar.length + " Themen" +
      (zustand.exam ? " · davon " + examZahl + " im Kurs behandelt" : "");

    KATEGORIEN.forEach((kat) => {
      const themen = sichtbar.filter((t) => t.kat === kat.id);
      if (!themen.length) return;
      const spalte = el("section", "gr-kat");
      spalte.style.setProperty("--kat", kat.farbe);
      spalte.dataset.kat = kat.id;
      const k = el("h2", "gr-kat-kopf");
      k.append(el("span", "", kat.name), el("span", "gr-kat-zahl", themen.length === 1 ? "1 Thema" : themen.length + " Themen"));
      // Überschrift und erstes Thema in einen Block, damit die Überschrift nie allein am Spaltenende steht
      const anfang = el("div", "gr-kat-anfang");
      anfang.append(k, zeichneThema(themen[0], kat));
      spalte.appendChild(anfang);
      themen.slice(1).forEach((t) => spalte.appendChild(zeichneThema(t, kat)));
      inhalt.appendChild(spalte);
    });
  }

  stempel.addEventListener("click", () => { zustand.exam = !zustand.exam; zeichnen(); });
  zeichnen();
})();
