# PV-Anlage in 3D

3D-Modell des Hauses mit den geplanten Solarmodulen, Sonnenstand, Schatten und Ertrag.

**Ansehen:** `index.html` herunterladen und doppelklicken. Die Datei läuft ohne Internet und ohne Installation.

## Was man einstellen kann

- Uhrzeit und Tag, oder einen Tag abspielen
- Etappe 1 (Flachdach, Westschräge) und Etappe 2 (Haus Ost, Garage West) ein- und ausblenden
- Bäume mit und ohne Schatten
- Höhe des Knicks im Ostdach: 1,65 m (5 Module) oder 1,20 m (4 Module)
- Kabelwege zur Solix im Keller (schematisch)
- Blick „Aus Sicht der Sonne“: Was man dort sieht, liegt in der Sonne
- Modul antippen: Solix-Eingang, Leistung, Jahresertrag

## Grundlagen und Grenzen

- Vorplanung, **nichts davon ist vor Ort gemessen**. Hausmaße aus dem 3D-Haus (Version vom 31.12.2026), Garage (Dach 4,2 × 8,5 m), Flachdach, Fenster und Tritte aus dem Luftbild, etwa 20 cm genau.
- Knick im Ostdach: Höhe und Neigung (35° unten) sind angenommen.
- Bäume: Lage aus dem Luftbild, Höhe und Lichtdurchlass geschätzt (Laub 15 %, kahl 60 %).
- Der große Baum vor dem Haus ist etwa 1 m höher als der First angesetzt (10,9 m über dem Boden, Krone 12,4 m breit). Der Stamm steht etwa 2,4 m vor der Hausecke (Angabe vor Ort), die Krone ist nach dem Luftbild etwa 2,4 m zur Straße versetzt (`krone` in `src/umgebung.js`).
- Leistung bei klarem Himmel. Jahresertrag mit groben Monatswerten für NRW und Systemfaktor 0,78, ohne Kabelverluste.
- Teilverschattung ist anteilig gerechnet, in Wirklichkeit ist der Verlust oft größer.

## Ändern

| Datei | Inhalt |
|---|---|
| `src/daten.js` | Maße, Dachform, Fenster, Module |
| `src/umgebung.js` | Nachbarhäuser, Bäume, Straßen |
| `src/sonne.js` | Sonnenstand, Schatten, Ertrag |
| `src/main.js`, `src/seite.html` | Darstellung und Bedienung |

```
npm install
npm test        # prüft Sonnenstand, Platz auf dem Dach und Ertrag
npm run build   # erzeugt index.html neu
```

3D-Bibliothek: three.js (MIT-Lizenz).
