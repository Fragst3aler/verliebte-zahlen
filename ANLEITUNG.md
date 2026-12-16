# Lernplattform 1. Klassen – Einrichtung des Online-Speichers

Die Ergebnisse werden **nur online** gespeichert, in einer Google-Tabelle in **deinem** Google-Konto.
Auf den iPads wird nichts gespeichert. Einmalig ca. 10 Minuten, am besten am Computer.

## 1. Google-Tabelle anlegen
1. Öffne **sheets.google.com** und lege eine **leere Tabelle** an.
2. Nenne sie z. B. „Verliebte Zahlen – Ergebnisse“.

## 2. Skript einfügen
1. In der Tabelle: Menü **Erweiterungen → Apps Script**.
2. Den vorhandenen Text im Editor ganz löschen.
3. Den gesamten Inhalt der Datei **Code.gs** hineinkopieren.
4. Wenn du eine andere Start-PIN als 1234 willst, ändere sie in der Zeile `const START_PIN = '1234';`.
5. Auf das **Speichern-Symbol** (Diskette) klicken.

## 3. Als Web-App veröffentlichen
1. Rechts oben auf **Bereitstellen → Neue Bereitstellung**.
2. Beim Zahnrad neben „Typ auswählen“ **Web-App** wählen.
3. Einstellen:
   - **Ausführen als:** Ich
   - **Zugriff:** Jeder
4. Auf **Bereitstellen** klicken.
5. Google fragt nach einer Berechtigung. Klicke auf **Zugriff autorisieren** und wähle dein Konto.
   Wenn „Google hat diese App nicht überprüft“ erscheint: **Erweitert → Zu … wechseln (unsicher)**.
   Das ist normal, denn es ist dein eigenes Skript.
6. Kopiere die **Web-App-URL**. Sie beginnt mit `https://script.google.com/macros/s/` und endet auf `/exec`.

## 4. Adresse in die App eintragen
Öffne `index.html` mit einem Texteditor und suche die Zeile:

```
const SERVER='';
```

Trage dort deine Adresse ein:

```
const SERVER='https://script.google.com/macros/s/DEINE-ADRESSE/exec';
```

Oder schick mir die Adresse, dann trage ich sie ein.

## 5. App online stellen und auf die iPads bringen
1. Die Datei `index.html` online stellen, z. B. kostenlos mit **Netlify Drop** (app.netlify.com/drop): Datei hineinziehen.
2. Auf jedem iPad die Adresse in Safari öffnen, dann **Teilen → Zum Home-Bildschirm**.
3. Am Startbildschirm der App steht unten **„Online verbunden“** mit einem grünen Punkt.

## Drei Klassen und Zugänge
- Die Kinder wählen am Startbildschirm zuerst ihre Klasse (1a, 1b, 1c), danach ihren Namen.
- **Gesamtzugang:** Deine PIN (Start: 1234, bitte ändern). Damit siehst du alle Klassen und kannst sie oben umschalten.
  Unter **Einstellungen → Zugänge** vergibst du für jede Klasse eine eigene PIN.
- **Klassenzugang:** Mit der PIN einer Klasse sieht man nur diese Klasse. Man kann dort die Einstellungen und die eigene PIN ändern
  und die Ergebnisse der eigenen Klasse löschen.
- Jede PIN muss anders sein.

## Gut zu wissen
- **Lehrerbereich:** den Titel „Lernplattform 1. Klassen“ 2 Sekunden gedrückt halten und die PIN eingeben.
  Nach 8 falschen Versuchen ist der Zugang 10 Minuten gesperrt.
- **Rohdaten:** Alle Spielrunden stehen auch direkt in der Tabelle im Blatt **„Spielrunden“**.
  Löschen bitte nur über die App.
- **Kurz kein Internet:** Die App sendet die Ergebnisse nach, sobald die Verbindung wieder da ist.
  Dafür muss die App geöffnet bleiben.
- **Datenschutz:** Es werden nur Tiernamen gespeichert, keine echten Namen.
- **Skript geändert?** Unter **Bereitstellen → Bereitstellungen verwalten → Bearbeiten (Stift) → Version: Neue Version**.
  So bleibt die Adresse gleich.
