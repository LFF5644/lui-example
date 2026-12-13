# Notizen — lui.js Demo-App (laufendes Protokoll)

## Projekt
Demo-App mit **lui.js v2.5.6** (github.com/L3P3/lui): sechs Karten zeigen
Framework-Features (Zähler, Farbe, Todos, Ampel, Uhr, Geheimnis). UI-Text auf
**Deutsch**. Plain HTML + JS, kein Bundler/npm. Ziel: zeigen, was lui kann und
wie effizient es rendert; `?test=1` ist Selbsttest-Modus.

## Dateien
- `index.html` — Layout/CSS, lädt `luix.dev.js` (Dev-Variante mit Fehlerchecks)
- `app.js` — die App (fixiert, siehe "Behobene Bugs")
- `NOTizen.md` — dieses Dokument
- `referenz/README.md` — offizielles README (gespiegelt)
- `referenz/index.d.ts` — TypeScript-Signaturen, Source of Truth für APIs
- `referenz/luix.dev.js` — exakt geladene Bundle (11 KB, minifiziert, lesbar)
- `AGENTS.md` — Projekt-Anleitung für Agenten
- Gelöscht: `probe.html` (Debug-Schrott alter Sessions; ?test=1 ersetzt ihn)

## Quellen (verifiziert, Stand 12. Dez 2026)
- README: https://raw.githubusercontent.com/L3P3/lui/master/README.md (Spiegel in referenz/)
- Typen: https://raw.githubusercontent.com/L3P3/lui/master/index.d.ts (Spiegel)
- **Unminifizierte Quelle**: https://github.com/L3P3/lui/blob/master/src/lui.js
  (bei mir gespiegelt unter /tmp/opencode/src_lui.js; Line-Referenzen unten = master)
- Beispiele: `examples/` im Repo (app-todo.js etc.), dist-Varianten: github.com/L3P3/lui/tree/dist

## Verifizierte Fakten (direkt aus src/lui.js v2.5.6, nicht aus memory!)

### Descriptoren (`dom_get`, src ~2630-2700)
- Format: `tag[attr=val][attr2=val2]`. Der Tag-Teil (vor erstem `[`) darf
  **nicht** leer sein, nicht Großbuchstaben, keine ` `, `#`, `.` enthalten →
  sonst Error `dom: invalid tag`. **Klassen im Descriptor sind verboten!**
- Klassen daher nur über Props: `className: 'x'` (stabiler String, wird nicht
  neu angewendet) oder `F: {klasse: bool}` (Framework-Weg für CSS-Klassen).
- **`F` überschreibt `className` komplett** (`dom.className = keys.filter(...).join(' ')`).
  Elemente mit statischer + bedingter Klasse: alles in F legen (z.B. `{big:true, pop}`).
- Props: erster Buchstabe klein, sonst `capital prop`. Sonderprops F/D/S/R/C;
  alles andere → `dom[prop]=wert`. `C`/`R` nicht bei `hook_dom` erlaubt.
- Attribut-Werte mit Leerzeichen nur NACH `=` erlaubt; Attribute alphabetisch sortieren.

### Rendern / Komponenten
- Komponenten: Funktionen → **flaches** Node-Array. Länge muss pro Instanz
  **stabil** sein (`returned childs count changed`, src ~759). Bedingte Slots
  mit `null` belegen, nie weglassen/spreaden.
- `node_map(Comp, items, props)`: Item kommt als Prop **`I`** (+props).
  Items: unique `id` (string/number). Item-Komponente braucht `hook_dom`-Wurzel
  (src ~725/1048). Extra-Props mit stabilen Funktionswerten → Items nicht re-rendern.
- **Kinder-Arrays enthalten nur Node-Objekte** (aus `node`/`node_dom`) oder
  `null`/`false`/`true` (Slot-Sprünge). **Nackte Strings sind verboten** →
  `invalid node type at N` (src O: `!t.B&&N(...)`). Text immer per
  `innerText`/`innerHTML`-Prop oder Descriptor-Attribut.
- `hook_dom(descriptor, props)`: Wurzel; props vorhanden/nicht vorhanden muss
  stabil sein (`attributes presence`, src ~2179).
- `init(Root, rootEl?=body, props?)`: einmalig; rootElement gehört danach lui.

### Hooks (Reihenfolge = Identität; nie in if/loops/callbacks;例外 hook_assert)
- `hook_state(init)` → `[wert, setter, getter]`; setter nimmt einfachen Wert,
  synchroner Re-Render; Array+Setter+Getter stabil über Renders. (src ~1514)
