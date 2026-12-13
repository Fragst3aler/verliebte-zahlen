# Die verliebten Zahlen

Lernspiel-App für die 1. Klasse Volksschule zu den „verliebten Zahlen“ (Zahlenpaare, die zusammen 10 ergeben), optimiert für das iPad.

**App öffnen:** https://fragst3aler.github.io/verliebte-zahlen/

- `index.html` – die komplette App (Spiele + Lehrerbereich)
- `Code.gs` – Google-Apps-Script für den Online-Speicher der Ergebnisse
- `ANLEITUNG.md` – Einrichtung des Online-Speichers

## Ältere iPads
Der App-Code steht lesbar in `app-quelle.js`. Damit er auch auf alten iPads (ab iOS 9) läuft,
wird er mit Babel in älteres JavaScript übersetzt und in `index.html` eingesetzt
(`werkzeuge/uebersetzen.js`, läuft am Mac mit `osascript -l JavaScript`).
Änderungen also immer in `app-quelle.js` machen und danach neu übersetzen lassen.
