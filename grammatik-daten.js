/*
  grammatik-daten.js = der Inhalt deines Grammatik-Spickzettels.

  So ist ein Thema aufgebaut:
    {
      kat: "verben",            // Kategorie (siehe KATEGORIEN unten)
      level: "A1",              // A1, A2, B1 oder B2
      exam: true,               // true = kommt im Midterm dran (bleibt bei "Exam" hell)
      titel: "Präsens",
      tabellen: [ ... ],        // optional: Konjugationstabellen (Zeilen untereinander)
      zeilen: [                 // Regeln: links der Schlüssel (fett blau), rechts der Text
        ["-care -gare", "[h] vor -i: pa[gh]i, cer[ch]iamo"]
      ]
    }

  Was in [eckigen Klammern] steht, wird mit dem Textmarker in der Farbe der
  Kategorie markiert. Bitte sparsam benutzen: nur Endungen und das Wichtigste.

  Quellen für A2 bis B2: die offiziellen CILS-Lehrpläne (Università per Stranieri
  di Siena, über das Istituto Italiano di Cultura) und gängige Lehrbücher.
*/

const KATEGORIEN = [
  { id: "nomen",  name: "Nomen & Artikel",    farbe: "#b5472d" },
  { id: "verben", name: "Verben",             farbe: "#d79a1f" },
  { id: "pron",   name: "Pronomen",           farbe: "#6e4596" },
  { id: "praep",  name: "Präpositionen",      farbe: "#2a6f60" },
  { id: "saetze", name: "Sätze bauen",        farbe: "#0f5c9a" },
  { id: "adj",    name: "Adjektive & Zahlen", farbe: "#9b3462" },
  { id: "laut",   name: "Aussprache",         farbe: "#4a5a8a" }
];

const PERSONEN = ["io", "tu", "lui/lei", "noi", "voi", "loro"];
// Hilfsfunktion: baut eine Konjugationstabelle aus Spalten (je 6 Formen)
function konj(kopf, ...spalten) {
  return { kopf, zeilen: PERSONEN.map((p, i) => [p, ...spalten.map((s) => s[i])]) };
}