- `hook_static(wert?)` → stabiler Slot; ohne Argument `{}`. (src ~1556)
- `hook_callback(fn, deps)` → stabiler Wrapper; ruft **erst-Render-fn** mit
  `(...deps, ...args)` auf; deps werden aktualisiert, fn-Closure NICHT;
  leere deps → Error "deps required, use hook_static instead";
  Längenwechsel → Error. fn-Body nur mit Args + stabilen Werten. (src ~1651)
- `hook_effect(fn, deps?)` → fn läuft **synchron** beim Render; deps-first;
  Cleanup-Funktion (oder undefined) zurückgeben; ohne deps = nur Mount.
  Dispatch von `cmd`/`set_*` im eigenen Render wirft Sentinel ab → nur aus
  Timer/Event. (src ~1371)
- `hook_async(getter, deps, fallback)` → **getter MUSS Promise liefern**
  (`.then` wird verkettet, src ~1487!): auch im Nicht-Freigabe-Zustand
  `Promise.resolve(null)` zurückgeben. Fallback nur wenn 3. Arg ≠ undefined.
  Commit nur wenn deps unverändert. (src ~1441)
- `hook_model({init, ...transforms})` → `[state, cmd]`; cmd stabil;
  Transforms pure `(state, ...payload)`; State-Dump wird validiert
  (kein undefined etc.); cmd nur aus Handlern/Timer dispatchen. (src ~2116)
