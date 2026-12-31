# Sherlock Holmes: Consulting Detective

Digitales Detektivspiel im London von 1888: Adressbuch, Times und 3D-Stadtplan nutzen, Spuren verfolgen und sich am Ende mit Holmes messen.

**Status:** active  
**Tech-Stack:** JavaScript, Three.js, ohne Build-Schritt (Internet nötig: Three.js und Schriften kommen aus dem Netz)

## Quickstart

`start.command` doppelklicken. Das Spiel öffnet sich unter <http://127.0.0.1:8790>.

Stadtplan und Fall prüfen: `./check` (braucht Node.js).

## Struktur

- `case-penguin.js`: der Fall „The Case of the Purloined Penguin“, ins Deutsche übertragen. Weitere Fälle nutzen dasselbe Format.
- `app.js`: Ablauf und Regeln. `cinema.js`: Vorspann. `study.js`: gemalte Wohnstube 221B (Bilder in `assets/intro/`). `paper.js`: Times. `notebook.js`: Notizbuch.
- `quality.js`: Grafikstufen Hoch, Mittel und TV mit automatischer Erkennung (`?tv=1` erzwingt TV).
- `engine.js`: Kamera und Fahrten. `sound.js`: Anschluss an die Musik in `audio/`. Die übrigen Module bauen die Stadt.
- `docs/sources/`: Originalregeln und Originalfall (PDF). Fremdes Urheberrecht, nur für den privaten Gebrauch, nicht veröffentlichen.

Das Adressbuch enthält die Orte aus dem Fall. Das vollständige Londoner Adressbuch des Brettspiels liegt den PDFs nicht bei.
