# Deine Karteikarten-Website: so ist sie gebaut

Eine Website besteht hier aus fünf einfachen Textdateien. Du kannst jede mit einem Texteditor öffnen (auf dem Mac z. B. mit „Visual Studio Code“, kostenlos).

| Datei | Wofür | Vergleich |
|---|---|---|
| `index.html` | Das Gerüst: welche Bereiche es gibt (Kopfzeile, Karte, Knöpfe, Liste) | Der Rohbau eines Hauses |
| `style.css` | Das Aussehen: Farben, Schriften, Abstände, Karopapier-Hintergrund | Farbe und Möbel |
| `app.js` | Das Verhalten: Karten mischen, umdrehen, Lernstand merken, vorlesen | Strom und Wasser |
| `vokabeln.js` | Deine Vokabeln, sortiert in Ordner und Lektionen | Der Inhalt der Schränke |
| `konto.js` | Anmelden und Lernstand mit dem Server abgleichen | Der Briefkasten nach draußen |

## Neue Vokabeln eintragen
Öffne `vokabeln.js`, such dir die passende Lektion und kopiere eine Zeile:

```
["la chiave", "der Schlüssel", "Hinweis, optional"],
```

Ein Komma am Ende jeder Zeile nicht vergessen. Ein ⚠ am Anfang des Hinweises färbt ihn rot.

## Neuen Ordner anlegen (z. B. für das Finale)
Ganz unten in `vokabeln.js` steht ein vorbereiteter Block „finale“. Entferne die Zeichen `/*` und `*/` drumherum und füll die Lektionen.

## Lokal ausprobieren
Alle fünf Dateien in einen Ordner legen und `index.html` doppelklicken. Sie öffnet sich im Browser.

## Lernstand und Konto
Was du „gewusst“ hast, merkt sich zuerst dein Browser. Bist du angemeldet (Knopf oben rechts), wird es zusätzlich auf deinem PocketBase-Server gespeichert (https://base.franka.robbb.in) und mit deinen anderen Geräten abgeglichen. Pro Karte gewinnt dabei das, was zuletzt geändert wurde.

- `konto.js` enthält alles zum Anmelden und Abgleichen. Die Server-Adresse steht dort ganz oben (`SERVER`).
- Auf dem Server gibt es zwei Tabellen: `users` (Konten mit Benutzername + Passwort) und `progress` (pro Person eine Zeile mit dem Lernstand im Feld `stand`).
- Die API-Regeln von `progress` sorgen dafür, dass jeder nur seine eigene Zeile sehen und ändern kann.
- Ohne Anmeldung funktioniert alles wie vorher, nur eben nur in diesem Browser.

## Das Design ändern
Das Design „Mare“ steht in `style.css` ganz oben als kurzes „Rezept“ aus Variablen, zum Beispiel:

```
--kopf-bg: ...   Farbe der Kopfzeile
--rot: ...       Akzentfarbe (Kartenrand, Fortschrittsbalken)
--knopf: ...     Farbe der Knöpfe
--richtig / --falsch: Farben beim Eintippen
--titel-schrift: Schrift für Überschriften und Vokabeln
--ecken: 14px    wie rund die Karten sind
```

`light-dark(#hell, #dunkel)` heißt: erste Farbe im hellen Modus, zweite im dunklen.

## Eintipp-Modus: was zählt als richtig?
- Groß- und Kleinschreibung ist egal, Satzzeichen (. ! ? ,) und doppelte Leerzeichen auch.
- Akzente zählen (è ≠ e), Artikel auch (la pentola, nicht nur pentola).
- Was in Klammern steht, darf man weglassen: „la camera“ reicht für „la camera (da letto)“.
- Bei „Benvenuto! / Benvenuta!“ reicht eine Variante.
- Falsch getippt? Die Karte zählt als falsch. Danach tippst du das Wort einmal richtig ab, und erst dann bringt dich Enter zur nächsten Karte. Das Abtippen ändert den Stapel nicht.
- Mit „Doch richtig“ kannst du eine Karte von Hand als gewusst markieren.

## Karteikasten: so wandern die Karten
| Stapel | Wann wieder dran? |
|---|---|
| Neu / Stapel 1 | sofort |
| Stapel 2 | 1 Tag später |
| Stapel 3 | 3 Tage später |
| Stapel 4 | 8 Tage später |
| Gekonnt | nie mehr |

- Richtig → eine Stufe weiter. Falsch → bleibt auf seinem Stapel und kommt in derselben Runde nochmal, bis du sie einmal richtig hattest. Dieser zweite Versuch bewegt die Karte nicht.
- Eine Runde: zuerst alle fälligen Karten der Lektion, danach ein Block neuer Karten. Die Blockgröße stellst du oben in der Lektion ein.
- Karteikarten-Modus und Eintippen, beide Richtungen: alles zählt für denselben Stand.
- Die Abstände stehen in `app.js` ganz oben bei `ABSTAND_TAGE`.

## Lernmonster
Jede Lektion hat ein eigenes Wesen. Es wächst mit dem Durchschnitt deiner Stapel:
Ei → Ei mit Rissen → schlüpft → Baby → Jungtier → erwachsen (erst wenn alle Karten mindestens auf Stapel 4 sind) → mit Krone (alles gekonnt).
Welches Wesen zu welcher Lektion gehört, steht in app.js in der Liste WESEN_REIHE. Für eine neue Lektion geht die Liste wieder von vorne los.
Unten auf der Startseite kannst du mit „Monster-Entwicklung ausprobieren“ einen Schieberegler einschalten. Er zeigt ausgedachte Zahlen und ändert nichts an deinem Lernstand.

## Grammatik-Spickzettel

Die Seite `grammatik.html` zeigt den Spickzettel im Karteikasten-Design.

- **Inhalt:** `grammatik-daten.js`. Jedes Thema hat Kategorie, Level (A1–B2), `exam: true` (kommt im Midterm dran), Titel und Zeilen `["Schlüssel", "Text"]`. Was in `[eckigen Klammern]` steht, bekommt den Textmarker – bitte sparsam.
- **Aussehen:** `grammatik.css`. **Reiter-Logik:** `grammatik.js`.