const THEMEN = [

  /* =========================== A1 =========================== */

  { kat: "nomen", level: "A1", exam: true, titel: "Genus: männlich oder weiblich?", zeilen: [
    ["männlich", "Endung -o, -e, -ore"],
    ["weiblich", "Endung -a, -à, -e, -trice"],
    ["⚠", "-e kann beides sein"],
    ["Personen", "studente → student[essa], professore → professor[essa]"]
  ]},
  { kat: "nomen", level: "A1", exam: true, titel: "Artikel: Fall → Singular → Plural",
    artikel: [
      { geschlecht: "männlich", gruppen: [
        { plural: "i", pluralWort: "libr[i] / toast", faelle: [
          { fall: "Konsonant", art: "il", wort: "libr[o]", unbest: "un" },
          { fall: "auf R, S, T", art: "il", wort: "toast", unbest: "un" } ] },
        { plural: "gli", pluralWort: "amic[i] / spagnol[i]", faelle: [
          { fall: "Vokal", art: "l’", wort: "amic[o]", unbest: "un" },
          { fall: "a) s + Konsonant\nb) neue Konsonanten z, x, y\nc) gn, ps, pn", art: "lo", wort: "spagnol[o]", unbest: "uno" } ] }
      ]},
      { geschlecht: "weiblich", gruppen: [
        { plural: "le", pluralWort: "cas[e] / facoltà / amic[he]", faelle: [
          { fall: "Konsonant", art: "la", wort: "cas[a]", unbest: "una" },
          { fall: "auf -à", art: "la", wort: "facolt[à]", unbest: "una" },
          { fall: "Vokal", art: "l’", wort: "amic[a]", unbest: "un’" } ] }
      ]}
    ],
    zeilen: [] },
  { kat: "nomen", level: "A1", exam: true, titel: "Plural", zeilen: [
    ["-o → -i", "libr[o] → libr[i]"],
    ["-a → -e", "cas[a] → cas[e]"],
    ["-e → -i", "chiav[e] → chiav[i]"],
    ["-ca → -che", "amic[a] → amic[he]"],
    ["bleibt", "toast, facoltà, caffè, città, film"],
    ["meist Plural", "i pantaloni, gli occhiali, i soldi"]
  ]},
  { kat: "nomen", level: "A1", titel: "Possessiv: il mio, la mia …", zeilen: [
    ["mein", "il mio · la mia · i [miei] · le mie"],
    ["dein", "il tuo · la tua · i [tuoi] · le tue"],
    ["sein/ihr", "il suo · la sua · i [suoi] · le sue (auch: Ihr, Lei)"],
    ["unser/euer", "il nostro … · il vostro …"],
    ["ihr (Pl.)", "il [loro] · la loro · i loro (bleibt gleich)"],
    ["⚠ Familie", "Singular ohne Artikel: mia madre · aber: i miei fratelli, il loro padre"],
    ["ES", "Artikel steht dabei: la mia casa = mi casa"]
  ]},
  { kat: "nomen", level: "A1", titel: "questo · quello", zeilen: [
    ["questo", "dieser hier: quest[o] · quest[a] · quest[i] · quest[e]"],
    ["quello", "jener dort, Endung wie der Artikel:"],
    ["", "[quel] libro · [quello] zaino · [quell’]amico · [quella] casa"],
    ["", "[quei] libri · [quegli] zaini · [quelle] case"]
  ]},

  { kat: "verben", level: "A1", exam: true, titel: "Präsens (indicativo presente)",
    tabellen: [konj(["-are", "-ire", "-ere"],
      ["parl[o]", "parl[i]", "parl[a]", "parl[iamo]", "parl[ate]", "parl[ano]"],
      ["dorm[o]", "dorm[i]", "dorm[e]", "dorm[iamo]", "dorm[ite]", "dorm[ono]"],
      ["corr[o]", "corr[i]", "corr[e]", "corr[iamo]", "corr[ete]", "corr[ono]"])],
    zeilen: [
      ["Betonung", "meist auf der vorletzten Silbe"],
      ["⚠ loro", "Betonung vorne: [pàr]lano, [dòr]mono, [còr]rono"],
      ["-care -gare", "[h] vor -i: pa[gh]i, cer[ch]iamo"]
    ]},
  { kat: "verben", level: "A1", exam: true, titel: "essere · avere",
    tabellen: [konj(["essere", "avere"],
      ["sono", "sei", "è", "siamo", "siete", "sono"],
      ["ho", "hai", "ha", "abbiamo", "avete", "hanno"])],
    zeilen: [["ES", "Ho 25 anni = Tengo 25 años"]] },
  { kat: "verben", level: "A1", exam: true, titel: "Reflexiv: chiamarsi",
    tabellen: [konj(["chiamarsi"], ["[mi] chiamo", "[ti] chiami", "[si] chiama", "[ci] chiamiamo", "[vi] chiamate", "[si] chiamano"])],
    zeilen: [] },
  { kat: "verben", level: "A1", titel: "Verben mit -isc-",
    tabellen: [konj(["finire"], ["fin[isco]", "fin[isci]", "fin[isce]", "fin[iamo]", "fin[ite]", "fin[iscono]"])],
    zeilen: [["genauso", "capire, preferire, pulire, spedire"]] },
  { kat: "verben", level: "A1", titel: "Unregelmäßige Verben (Präsens)",
    tabellen: [
      konj(["fare", "andare", "venire", "stare"],
        ["faccio", "fai", "fa", "facciamo", "fate", "fanno"],
        ["vado", "vai", "va", "andiamo", "andate", "vanno"],
        ["vengo", "vieni", "viene", "veniamo", "venite", "vengono"],
        ["sto", "stai", "sta", "stiamo", "state", "stanno"]),
      konj(["dare", "dire", "sapere"],
        ["do", "dai", "dà", "diamo", "date", "danno"],
        ["dico", "dici", "dice", "diciamo", "dite", "dicono"],
        ["so", "sai", "sa", "sappiamo", "sapete", "sanno"]),
      konj(["potere", "volere", "dovere"],
        ["posso", "puoi", "può", "possiamo", "potete", "possono"],
        ["voglio", "vuoi", "vuole", "vogliamo", "volete", "vogliono"],
        ["devo", "devi", "deve", "dobbiamo", "dovete", "devono"])
    ],
    zeilen: [["+ Infinitiv", "Posso entrare? · Devo studiare."]] },
  { kat: "verben", level: "A1", titel: "piacere", zeilen: [
    ["mi piace", "+ Singular oder Verb: Mi piace la pizza. · Mi piace leggere."],
    ["mi piacciono", "+ Plural: Mi piacc[iono] gli spaghetti."],
    ["wem?", "mi · ti · gli/le · ci · vi · gli"],
    ["ES", "funktioniert wie gustar"]
  ]},

  { kat: "pron", level: "A1", exam: true, titel: "Subjekt · Du und Sie", zeilen: [
    ["Singular", "io · tu · lui / lei"],
    ["Plural", "noi · voi · loro"],
    ["Lei", "Sie, wie usted: Come sta? (3. Person)"],
    ["Formeln", "per me · lo so · nessuno · niente"]
  ]},

  { kat: "praep", level: "A1", exam: true, titel: "Ort (luogo)", zeilen: [
    ["a(d)", "+ Stadt: a Roma · ad vor Vokal: ad Atene"],
    ["in", "+ Land: in Italia"],
    ["di", "Herkunft mit essere: Di dove sei?"],
    ["da", "Herkunft: Da dove vieni?"],
    ["per", "Ziel: parto per Roma"]
  ]},
  { kat: "praep", level: "A1", exam: true, titel: "Zeit (tempo)", zeilen: [
    ["da", "seit: von der Vergangenheit bis jetzt"],
    ["per", "für: von der Vergangenheit in die Zukunft"],
    ["a", "Uhrzeit: alle tre"]
  ]},
  { kat: "praep", level: "A1", exam: true, titel: "Weitere", zeilen: [
    ["a", "+ Person: scrivo a Marco · gioco a calcio"],
    ["con", "mit: con Marco"],
    ["senza", "ohne: senza zucchero"]
  ]},

  { kat: "saetze", level: "A1", exam: true, titel: "Fragewörter", zeilen: [
    ["chi?", "wer? · che/cosa? was? · dove? wo?"],
    ["come?", "wie? · quando? wann? · perché? warum?"],
    ["quanto?", "wie viel? · quale? welche/r?"]
  ]},
  { kat: "saetze", level: "A1", exam: true, titel: "c’è · ci sono", zeilen: [
    ["c’è", "+ Singular: C’è un bar?"],
    ["ci sono", "+ Plural: Ci sono due bagni."],
    ["nein", "non c’è · non ci sono"]
  ]},
  { kat: "saetze", level: "A1", exam: true, titel: "Adverbien", zeilen: [
    ["wie", "bene · male"],
    ["wo", "qui/qua · lì/là · dentro · fuori · davanti · dietro · vicino · lontano"],
    ["wann", "ora/adesso · oggi · ieri · domani · dopo · presto · tardi"],
    ["wie oft", "spesso · sempre · mai"],
    ["wie viel", "molto · poco · tanto · più · meno"]
  ]},

  { kat: "adj", level: "A1", exam: true, titel: "Adjektive: zwei Typen", zeilen: [
    ["a) -o", "männlich: bell[o] → bell[i]"],
    ["", "weiblich: bell[a] → bell[e]"],
    ["b) -e", "beide gleich: grand[e] → grand[i]"],
    ["Herkunft", "italian[o/a] · frances[e] · ⚠ klein geschrieben"]
  ]},
  { kat: "adj", level: "A1", exam: true, titel: "Zahlen 1–100", zeilen: [
    ["1–10", "uno due tre quattro cinque sei sette otto nove dieci"],
    ["11–19", "undici dodici … sedici · diciassette … diciannove"],
    ["Zehner", "venti trenta quaranta cinquanta sessanta settanta ottanta novanta · cento"],
    ["⚠", "Vokal fällt vor uno/otto weg: ventuno, ventotto · ventitré"]
  ]},

  { kat: "laut", level: "A1", exam: true, titel: "c · g", zeilen: [
    ["ca co cu", "„k“ (harte Vokale)"],
    ["ce ci", "„tsch“ (weiche Vokale)"],
    ["cia cio ciu", "„tscha, tscho, tschu“: das [i] ist stumm"],
    ["ga go gu", "„g“"],
    ["ge gi", "„dsch“"],
    ["gia gio giu", "„dscha, dscho, dschu“: das [i] ist stumm"]
  ]},
  { kat: "laut", level: "A1", exam: true, titel: "sc · gl", zeilen: [
    ["sca sco scu", "„sk“"],
    ["sce sci", "„sch“ · scia scio sciu = „scha, scho, schu“"],
    ["gla glo glu", "„gl“"],
    ["gli", "„lj“"]
  ]},
  { kat: "laut", level: "A1", exam: true, titel: "h macht hart", zeilen: [
    ["h", "hebt die Wirkung von e, i auf"],
    ["che chi", "„ke, ki“ · ghe ghi = „ge, gi“"],
    ["sche schi", "„ske, ski“"]
  ]},
  { kat: "laut", level: "A1", exam: true, titel: "s · zz", zeilen: [
    ["s", "zwischen Vokalen weich, wie in „Rose“: ca[s]a"],
    ["zz", "scharf und lang, „tts“: ta[zz]a"]
  ]},

  /* =========================== A2 =========================== */

  { kat: "nomen", level: "A2", titel: "Präposition + Artikel",
    tabellen: [{ kopf: ["il", "lo", "l’", "la", "i", "gli", "le"], zeilen: [
      ["di", "del", "dello", "dell’", "della", "dei", "degli", "delle"],
      ["a", "al", "allo", "all’", "alla", "ai", "agli", "alle"],
      ["da", "dal", "dallo", "dall’", "dalla", "dai", "dagli", "dalle"],
      ["in", "nel", "nello", "nell’", "nella", "nei", "negli", "nelle"],
      ["su", "sul", "sullo", "sull’", "sulla", "sui", "sugli", "sulle"]
    ]}],
    zeilen: [["Merke", "in → n[e]-, sonst Präposition + Artikel · con, per bleiben getrennt"]] },
  { kat: "nomen", level: "A2", titel: "Teilungsartikel: etwas, einige", zeilen: [
    ["etwas", "del pane · della pasta · dell’acqua"],
    ["einige", "dei libri · degli amici · delle amiche"],
    ["ES", "gibt es nicht: Compro pane = Compro [del] pane"]
  ]},

  { kat: "verben", level: "A2", titel: "Passato prossimo",
    zeilen: [
      ["Bildung", "avere / essere + Partizip: ho parl[ato], sono part[ita]"],
      ["Partizip", "-are → -[ato] · -ere → -[uto] · -ire → -[ito]"],
      ["mit essere", "Bewegung, Zustand, Reflexiv: andare, venire, partire, arrivare, uscire, restare, stare, nascere, mi sono alzata"],
      ["⚠ essere", "Partizip passt sich an: sono andat[o/a/i/e]"],
      ["unregelm.", "fatto · detto · visto · preso · messo · scritto · letto · aperto · chiuso · risposto · venuto · stato · nato · bevuto"],
      ["ES", "auch für gestern: Ieri ho mangiato = ayer comí"]
    ]},
  { kat: "verben", level: "A2", titel: "Imperfetto",
    tabellen: [
      konj(["-are", "-ere", "-ire", "essere"],
        ["parl[avo]", "parl[avi]", "parl[ava]", "parl[avamo]", "parl[avate]", "parl[avano]"],
        ["prend[evo]", "prend[evi]", "prend[eva]", "prend[evamo]", "prend[evate]", "prend[evano]"],
        ["dorm[ivo]", "dorm[ivi]", "dorm[iva]", "dorm[ivamo]", "dorm[ivate]", "dorm[ivano]"],
        ["ero", "eri", "era", "eravamo", "eravate", "erano"])
    ],
    zeilen: [
      ["unregelm.", "fare → facevo · dire → dicevo · bere → bevevo"],
      ["wofür", "Hintergrund, Beschreibung, Gewohnheit: Da bambina giocavo …"],
      ["vs. pass. pr.", "abgeschlossen = passato prossimo: Ieri ho giocato."],
      ["zusammen", "Mentre [leggevo], è arrivato Marco."]
    ]},
  { kat: "verben", level: "A2", titel: "Reflexive Verben",
    tabellen: [konj(["alzarsi"], ["[mi] alzo", "[ti] alzi", "[si] alza", "[ci] alziamo", "[vi] alzate", "[si] alzano"])],
    zeilen: [
      ["Infinitiv", "Pronomen hängt an: Devo alzar[mi]. = Mi devo alzare."],
      ["pass. pr.", "immer essere: mi sono alzat[a]"]
    ]},
  { kat: "verben", level: "A2", titel: "Futuro semplice",
    tabellen: [konj(["-are", "-ere", "-ire"],
      ["parl[erò]", "parl[erai]", "parl[erà]", "parl[eremo]", "parl[erete]", "parl[eranno]"],
      ["prend[erò]", "prend[erai]", "prend[erà]", "prend[eremo]", "prend[erete]", "prend[eranno]"],
      ["dorm[irò]", "dorm[irai]", "dorm[irà]", "dorm[iremo]", "dorm[irete]", "dorm[iranno]"])],
    zeilen: [
      ["⚠ -are", "wird -erò: parlerò · cercare → cerc[h]erò · mangiare → mangerò"],
      ["unregelm.", "sarò · avrò · andrò · farò · verrò · vorrò · potrò · dovrò · saprò · vedrò · berrò"],
      ["Vermutung", "Sarà a casa. = Er ist wohl zu Hause."]
    ]},
  { kat: "verben", level: "A2", titel: "Imperativ",
    tabellen: [{ kopf: ["-are", "-ere", "-ire"], zeilen: [
      ["tu", "parl[a]!", "prend[i]!", "dorm[i]!"],
      ["noi", "parliamo!", "prendiamo!", "dormiamo!"],
      ["voi", "parlate!", "prendete!", "dormite!"]
    ]}],
    zeilen: [
      ["nicht (tu)", "non + Infinitiv: Non parlare!"],
      ["kurz", "va’ · fa’ · da’ · sta’ · di’ · sii (essere) · abbi (avere)"],
      ["Pronomen", "hängt an: Dimmi! · Fallo! · Alzati!"]
    ]},
  { kat: "verben", level: "A2", titel: "stare + Gerundium", zeilen: [
    ["Bildung", "-are → -[ando] · -ere/-ire → -[endo]"],
    ["gerade", "Sto mangiando. · Stavo dormendo."],
    ["unregelm.", "facendo · dicendo · bevendo"],
    ["ES", "wie estar + gerundio: estoy comiendo"]
  ]},

  { kat: "pron", level: "A2", titel: "Objektpronomen",
    tabellen: [{ kopf: ["direkt (wen?)", "indirekt (wem?)"], zeilen: [
      ["io", "mi", "mi"], ["tu", "ti", "ti"], ["lui", "[lo]", "[gli]"], ["lei", "[la]", "[le]"],
      ["noi", "ci", "ci"], ["voi", "vi", "vi"], ["loro", "li / le", "gli"]
    ]}],
    zeilen: [
      ["Stellung", "vor dem Verb: La vedo. · Gli scrivo."],
      ["Infinitiv", "hängt an: Voglio veder[la]."],
      ["⚠ pass. pr.", "lo/la → l’: [L’]ho vista. (Partizip passt sich an)"],
      ["betont", "nach Präposition: per me, con te, a lui, da lei"]
    ]},
  { kat: "pron", level: "A2", titel: "ci · ne", zeilen: [
    ["ci", "dort/dorthin: Vai a Roma? Sì, [ci] vado."],
    ["ne", "davon (Menge): Quante mele? [Ne] prendo due."],
    ["ES", "gibt es so nicht: ne = davon, ci = da/dort"]
  ]},
  { kat: "pron", level: "A2", titel: "si: man", zeilen: [
    ["si", "+ 3. Person: Qui [si] mangia bene."],
    ["+ Plural", "Si vend[ono] case."]
  ]},

  { kat: "praep", level: "A2", titel: "a, in, da im Alltag", zeilen: [
    ["a", "a casa · a scuola · a letto · a piedi · a teatro"],
    ["in", "in centro · in banca · in ufficio · in vacanza · in treno, in macchina"],
    ["da", "zu einer Person: vado [dal] medico, da Marco"],
    ["su", "auf: sul tavolo · su internet"]
  ]},
  { kat: "praep", level: "A2", titel: "Zeitangaben", zeilen: [
    ["fa", "vor (Vergangenheit): due anni fa"],
    ["tra / fra", "in (Zukunft): fra due giorni"],
    ["da", "seit, mit Präsens: Studio italiano da tre mesi."],
    ["ES", "fa = hace · da tre mesi = desde hace tres meses"]
  ]},

  { kat: "saetze", level: "A2", titel: "Sätze verbinden", zeilen: [
    ["und, aber", "e · ma · o (oder) · invece (dagegen)"],
    ["also", "allora · infatti (tatsächlich) · non solo … ma anche"],
    ["Nebensatz", "quando (wenn/als) · se (falls) · che (dass): Dice che è stanca."],
    ["+ Infinitiv", "per (um zu) · prima di (bevor): prima di uscire"],
    ["Relativ", "che: la ragazza che parla"],
    ["Ausruf", "Che bello! · Quanto costa! · Come sei gentile!"]
  ]},
  { kat: "saetze", level: "A2", titel: "unpersönlich", zeilen: [
    ["bisogna", "+ Infinitiv: Bisogna prenotare. (man muss)"],
    ["ci vuole", "ci vuole un’ora · ci vogliono due ore (es braucht)"],
    ["basta", "Basta così. · sembra che … · mi serve …"]
  ]},

  { kat: "adj", level: "A2", titel: "Vergleiche", zeilen: [
    ["mehr/weniger", "più / meno … [di] + Nomen: Roma è più grande di L’Aquila."],
    ["… che", "vor Adjektiv, Verb, Präposition: più bello [che] utile"],
    ["so … wie", "(così) … come · (tanto) … quanto"],
    ["am …sten", "il più bello della classe"],
    ["sehr", "-issimo: bell[issimo], car[issima]"]
  ]},
  { kat: "adj", level: "A2", titel: "bello · buono · Mengen", zeilen: [
    ["bello", "wie quello: bel posto · bello zaino · bell’uomo · bei · begli"],
    ["buono", "wie un: buon caffè · buono stipendio · buona sera"],
    ["Mengen", "molto, tanto, poco, tutto passen sich an: molt[e] persone · tutt[i] i giorni"],
    ["-mente", "Adverb: lent[amente] · facil[mente]"]
  ]},
  { kat: "adj", level: "A2", titel: "Ordnungszahlen", zeilen: [
    ["1.–5.", "primo · secondo · terzo · quarto · quinto"],
    ["6.–10.", "sesto · settimo · ottavo · nono · decimo"],
    ["ab 11.", "-[esimo]: undicesimo · ventesimo"]
  ]},

  { kat: "laut", level: "A2", titel: "Doppelkonsonanten & Akzente", zeilen: [
    ["doppelt", "länger sprechen: pala / pa[ll]a · caro / ca[rr]o · nono / no[nn]o"],
    ["Akzent", "letzte Silbe betont = Akzent: città · perché · così"],
    ["⚠ Paare", "è (ist) / e (und) · sì (ja) / si (sich) · là (dort) / la (die)"]
  ]},

  /* =========================== B1 =========================== */

  { kat: "verben", level: "B1", titel: "Condizionale presente",
    tabellen: [konj(["-are", "-ere", "-ire"],
      ["parl[erei]", "parl[eresti]", "parl[erebbe]", "parl[eremmo]", "parl[ereste]", "parl[erebbero]"],
      ["prend[erei]", "prend[eresti]", "prend[erebbe]", "prend[eremmo]", "prend[ereste]", "prend[erebbero]"],
      ["dorm[irei]", "dorm[iresti]", "dorm[irebbe]", "dorm[iremmo]", "dorm[ireste]", "dorm[irebbero]"])],
    zeilen: [
      ["Stamm", "wie das Futur: sarei · avrei · andrei · farei · vorrei · potrei · dovrei"],
      ["wofür", "höflich: Potresti …? · Wunsch: Mi piacerebbe … · Rat: Dovresti …"],
      ["⚠ noi", "-emmo (Kond.) vs. -emo (Futur): parleremmo / parleremo"]
    ]},
  { kat: "verben", level: "B1", titel: "Congiuntivo presente",
    tabellen: [konj(["-are", "-ere/-ire", "essere", "avere"],
      ["parl[i]", "parl[i]", "parl[i]", "parl[iamo]", "parl[iate]", "parl[ino]"],
      ["prend[a]", "prend[a]", "prend[a]", "prend[iamo]", "prend[iate]", "prend[ano]"],
      ["sia", "sia", "sia", "siamo", "siate", "siano"],
      ["abbia", "abbia", "abbia", "abbiamo", "abbiate", "abbiano"])],
    zeilen: [
      ["nach", "Meinung: penso / credo / mi sembra che · Wunsch: voglio / spero che"],
      ["", "Gefühl: sono contenta che · unpersönlich: è importante / bisogna che"],
      ["Konjunkt.", "benché · purché · affinché · prima che · senza che"],
      ["gleiche Person", "di + Infinitiv: Penso di venire."],
      ["⚠ ES", "nach credo / penso che: congiuntivo! (Spanisch: creo que + Indikativ)"],
      ["unregelm.", "faccia · vada · venga · stia · dia · dica · possa · voglia · debba · sappia"]
    ]},
  { kat: "verben", level: "B1", titel: "Trapassato prossimo", zeilen: [
    ["Bildung", "avevo / ero + Partizip: avevo mangiato · ero partita"],
    ["wofür", "vor der Vergangenheit: Quando sono arrivata, il treno [era] già [partito]."],
    ["ES", "wie había comido"]
  ]},
  { kat: "verben", level: "B1", titel: "Verben + Präposition", zeilen: [
    ["+ a", "cominciare · continuare · imparare · riuscire · aiutare [a] fare"],
    ["+ di", "finire · smettere · cercare · decidere · sperare [di] fare"],
    ["pensare", "[a] = denken an: Penso a te. · [di] = vorhaben: Penso di partire."]
  ]},

  { kat: "pron", level: "B1", titel: "Doppelpronomen", zeilen: [
    ["Regel", "indirekt + direkt, mi/ti/ci/vi werden me/te/ce/ve: [me] lo dai?"],
    ["Formen", "me lo · te lo · ce lo · ve lo · glielo (ihm, ihr, Ihnen, ihnen)"],
    ["mit ne", "me ne · te ne · gliene: Gliene do due."],
    ["⚠ glie-", "glielo, gliela, glieli, gliele: immer zusammen geschrieben"],
    ["Imperativ", "hängt an: Dammelo! · Diglielo!"]
  ]},
  { kat: "pron", level: "B1", titel: "Relativpronomen", zeilen: [
    ["che", "Subjekt oder Objekt: il libro che leggo"],
    ["cui", "nach Präposition: la città [in cui] vivo · l’amica [con cui] parlo"],
    ["il quale", "förmlich: la quale, i quali, le quali"],
    ["was", "quello che / ciò che: Fa’ ciò che vuoi."],
    ["chi", "wer, derjenige der: Chi cerca trova."]
  ]},
  { kat: "pron", level: "B1", titel: "ci · ne mehr", zeilen: [
    ["ci", "an etwas: Ci penso io. · damit: Non c’entra."],
    ["ne", "darüber: Ne parliamo domani. · Che ne pensi?"],
    ["⚠ pass. pr.", "mit ne passt sich das Partizip an: Ne ho mangiat[e] tre."]
  ]},

  { kat: "praep", level: "B1", titel: "Präpositionen + Infinitiv", zeilen: [
    ["da", "Zweck: qualcosa da bere · una casa da vendere"],
    ["per", "um zu: Studio per passare l’esame."],
    ["senza", "ohne zu: È uscita senza salutare."]
  ]},

  { kat: "saetze", level: "B1", titel: "Konjunktionen", zeilen: [
    ["weil", "perché · siccome (am Satzanfang) · dato che"],
    ["während", "mentre · finché (solange, bis)"],
    ["obwohl", "anche se + Indikativ · benché + Congiuntivo"],
    ["deshalb", "quindi · perciò · allora"],
    ["aber", "però · ma · invece · comunque (trotzdem)"]
  ]},
  { kat: "saetze", level: "B1", titel: "Gerundium als Nebensatz", zeilen: [
    ["wie, indem", "Sbagliando s’impara."],
    ["während", "Tornando a casa, ho visto Marco."]
  ]},

  { kat: "adj", level: "B1", titel: "Steigerung unregelmäßig", zeilen: [
    ["buono", "migliore · il migliore · ottimo"],
    ["cattivo", "peggiore · il peggiore · pessimo"],
    ["grande", "maggiore · massimo · piccolo → minore · minimo"],
    ["Adverb", "bene → [meglio] · male → [peggio]"]
  ]},
  { kat: "adj", level: "B1", titel: "Indefinita", zeilen: [
    ["+ Singular", "ogni · qualche · ciascuno: ogni giorno, qualche amic[o]"],
    ["+ Plural", "alcuni / alcune: alcuni amici"],
    ["Pronomen", "qualcuno (jemand) · qualcosa (etwas) · nessuno · niente"],
    ["⚠ doppelt", "Verneinung nach dem Verb mit non: Non vedo nessuno. · Non ho fatto niente."]
  ]},
  { kat: "adj", level: "B1", titel: "Stellung des Adjektivs", zeilen: [
    ["meist", "nach dem Nomen: una casa grande"],
    ["davor", "kurze, häufige: bello, buono, piccolo, nuovo"],
    ["⚠ Sinn", "un grand’uomo (großartig) / un uomo grande (groß)"],
    ["", "un caro amico (lieb) / un libro caro (teuer)"]
  ]},

  /* =========================== B2 =========================== */

  { kat: "verben", level: "B2", titel: "Congiuntivo imperfetto",
    tabellen: [konj(["-are", "-ere", "-ire", "essere"],
      ["parl[assi]", "parl[assi]", "parl[asse]", "parl[assimo]", "parl[aste]", "parl[assero]"],
      ["prend[essi]", "prend[essi]", "prend[esse]", "prend[essimo]", "prend[este]", "prend[essero]"],
      ["dorm[issi]", "dorm[issi]", "dorm[isse]", "dorm[issimo]", "dorm[iste]", "dorm[issero]"],
      ["fossi", "fossi", "fosse", "fossimo", "foste", "fossero"])],
    zeilen: [
      ["unregelm.", "fare → facessi · dire → dicessi · dare → dessi · stare → stessi · bere → bevessi"],
      ["Vergangenh.", "cong. passato: abbia / sia + Partizip · trapassato: avessi / fossi + Partizip"],
      ["ES", "wie hablara / hablase"]
    ]},
  { kat: "verben", level: "B2", titel: "Zeitenfolge (consecutio)",
    tabellen: [{ kopf: ["gleichzeitig", "vorher"], zeilen: [
      ["jetzt", "Penso che [sia]", "Penso che [sia stato]"],
      ["früher", "Pensavo che [fosse]", "Pensavo che [fosse stato]"]
    ]}],
    zeilen: [["danach", "jetzt: … che verrà · früher: … che sarebbe venuto"]] },
  { kat: "verben", level: "B2", titel: "Periodo ipotetico", zeilen: [
    ["real", "se + Präsens → Präsens/Futur: Se piove, resto a casa."],
    ["möglich", "se + [cong. imperfetto] → [condizionale]: Se avessi tempo, viaggerei."],
    ["unmöglich", "se + cong. trapassato → cond. passato: Se avessi studiato, avrei passato l’esame."],
    ["⚠", "nie condizionale direkt nach se"],
    ["ES", "wie Spanisch: si tuviera … viajaría"]
  ]},
  { kat: "verben", level: "B2", titel: "Condizionale passato", zeilen: [
    ["Bildung", "avrei / sarei + Partizip: avrei fatto · sarei andata"],
    ["verpasst", "Sarei venuta, ma ero malata."],
    ["⚠ Zukunft in der Verg.", "Ha detto che [sarebbe venuto]."],
    ["ES", "Spanisch nimmt hier das einfache: dijo que vendría"]
  ]},
  { kat: "verben", level: "B2", titel: "Futuro anteriore", zeilen: [
    ["Bildung", "avrò / sarò + Partizip"],
    ["vorher", "Quando avrò finito, ti chiamo."],
    ["Vermutung", "Avrà perso il treno. (hat wohl …)"]
  ]},
  { kat: "verben", level: "B2", titel: "Passato remoto (vor allem lesen)",
    tabellen: [konj(["-are", "-ere", "-ire"],
      ["parl[ai]", "parl[asti]", "parl[ò]", "parl[ammo]", "parl[aste]", "parl[arono]"],
      ["cred[ei]", "cred[esti]", "cred[é]", "cred[emmo]", "cred[este]", "cred[erono]"],
      ["dorm[ii]", "dorm[isti]", "dorm[ì]", "dorm[immo]", "dorm[iste]", "dorm[irono]"])],
    zeilen: [
      ["häufig", "fu (war) · ebbe · fece · disse · venne · nacque · morì"],
      ["wofür", "Geschichte, Bücher · im Süden auch gesprochen"]
    ]},
  { kat: "verben", level: "B2", titel: "Passiv", zeilen: [
    ["essere", "+ Partizip: La casa è stata costruita nel 1900."],
    ["venire", "+ Partizip, nur einfache Zeiten: Il pane viene fatto a mano."],
    ["andare", "+ Partizip = muss: Va fatto subito."],
    ["si", "Si parla italiano. · Si affittano camere."]
  ]},
  { kat: "verben", level: "B2", titel: "Infinitiv & Gerundium Vergangenheit", zeilen: [
    ["dopo", "+ aver/esser + Partizip: dopo [aver] mangiato · dopo [essere] arrivata"],
    ["Gerundium", "avendo finito, … · essendo partita, …"]
  ]},
  { kat: "verben", level: "B2", titel: "Verben mit Pronomen", zeilen: [
    ["andarsene", "weggehen: Me ne vado. · Vattene!"],
    ["farcela", "es schaffen: Ce la faccio!"],
    ["cavarsela", "zurechtkommen: Me la cavo."],
    ["prendersela", "übel nehmen: Non te la prendere!"],
    ["metterci", "Zeit brauchen: Ci metto un’ora."]
  ]},

  { kat: "saetze", level: "B2", titel: "Indirekte Rede", zeilen: [
    ["Präsens", "→ imperfetto: „Sono stanca“ → Ha detto che era stanca."],
    ["pass. pr.", "→ trapassato: … che aveva finito"],
    ["Futur", "→ cond. passato: … che sarebbe venuta"],
    ["Imperativ", "→ di + Infinitiv: Mi ha detto di aspettare."],
    ["Wörter", "qui → lì · oggi → quel giorno · domani → il giorno dopo · questo → quello"]
  ]},
  { kat: "saetze", level: "B2", titel: "Nebensätze mit Congiuntivo", zeilen: [
    ["obwohl", "benché · sebbene · nonostante"],
    ["damit", "affinché · perché (+ cong.)"],
    ["falls", "purché · a condizione che · a meno che (außer wenn)"],
    ["bevor", "prima che · senza che"],
    ["so dass", "così … che + Indikativ: Era così stanca che è andata a letto."]
  ]}
];

window.GRAMMATIK = { KATEGORIEN, THEMEN };