- `defer()`/`defer_end()`: nur außerhalb des Renderns (Error "defer while
  rendering"); defer bündelt Setter bis Frame, defer_end rendert sofort. (src ~2575)
- `hook_rerender`, `hook_assert` stateless, überall aufrufbar.

### Varianten
- `lui.js` = Core; `luix.*` = extended (hook_callback, hook_static?, hook_effect?,
  hook_async, defer, hook_map, hook_sub, hook_delay, hook_transition,
  hook_object_changes …). Wir laden `luix.dev.js` (Dev-Checks + Console-Logs).
  Achtung: Dev-Bundle überschreibt `window.onerror` (Queue-Reset) → app.js
  verkettet ihn, statt ihn zu ersetzen.

## Behobene Bugs (alten app.js, alle im Browser sichtbar geworden bzw. aus Quelle)
1. **`dom: invalid tag`** (Start-Abort in `App`, app.js:367 alt): Descriptoren
   wie `p.sub`, `section.card`, `div.row`, `button.primary` … enthielten
   `.`-Klassen → parser verbietet das. Fix: Tag+attrs seul, Klassen via
   `className`/`F`.
2. **`Todos`: Prop-Name falsch**: `node_map` liefert Item als `I`, alt las
   `{todo}` → `todo.id` = TypeError beim ersten Render. Fix: `const {I: todo} = props`.
3. **`hook_async`-getter lieferte sync `null`** → `.then` auf null = TypeError.
   Fix: immer Promise (`Promise.resolve(null)` im gesperrten Zustand).
4. **`Geheimnis`: un stabile Kinderanzahl** (5 → 3 per Spread) →
   "returned childs count changed" beim Freischalten. Fix: feste 5 Slots mit null.
5. **`Zähler`: `Number('−1')` = NaN** (Button nutzte U+2212 Minus) → Anzeige NaN.
   Fix: ASCII `-1`; Selbsttest klickt jetzt `+1` und erwartet `2` (testete falsch).
6. **`window.onerror` wurde überschrieben** → lui's Queue-Reset verloren und
   Init-Fehler verpufften (testlog wurde erst NACH init angelegt). Fix:
   Verkettung + testlog vor `init(App)`.
7. **hook_model-Transform `todo_id++`** (Side-Effect/impure) → ersetzt durch
   pure `id = letzteste id + 1`.
8. Kleineres: `[flex=1]` im Descriptor war tot (kein DOM-Prop) → CSS
   `form.row>input[type=text]{flex:1}`.
9. **`node('small'…)`/`node('span'…)` (7 Stellen)**: `node()` erwartet eine
   Komponentenfunktion, bei String-Tag wirft `Ha` "component expected, use
   node_dom instead" (src ~1830; im Browser-Fix-Log: Geheimnis app.js:298).
   Fix: alle 7 auf `node_dom(...)` umgestellt. `node()` nur für echte
   Komponenten-Funktionen!
10. **Nackte Titel-Strings in h2-Kinder arrays** (6× `'Zähler'` etc.) →
    "invalid node type at 1" (User-Test 20:45). Fix: `node_dom('span',
    {innerText: …})`; CSS `h2 small{display:block}` hält das Layout
    (Untertitel über Titel).
11. **`hook_dom(...)` im Return-Array** (alle 7 Komponenten): hook_dom gibt das
    **Element** zurück, keine Node → als Kind 0 → "invalid node type at 0".
    Fix: hook_dom nur als **Anweisung** vor dem Return-Array aufrufen
    (README-Beispiel: `hook_dom(''); return [...]`).
12. Anzeige-Mojibake (`â€`, `fÃ¼r`) im Editor des Users: Datei ist valides
    UTF-8 (`file -i`), Browser zeigt Umlaute korrekt → nur Display-Artefakt.
13. **`hook_dom('main')` im Root-Component = No-op**: init() setzt body als
    rootElement (`e.j` gesetzt), hook_dom erzeugt nie ein Element → `<main>`
    fehlte im DOM (User-Dom-Check: `main: 0, sections: 6`). Folge: altes
    Grid-CSS UND neues Flex-CSS griffen nie → alles eine Spalte. Auch der
    alte Selbsttest-Fehler bei `main > section.card`. Fix: `main` als
    `node_dom('main', null, [...])`-Wrapper im Root-Return. Im Handbuch
    (§0 Regel 5 + §3 hook_dom) nachgeschärft.

## TODO / Chat-Log (hier reinschreiben — beide Seiten!)
### Erledigt
- [x] Browser-Test durch User: App läuft, Umlaute korrekt (21:0x).
      (headless Firefox ist in dieser Umgebung kaputt: dump-dom leer,
      Screenshots sporadisch — User testet im echten Browser.)
- [x] Slider kontrolliert via `value`-Prop (User-Wunsch, 21:2x): folgen dem
      State auch bei Zufallsfarbe.
- [x] Schrittweite: Buttons zeigen `+step`/`-step`, Delta nicht mehr aus
      Button-Text parsen (User-Bug 21:2x).
- [x] `LUI-HANDBUCH.md` angelegt: autarke Fakten-Doku für KIs + Menschen
      (Regeln, Mechanik, API-Referenz, Fehler-Tabelle, Varianten-Wahl).
- [x] `git init` + Initial-Commit (User-Erlaubnis 21:4x).
### Erledigt (13. Dez)
- [x] Selbsttest-Modus (`?test=1`, `selbtest_pruefungen`, testlog) **entfernt**
      auf User-Wunsch: „brauchen wir nich, hat auch fehler deswegen".
      window.onerror verkettert lui's Handler nur noch (Queue-Reset).
- [x] **Layout/Design fresh**: `style.css` neu (inline-`<style>` raus, verlinkt).
      Entscheidungen per Fragebogen: Flex-Wrap (Desktop 2 Spalten via
      `flex:1 1 440px`, Handy 1), dunkles verfeinertes Theme, minimal + bunte
      Akzente (Top-Kante + Kicker-Farbe je Karte via `nth-of-type`), Hero
      zentriert mit Akzentlinie. FF48-sicher: kein Grid, kein `var()`,
      kein flex-gap (Margin-Trick), keine modernen Pseudos.

### Erledigt (13. Dez, 2)
- [x] User-Test des neuen Layouts bestätigt („klappt xD"): 2 Spalten bei
      1500px, 1 Spalte schmal; `main`-Fix (Bug 13) wirkt.

### Offen
- [ ] Commit für Layout-Änderungen (style.css neu, index.html, app.js main-
      Wrapper, Doku) wartet auf explizite Erlaubnis.
- [ ] Firefox-DevTools-Hinweis "scroll-linked positioning effects":
      vermutlich harmlos (Seite hat keine scroll-gekoppelten Animationen);
      nur anschauen falls Ruckeln/Jank auffällt.
- [ ] Optional: `lui.js` (prod) vs `luix.dev.js` gegeneinander laufen lassen.

## Status
- 12. Dez 2026 ~20:35: app.js neu fixiert (Syntax `node --check` ok),
  index.html-CSS nachgeschärft, Quellen gespiegelt, probe.html entfernt.
- 12. Dez 2026 ~20:40: User-Browser-Test (localhost:8901): Footer sichtbar,
  aber Error "component expected, use node_dom instead" (Bug 9) → 7× fix.
- 12. Dez 2026 ~20:50: User-Test: "invalid node type at 1" (Bug 10, nackte
  Strings) → 6× fix + CSS.
- 12. Dez 2026 ~21:00: User-Test: "invalid node type at 0" (Bug 11, hook_dom
  im Return-Array) → 8× fix. **User bestätigt: App läuft, Umlaute ok.** 🎉