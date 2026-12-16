# Lernplattform 1. Klassen

Lernspiel-App für die 1. Klassen der Volksschule (1a, 1b, 1c): verliebte Zahlen, Rechnen bis 10 und Lesen – optimiert für das iPad.

**App öffnen:** https://fragst3aler.github.io/verliebte-zahlen/

- `index.html` – die komplette App (Spiele + Lehrerbereich)
- `Code.gs` – Google-Apps-Script für den Online-Speicher der Ergebnisse
- `ANLEITUNG.md` – Einrichtung des Online-Speichers

## Ältere iPads
Der App-Code steht lesbar in `app-quelle.js`. Damit er auch auf alten iPads (ab iOS 9) läuft,
wird er mit Babel in älteres JavaScript übersetzt und in `index.html` eingesetzt
(`werkzeuge/uebersetzen.js`, läuft am Mac mit `osascript -l JavaScript`).
Änderungen also immer in `app-quelle.js` machen und danach neu übersetzen lassen.

**Automatische Aktualisierung:** Bei jeder neuen Version `APP` in `app-quelle.js` hochzählen und
denselben Wert in `version.json` eintragen. Die iPads prüfen beim Öffnen (und alle 5 Minuten)
diese Datei und laden die neue Version selbst nach – aber nur auf dem Startbildschirm, nie mitten im Spiel.
