# AGENTS.md

Demo-App auf dem **lui.js**-Framework (github.com/L3P3/lui), UI-Text **Deutsch**.
Plain HTML + JS ohne Bundler/npm. Läuft via `python3 -m http.server 8901`.

## Einstieg für neue Sessions (in dieser Reihenfolge lesen!)
1. **`LUI-HANDBUCH.md`** — autarke Fakten-Doku: Regeln (§0), interne Wirkmechanik,
   API-Referenz (verifiziert, v2.5.6), Fehler-Decode-Tabelle, Varianten-Wahl,
   §7 = klar Getrenntes (nicht verifiziert). **Bevor du lui-Code schreibst: lesen.**
2. **`NOTizen.md`** — Todo-Log/Chat-Log (beide Seiten schreiben hier rein),
   Behobene-Bugs-Historie, offene Punkte.
3. **`referenz/`** — gespiegelte offizielle Quellen: README.md, index.d.ts,
   luix.dev.js (das exakt geladene Bundle). Original-Quelle der Wahrheit:
   https://github.com/L3P3/lui/blob/master/src/lui.js (unminifiziert).
4. `app.js` + `index.html` — der lauffähige Stand (6 Demos: Zähler, Farbe,
   Todos, Ampel, Uhr, Geheimnis).

## Arbeitsregeln (vom User gesetzt)
- **Commits NUR mit expliziter Erlaubnis** des Users.
- **User testet im echten Browser**; headless Firefox ist hier kaputt
  (dump-dom leer, Screenshots sporadisch) → nicht damit verschwenden.
- Selbsttest-Modus (`?test=1`) war drin und wurde auf User-Wunsch entfernt.
- **CSS muss ~2015-Browser-tauglich sein**: kein CSS Grid, keine custom
  properties (`var()`), kein flex `gap`, keine modernen Pseudos → Flexbox mit
  `-webkit-`/`-ms-`-Präfixes, media queries, margin-basierte Abstände.
  Styles gehören in eine eigene Datei (`style.css`).
- JS-Compat (alte Browser) ist bewusst vertagt — erst CSS/Layout, dann Tricks
  des Users, dann ggf. JS.

## Kurzregeln lui (Details + Beweise im Handbuch)
- Descriptoren ohne Klassen/`#`/Großbuchstaben (`dom: invalid tag`); Klassen via
  `className` oder `F` (F überschreibt className).
- Return = flaches Array stabiler Länge; Kinder = Nodes/null, keine Strings;
  `node()` nur für Komponenten-Fns, `node_dom()` für Tags.
- `hook_dom()` = Anweisung, nie im Return-Array; `node_map` Item-Prop = `I`.
- `hook_callback`/`hook_effect`/`hook_async`: deps VOR Event-Args; callback-
  Wrapper fängt Erst-Render-Closure; async-getter IMMER Promise.
- `defer()`/`defer_end()` nur außerhalb des Renderns; Dev-Build überschreibt
  `window.onerror` → verketten, nicht ersetzen.

## Stand
- 13. Dez 2026: App läuft im User-Browser; Selbsttest entfernt; Handbuch +
  Notizen aktuell. Als Nächstes: Layout/Design fresh (Flexbox, style.css,
  2015-compat) — Design-Entscheidung mit User geklärt, dann Umsetzung.