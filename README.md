# LUI Demo — lui.js in Aktion

Kleine Demo-App, die zeigt, was das Mikro-Framework
[lui.js](https://github.com/L3P3/lui) (v2.5.6) kann — und wie schlank es bleibt:
kein Bundler, kein npm, eine HTML + ein JS + ein CSS, ~11 KB Framework per CDN.

## Starten

```bash
python3 -m http.server 8901
```

Dann im Browser öffnen: **http://localhost:8901/index.html** — kein Build-Schritt.

<img width="1259" height="1035" alt="Bildschirmfoto zu 2026-12-13 15-27-32" src="https://github.com/user-attachments/assets/af8c918f-c781-479b-8396-33f3c18336e0" />

## Was drin ist

Sechs Demokarten, jede mit einem Fokus auf lui-Features:

| Karte | Zeigt |
|---|---|
| Zähler | `hook_state`, bedingte CSS-Klassen (`F`), Pop-Animation |
| Farbdemo | `defer()`/`defer_end()` bündelt Setter, kontrollierte Inputs |
| Todos | `hook_model` (pure Transforms), `node_map` mit Prop `I`, Filter |
| Ampel | `hook_effect` mit Deps + Cleanup (Timer) |
| Uhr | `hook_effect` ohne Deps, `Intl`-Formatierung (de-DE) |
| Geheimnis | `hook_async` (Promise-Getter + Fallback), stabile Kinderanzahl |

## Projektstruktur

- `index.html` — Markup/Layout, verlinkt `style.css` + CDN-Script (`luix.dev.js`)
- `app.js` — alle Komponenten (flache Node-Arrays, Hooks nach lui-Regeln)
- `style.css` — Styles, compat bis Firefox 48 (~2015): Flexbox ohne Grid,
  ohne `var()`, ohne flex-`gap` (Margin-Trick), Media Query fürs Handy
- `LUI-HANDBUCH.md` — **die Doku**: Grundregeln, interne Wirkmechanik,
  verifizierte API-Referenz, Fehler-Decode-Tabelle, Varianten-Wahl
- `NOTizen.md` — Todo-Log / Bug-Historie (beide Seiten schreiben hier rein)
- `AGENTS.md` — Einstiegspunkt für KI-Sessions
- `referenz/` — Spiegel der offiziellen Quellen (README, `index.d.ts`, Bundle)

## Grundregeln (Kurzform, Details im Handbuch)

- Komponenten geben **flache Arrays stabiler Länge** zurück; Hooksidentify sich
  über die Aufrufreihenfolge (nie in if/loops).
- Descriptoren ohne Klassen/`#`; `node()` nur für Komponenten, `node_dom()` für Tags.
- `node_map`-Items kommen als Prop `I`; Item-Komponenten brauchen `hook_dom`.
- `hook_async`-Getter liefern **immer** ein Promise; `defer()` nur außerhalb des Renderns.
- `hook_dom()` im Root-Component erzeugt **kein** Element (rootElement ist gesetzt) —
  Wurzelelemente wie `<main>` explizit als `node_dom(...)` zurückgeben.

## Fun facts & Statistics

- **Programmiert von:** einer KI-Session via OpenCode — Modell **Qwen4 35B A3B
  Q8_0** (high), lief auf einem **64 GB-RAM-Server** und trottete dabei mit
  **6-8 Tokens/s**. Geduldig war dabei vor allem der User. xD
- **Kontext-Aufwand:** ~150K Tokens über zwei Sessions hinweg (jeweils 30-47 %
  des Kontextfensters) — Notizen wurden deshalb früh als Markdown ins Projekt
  geschrieben, damit kein Wissen verloren geht.
- **Rechenzeit:** drei Sessions, zusammen über **533.000 Output-Tokens** —
  bei den beobachteten 6-8 Tokens/s grob **20+ Stunden** Denkschleife,
  verpackt in 354 Antworten. Längste Einzeldenk-Einheit: ~48 Minuten
  Wall-clock (gemessen via OpenCode-DB-Stempel; inkl. Tool-Läufe).
- **Dependencies:** 0 (keine, keine dev-Dependencies). Framework gesamt:
  **11.472 Bytes** (`luix.dev.js` per CDN).
- **Code-Umfang:** 358 Zeilen `app.js`, 147 Zeilen `style.css`, 12 Zeilen
  `index.html` — plus 204 Zeilen Handbuch und 170 Zeilen Notizen.
- **Gebugte Fallstricke:** 13 (dokumentiert in `NOTizen.md`) — vom
  `dom: invalid tag` über nackte String-Kinder bis zum `hook_dom`-No-op im Root.
- **Test-Oracle:** ein Mensch mit echtem Firefox. Headless-Firefox war in
  dieser Umgebung kaputt (leerer `dump-dom`), also wurde per STRG+SHIFT+R
  und DevTools verifiziert.
- **Browser-Floor fürs CSS:** Firefox 48 (~2015/2016) — Flexbox ja, Grid/nein,
  `var()`/nein, flex-`gap`/nein.

## Getestet

Im echten Browser (Desktop + Handy-Breite). Bewusst kein Headless-Test:
die Umgebung hier läuft ohne funktionierende Headless-Automation.
