/* =====================================================================
   konto.js – Anmelden und Lernstand mit dem PocketBase-Server abgleichen.

   So funktioniert es:
   1. Du meldest dich mit Benutzername + Passwort an. Der Server gibt dafür
      einen "Token" zurück: eine Art Eintrittsband. Den merkt sich der Browser,
      damit du nicht jedes Mal neu eingeben musst.
   2. Beim Abgleichen holt die Website deinen Lernstand vom Server, legt ihn
      mit dem Lernstand in diesem Browser zusammen und schickt das Ergebnis
      zurück. Pro Karte gewinnt der Eintrag, der zuletzt geändert wurde
      (dafür gibt es den Zeitstempel "t" in app.js).
   3. Abgeglichen wird: beim Öffnen der Seite, kurz nachdem du eine Karte
      beantwortet hast, und wenn du zum Tab zurückkehrst.

   Auf dem Server liegt pro Person genau eine Zeile in der Tabelle "progress"
   mit dem Feld "stand" = { karten: {...}, geloescht: {...} }.
   "geloescht" merkt sich, welche Karten du zurückgesetzt hast (und wann),
   damit ein anderes Gerät sie nicht wieder zurückbringt.
   ===================================================================== */
const Konto = (() => {
  const SERVER = "https://base.franka.robbb.in";
  const KONTO_SPEICHER = "vok-konto";          // Token + Benutzername
  const GELOESCHT_SPEICHER = "vok-geloescht";  // zurückgesetzte Karten
  const $ = (id) => document.getElementById(id);
  // Kleine Strich-Symbole (SVG = Bild aus Linien, färbt sich wie der Text)
  const svg = (inhalt) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
  const PERSON = svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>');
  const AUGE = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
  const AUGE_ZU = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>');

  let konto = lies(KONTO_SPEICHER);            // { token, id, name } oder null
  let geloescht = lies(GELOESCHT_SPEICHER) || {};
  let datensatzId = null;                      // id der eigenen Zeile in "progress"
  let laeuft = null, nochmal = false, timer = null;

  function lies(name) { try { return JSON.parse(localStorage.getItem(name)); } catch (e) { return null; } }
  function schreib(name, wert) { try { wert == null ? localStorage.removeItem(name) : localStorage.setItem(name, JSON.stringify(wert)); } catch (e) {} }

  /* ---------- Mit dem Server sprechen ---------- */
  // fetch = "hol mir etwas aus dem Internet". Wir schicken JSON hin und bekommen JSON zurück.
  async function anfrage(methode, pfad, daten) {
    const kopf = { "Content-Type": "application/json" };
    if (konto) kopf.Authorization = konto.token;
    const antwort = await fetch(SERVER + pfad, { method: methode, headers: kopf, body: daten ? JSON.stringify(daten) : undefined });
    const inhalt = await antwort.json().catch(() => ({}));
    if (!antwort.ok) { const f = new Error(inhalt.message || "Fehler"); f.status = antwort.status; f.daten = inhalt.data || {}; throw f; }
    return inhalt;
  }

  async function anmelden(name, passwort) {
    const a = await anfrage("POST", "/api/collections/users/auth-with-password", { identity: name, password: passwort });
    konto = { token: a.token, id: a.record.id, name: a.record.username };
    schreib(KONTO_SPEICHER, konto);
    datensatzId = null;
    await abgleichen();
  }

  async function registrieren(name, passwort) {
    await anfrage("POST", "/api/collections/users/records", { username: name, password: passwort, passwordConfirm: passwort });
    await anmelden(name, passwort);
  }

  async function abmelden() {
    await abgleichen().catch(() => {});        // vorher noch einmal sichern
    konto = null; datensatzId = null;
    schreib(KONTO_SPEICHER, null);
    geloescht = {}; schreib(GELOESCHT_SPEICHER, null);
    window.Lernstand.ersetzen({});            // nächste Person startet leer
    zeigeStatus();
  }

  // Beim Öffnen: Ist das Eintrittsband noch gültig? Dann gibt's ein frisches.
  async function erneuern() {
    try {
      const a = await anfrage("POST", "/api/collections/users/auth-refresh");
      konto.token = a.token;
      schreib(KONTO_SPEICHER, konto);
    } catch (e) {
      if (e.status === 401 || e.status === 403 || e.status === 404) {
        konto = null; schreib(KONTO_SPEICHER, null);
        status = "Bitte neu anmelden";
      }
      throw e;
    }
  }

  /* ---------- Zusammenführen: pro Karte gewinnt das Neuere ---------- */
  function zusammenfuehren(lokal, lokalWeg, server, serverWeg) {
    const karten = {}, weg = {};
    const schluessel = new Set([...Object.keys(lokal), ...Object.keys(server), ...Object.keys(lokalWeg), ...Object.keys(serverWeg)]);
    for (const k of schluessel) {
      const a = lokal[k], b = server[k];
      const eintrag = !a ? b : !b ? a : (b.t || 0) > (a.t || 0) ? b : a;
      const wegSeit = Math.max(lokalWeg[k] || 0, serverWeg[k] || 0);
      if (eintrag && (eintrag.t || 0) >= wegSeit) karten[k] = eintrag;
      else if (wegSeit) weg[k] = wegSeit;
    }
    return { karten, weg };
  }
  const sortiert = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));

  /* ---------- Abgleichen ---------- */
  let status = "";
  async function abgleichen() {
    if (!konto) return;
    if (laeuft) { nochmal = true; return laeuft; }  // läuft schon: danach noch einmal
    laeuft = (async () => {
      zeigeStatus("Gleiche ab …");
      try {
        const liste = await anfrage("GET", "/api/collections/progress/records?perPage=1");
        const zeile = liste.items[0];
        const serverStand = (zeile && zeile.stand) || {};
        datensatzId = zeile ? zeile.id : null;

        const { karten, weg } = zusammenfuehren(window.Lernstand.holen(), geloescht, serverStand.karten || {}, serverStand.geloescht || {});
        if (sortiert(karten) !== sortiert(window.Lernstand.holen())) window.Lernstand.ersetzen(karten);
        geloescht = weg; schreib(GELOESCHT_SPEICHER, geloescht);

        const neu = { karten, geloescht: weg };
        const gleich = zeile && sortiert(karten) === sortiert(serverStand.karten || {}) && sortiert(weg) === sortiert(serverStand.geloescht || {});
        if (!gleich) {
          if (datensatzId) await anfrage("PATCH", "/api/collections/progress/records/" + datensatzId, { stand: neu });
          else datensatzId = (await anfrage("POST", "/api/collections/progress/records", { user: konto.id, stand: neu })).id;
        }
        status = "✓ gespeichert";
      } catch (e) {
        if (e.status === 401 || e.status === 403) { konto = null; schreib(KONTO_SPEICHER, null); status = "Bitte neu anmelden"; }
        else status = e.status ? "Fehler beim Speichern" : "Offline: wird später gespeichert";
      }
      zeigeStatus();
    })();
    try { await laeuft; } finally {
      laeuft = null;
      if (nochmal) { nochmal = false; abgleichen(); }
    }
  }

  /* ---------- Was app.js aufruft ---------- */
  // Nach jeder beantworteten Karte: 3 Sekunden warten, dann abgleichen
  // (so wird nicht nach jeder einzelnen Karte sofort gesendet).
  function geaendert() {
    if (!konto) return;
    clearTimeout(timer);
    timer = setTimeout(abgleichen, 3000);
  }
  // Beim Zurücksetzen: merken, welche Karten wann gelöscht wurden.
  function merkeGeloescht(schluessel) {
    const jetzt = Date.now();
    schluessel.forEach((k) => (geloescht[k] = jetzt));
    schreib(GELOESCHT_SPEICHER, geloescht);
  }

  /* ---------- Anzeige: Knopf oben rechts und Anmelde-Fenster ---------- */
  function zeigeStatus(text) {
    const k = $("konto-knopf");
    if (!k) return;
    if (konto) k.innerHTML = `${PERSON}<span>${konto.name} · ${text || status || "angemeldet"}</span>`; // name ist nur a–z, 0–9, _
    else k.textContent = status === "Bitte neu anmelden" ? "Bitte neu anmelden" : "Anmelden";
    $("fuss-speicher").textContent = konto
      ? `Angemeldet als ${konto.name}: Dein Lernstand wird auf deinem Server gespeichert und auf allen Geräten abgeglichen.`
      : "Nicht angemeldet: Dein Lernstand wird nur in diesem Browser gespeichert.";
  }

  function oeffneFenster() {
    $("konto-fehler").hidden = true;
    $("konto-form").hidden = !!konto;
    $("konto-angemeldet").hidden = !konto;
    $("konto-titel").textContent = konto ? "Dein Konto" : "Anmelden";
    if (konto) $("konto-text").textContent = `Du bist als „${konto.name}“ angemeldet. ${status}`;
    $("konto-dialog").hidden = false;
    (konto ? $("konto-schliessen2") : $("konto-name")).focus();
  }
  const schliesseFenster = () => ($("konto-dialog").hidden = true);

  // PocketBase-Fehlermeldungen in verständliches Deutsch übersetzen
  function fehlertext(e, neu) {
    if (!e.status) return "Keine Verbindung zum Server. Bist du online?";
    if (e.daten.username) return e.daten.username.code === "validation_not_unique"
      ? "Diesen Benutzernamen gibt es schon. Wähl bitte einen anderen."
      : "Benutzername: mindestens 3 Zeichen, nur a–z, 0–9 und _.";
    if (e.daten.password) return "Das Passwort muss mindestens 6 Zeichen haben.";
    if (!neu && e.status === 400) return "Benutzername oder Passwort stimmt nicht.";
    return "Das hat nicht geklappt (" + e.message + ").";
  }

  async function absenden(neu) {
    const name = $("konto-name").value.trim().toLowerCase();
    const pw = $("konto-passwort").value;
    if (!name || !pw) { zeigeFehler("Bitte Benutzername und Passwort eintragen."); return; }
    $("konto-form").querySelectorAll("button").forEach((b) => (b.disabled = true));
    try {
      await (neu ? registrieren(name, pw) : anmelden(name, pw));
      $("konto-passwort").value = "";
      schliesseFenster();
    } catch (e) {
      zeigeFehler(fehlertext(e, neu));
    }
    $("konto-form").querySelectorAll("button").forEach((b) => (b.disabled = false));
  }
  function zeigeFehler(t) { $("konto-fehler").textContent = t; $("konto-fehler").hidden = false; }

  function start() {
    $("konto-knopf").addEventListener("click", oeffneFenster);
    // Auge: Passwort zeigen oder verstecken
    $("konto-auge").innerHTML = AUGE;
    $("konto-auge").addEventListener("click", () => {
      const feld = $("konto-passwort"), zeigen = feld.type === "password";
      feld.type = zeigen ? "text" : "password";
      $("konto-auge").innerHTML = zeigen ? AUGE_ZU : AUGE;
      $("konto-auge").setAttribute("aria-label", zeigen ? "Passwort verstecken" : "Passwort anzeigen");
      $("konto-auge").setAttribute("aria-pressed", String(zeigen));
    });
    $("konto-form").addEventListener("submit", (e) => { e.preventDefault(); absenden(false); });
    $("konto-neu").addEventListener("click", () => absenden(true));
    $("konto-schliessen").addEventListener("click", schliesseFenster);
    $("konto-schliessen2").addEventListener("click", schliesseFenster);
    $("konto-jetzt").addEventListener("click", async () => { await abgleichen(); oeffneFenster(); });
    $("konto-abmelden").addEventListener("click", async () => { await abmelden(); schliesseFenster(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") schliesseFenster(); });
    // Tab wieder sichtbar → Neues vom anderen Gerät holen. Tab wird verlassen → sichern.
    document.addEventListener("visibilitychange", () => { if (konto) { clearTimeout(timer); abgleichen(); } });
    zeigeStatus();
    if (konto) erneuern().then(abgleichen, () => zeigeStatus());
  }
  document.addEventListener("DOMContentLoaded", start);

  return { geaendert, merkeGeloescht };
})();
window.Konto = Konto; // damit app.js "Konto" findet
