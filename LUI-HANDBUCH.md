# LUI-HANDBUCH — wie lui.js wirklich funktioniert
**Zielgruppe:** Menschen und KIs (auch für spätere LUI-Projekte). Stand: 12. Dez 2026,
**lui v2.5.6**. Alles unter „Verifiziert" ist direkt aus `src/lui.js` (master) gelesen
oder im Browser (Dev-Build) beobachtet. Nicht Verifiziertes steht separat in §7.

## Quellen (immer nachschlagen, nicht aus dem Kopf vertrauen!)
- Repo: https://github.com/L3P3/lui
- **Unminifizierte Quelle (Wahrheit):** https://github.com/L3P3/lui/blob/master/src/lui.js
- Typ-Signaturen (Source of Truth): https://github.com/L3P3/lui/blob/master/index.d.ts
- README (API-Tabelle mit C/E-Spalte): https://github.com/L3P3/lui/blob/master/README.md
- Build-Varianten (dist): https://github.com/L3P3/lui/tree/dist
- Beispiele: https://github.com/L3P3/lui/tree/master/examples (app-todo.js, demo.html …)
- Live-Demos: https://l3p3.de/dev/lui/
- Lokale Spiegel in `referenz/`: README.md, index.d.ts, luix.dev.js

## 0. Die 12 Regeln, die KIs zuerst verinnerlichen (aus echten Fehlern)
1. **Descriptor ohne Klassen:** `tag[attr=val]…` — der Tag-Teil darf kein `.`, `#`,
   ` ` oder Großbuchstabe enthalten, sonst `dom: invalid tag`. Klassen nur via
   `className`-Prop oder `F`.
2. **Return = flaches Array, stabile Länge:** bedingte Kinder als `null`-Slot,
   nie weglassen/spreaden, sonst `returned childs count changed`.
3. **Kinder = Nodes oder `null`/`false`/`true`:** nackte Strings → `invalid node type at N`.
   Text via `innerText`/`innerHTML`-Prop.
4. **`node(CompFn, …)` nur für Komponenten-Funktionen;** DOM-Tags immer `node_dom(...)`,
   sonst `component expected, use node_dom instead`.
5. **`hook_dom()` als Anweisung** vor dem Return-Array — sein Rückgabewert ist ein
   HTMLElement, keine Node; im Array → `invalid node type at 0`. **Im Root-Component
   erzeugt es kein Element** (rootElement ist gesetzt) → `<main>` etc. dort als
   `node_dom(...)`-Wrapper zurückgeben.
6. **`node_map` Item-Prop heißt `I`** (+ eigene Props). Item-Komponente braucht
   `hook_dom` als Wurzel; Items mit eindeutigen `id`.
7. **`hook_callback`/`hook_effect`/`hook_async`: deps werden VOR die Event-Args
   geschoben:** `fn(...deps, event)`. Der callback-Wrapper fängt den fn-Closure des
   **ersten Renders** → im fn-Body nur Argumente + stabile Werte (Setter, cmd,
   Modul-Fns); Item-Werte (z.B. id) über deps rutschen lassen.
8. **`hook_async`-getter liefert IMMER ein Promise** (`.then` wird verkettet),
   auch im „nichts-da"-Zustand: `Promise.resolve(null)`.
9. **Klassen via `F` überschreiben `className` komplett** → statische + bedingte
   Klassen gemeinsam in `F: {statisch: true, bedingt: bool}`.
10. **`defer()`/`defer_end()` nie während des Renderns** (Error), nur aus Event/Timer.
11. **Dev-Build überschreibt `window.onerror`** (Queue-Reset) → in app.js verketten,
    nicht ersetzen; Fehler-Log-Element VOR `init()` anlegen.
12. **hook_model-Transforms pure;** `cmd.x()`/Setter nie im eigenen Render dispatchen
    (wirft Sentinel ab), nur aus Handlern/Timer/Promise.

## 1. Einbau & Varianten — welche Datei wann?
| Datei | Inhalt | Wann |
|---|---|---|
| `lui.js` | Core, alle `C`-Funktionen | Produktion (klein) |
| `lui.dev.js` | Core + Fehlerchecks/Console-Logs | Entwicklung |
| `luix.js` / `luix.dev.js` | + alle `E`-Funktionen (extended) | wenn Extended-Hooks gebraucht |
| `lui.r.js` / `lui.r.dev.js` | RequireJS-Variante | Widget in fremder Seite |
| `lui.legacy.js` | IE5-Polyfills | Nur für sehr alte Browser |
| `lui.noeval.js` | kein `new Function()` | CSP-seitlich eingeschränkt |

CDN: `https://cdn.jsdelivr.net/gh/L3P3/lui@2/<datei>.js` registriert global `window.lui`.
**Extended (E) nötig für:** `hook_callback`, `hook_map`, `hook_sub`, `hook_delay`,
`hook_transition`, `hook_object_changes` (plus `defer`/`hook_async`/`hook_effect`
je nach Variante — Sicherheitsnetz: **luix.dev.js** deckt alles ab).
Dieses Projekt: `luix.dev.js` (Dev-Checks zeigen Fehler sofort im Browser).
Für Release ggf. auf `luix.js`/`lui.js` wechseln und Selbsttest erneut laufen lassen.

## 2. Grundmodelle
- **Komponente:** Funktion `(props) => flaches Node-Array | null`. Hooks nur direkt
  im Funktionsrumpf (Reihenfolge = Identität); `hook_assert`/`hook_rerender` überall.
- **init(Root, rootEl?=body, props?):** mountet einmalig; rootElement gehört danach
  lui (nicht anfassen). Root-Attribute via `hook_dom` im Root-Component.
- **node(Comp, props?, children?):** Komponenten-Instanz. props/children optional.
- **node_dom(descriptor, attrs?, children?):** DOM-Instanz. Children auch als
  `attrs.C`.
- **Descriptor-Grammar:** `tag[a=b][c]` — Attribute alphabetisch; Werte mit Leerzeichen
  nur hinter `=`; `#handle` nur nach `dom_define`. Statische attrs im Descriptor sind
  schneller (Node-Reuse).
- **Props:** erster Buchstabe klein (sonst `capital prop`). Sonder: `C` (Kinder),
  `D` (dataset), `F` (CSS-Klassen-Flags), `R` (ref-Callback), `S` (style-Object).
  Alle anderen → `el[prop]=wert` (z.B. `innerText`, `innerHTML`, `value`, `checked`,
  `onclick`…). Props werden nur bei **Änderung** neu applied (Diff via hook_object_changes)
  → String-Props (className) sind gratis stabil.
- **Events:** `onclick`, `oninput`, `onsubmit`, `onchange`… als Element-Properties;
  Referenz muss stabil sein (hook_static/hook_callback), sonst Re-Setzung.
- **Kontrollierte Inputs:** `value: String(state)` + `oninput: setter` → Element
  folgt dem State (auch bei programmatischer State-Änderung wie „Zufallsfarbe").

### Wirkmechanik intern (Fakten aus src/lui.js) — damit versteht man, WARUM die Regeln gelten
- **Instanzen & Slots:** Jede Komponenten-Instanz hat ein Slots-Array
  (`current_slots`). Hooks lesen/schreiben **per Index = Aufrufreihenfolge**.
  Weicht die Reihenfolge im nächsten Render ab → `inconsistent hook order`.
  Darum: Hooks nie in if/loop/callback. Stateless-Hooks (`hook_assert`) nutzen
  keinen Slot und dürfen überall.
- **Rendern:** `render()` (intern `ya`) arbeitet die verschmutzte Liste ab:
  pro Instanz wird die Komponenten-Funktion aufgerufen und das Rückgabe-Array
  **indexweise gegen den alten Kinder-Slot-Array** abgeglichen (`x[]`/`u[]`):
  gleicher Index + gleicher Typ → Props-Diff; Typwechsel → `node type changed`;
  Kind fehlt im neuen Array → Unmount. Länge wechselt → Error.
- **Props-Diff:** `hook_object_changes` vergibt/gegen den vorherigen Render
  (hook_prev): nur geänderte Keys werden applied (`el[key]=value` bzw. F→className,
  S→style, D→dataset). Deshalb sind stabile Props (Strings, Fns) gratis.
- **DOM-Erzeugung:** Descriptor → gecachtes Template-Element (`dom_cache`),
  pro Instanz `cloneNode`; statische Descriptor-Attrs landen im Template
  (Node-Reuse, weniger Diffing).
- **Re-Render-Trigger:** Setter/cmd mutate den Slot und markieren die Instanz
  (`dirtify`); ohne `defer` läuft `render()` **synchron** weiter, mit `defer`
  gesammelt in einem `requestAnimationFrame` (`defer_end` erzwingt sofort).
- **node_map:** pro Item-Key ein Slot-Eintrag; Reorder via `insertBefore`,
  verschwindende Keys werden unmounted; Item-Props (`I` + extra) werden gediffed,
  damit Items bei stabilen Callbacks gar nicht erst rendern.
- **Unmount:** läuft den Instanz-Baum ab, ruft Effect-Cleanups (Slots m:3) und
  entfernt DOM; hook_async-Commit prüft nachträglich, ob die deps noch aktuell sind.
- **model-Validierung:** neuer State wird rekursiv geprüft (kein `undefined`,
  nur Plain-Objekte/Arrays) → impure/garbage Transforms fliegen als Error.

## 3. API-Referenz (verifiziert, v2.5.6)
### `hook_dom(descriptor, attrs?)` → HTMLElement
Wurzelement der Komponente; umschließt die Return-Kinder. **Nicht** im Return-Array.
Pro Komponente genau einmal, nie überspringen. `attrs.C`/`attrs.R` verboten.
`attrs` muss stabil vorhanden/nicht vorhanden sein (`attributes presence`).
**Sonderfall Root:** `init(Root, rootEl)` setzt das rootElement schon vorab
(`e.j = rootEl`); hook_dom erzeugt dann **nie** ein Element — der Descriptor wird
ignoriert, `attrs` landen auf dem rootElement (body). Will man im Root ein echtes
Wurzelement (z.B. `<main>`), dieses explizit als `node_dom('main', null, [...])`
zurückgeben. *Verifiziert: src init/hook_dom + Browser-DOM (main fehlte ganz).*

### `hook_state(initial)` → `[wert, setter(wert), getter()]`
Setter nimmt einfachen Wert (kein Updater!), re-rendert **synchron**, Array stabil.
*src ~1514.*

### `hook_static(wert?)` → wert (oder `{}` ohne Argument)
Erst-Render-Wert kommt für immer raus. Für stabile Handler/Refs/Objekte.
*src ~1556.*

### `hook_callback(fn, deps[])` → stabile Funktion
Wrapper ruft `fn(...deps, ...eventArgs)`; deps werden pro Render aktualisiert,
fn-Closure NICHT; leere deps → Error `deps required, use hook_static instead`;
Längenwechsel → Error. deps-first!
*src ~1651.*

### `hook_effect(fn, deps?)` → void
`fn(...deps)` läuft **synchron** beim Render; optional Cleanup-Funktion zurückgeben
(wird bei deps-Wechsel/Unmount mit ALTEN deps aufgerufen). Ohne deps: nur Mount.
`fn.then`-Rückgabe → Error `effect function must be synchronous`.
*src ~1371.*

### `hook_async(getter, deps?, fallback?)` → T
`getter(...deps)` MUSS Promise liefern. Fallback nur wenn 3. Arg ≠ undefined
(`null` übergeben = echtes null-Fallback). Commit nur wenn deps unverändert.
*src ~1441.*

### `hook_model({init, …transforms}, init_arg?)` → `[state, cmd]`
`init(null_, init_arg)` = Start; Transforms `(state, ...payload)` pure, geben neuen
State zurück; State wird validiert (kein `undefined` etc.). `cmd` stabil.
Dispatch während eigenem Render → Sentinel-Abort; sonst ok.
*src ~2116.*

### `node_map(Comp, items[], props?)` → node
Item → Prop `I`; props zusätzlich. Items: number/string/Objekt mit eindeutiger `id`;
gleiche Werte verboten. Länge darf wechseln (das ist der Punkt). Item-Comp braucht
`hook_dom`. Extra-Props mit stabilen Fns → Items rendern nicht neu.
*src ~700-760, 1200-1230.*

### `defer()` / `defer_end()` → void
`defer`: synchrones Rendern aus bis Frame-Ende (Setter bündeln); `defer_end`:
sofort rendern. Beide nur außerhalb des Renderns.
*src ~2575.*

### `init(Root, rootEl?, props?)` → void
Einmalig. `rootEl.innerHTML=""` davor; `_lui_used`-Schutz gegen Doppel-Mount.

## 4. Fehler-Decode-Tabelle (aus diesem Projekt)
| Meldung | Ursache | Fix |
|---|---|---|
| `dom: invalid tag` | `.`/`#`/Space/Großbuchstabe im Descriptor-Tag | Klassen raus aus Descriptor |
| `component expected, use node_dom instead` | `node('div'…)` | `node_dom` |
| `invalid node type at N` | String-Kind oder hook_dom-Element im Array | Nodes bzw. Anweisung |
| `returned childs count changed` | Kinderanzahl schwankt | null-Slots |
| `deps required, use hook_static instead` | hook_callback ohne deps | deps oder hook_static |
| `effect function must be synchronous` | async fn als effect | Timer/Promise entkoppeln |
| `defer while rendering` | defer im Render | in Event/Timer verschieben |
| `attributes presence` | props mal ja mal nein | pro Element stabil |
| `capital prop: X` | Props-Key groß | klein bzw. Sonderprop |
| `node_map item components must have a hook_dom` | Wurzel fehlt | hook_dom |
| `model state must not contain …` | impure/undefinite Transforms | pure Transforms |
| TypeError `.then` von null | hook_async-getter ohne Promise | immer Promise |

## 5. Effizienz-Merke
- Stabile Callbacks (hook_static/hook_callback) → Kinder re-rendern nicht.
- `className`-String statt `F` für statische Klassen (kein Re-apply).
- `defer()` bündelt mehrere Setter in einen Render.
- Listen immer `node_map` (Reorder/Reuse), nie `items.map(node)` in Loop.
- Kontrollierte Props nur wo nötig; Slider/Text-Felder via `value`-Prop.

## 6. Selbsttest-Muster (optional; in DIESEM Projekt auf User-Wunsch entfernt)
Muster für künftige Projekte: Query-Flag (`?test=1`) schaltet Prüfungen frei;
Log-Element VOR `init()` anlegen (onerror läuft schon während init),
`window.onerror` des Dev-Builds verketten statt ersetzen, nach Mount per
`setTimeout` DOM-Struktur + synthetische Klicks/Events prüfen, Ergebnis in
`document.title` + `<pre>` schreiben. So läuft ein Projekt ohne
Browser-Automation testbar. Fehler der Prüfungen selbst zuerst im Console-Log
suchen, bevor man der App einen Bug schreibt.

## 7. Nicht in diesem Projekt verifiziert (nur README-Wissen, mit Vorsicht genießen)
`hook_memo(getter,deps)`, `hook_prev(value,initial)`, `hook_sub(getter,deps)`,
`hook_map(getter,items,deps)`, `hook_delay(ms)`, `hook_transition(target,ms)`,
`hook_object_changes(obj)`, `hook_rerender()`, `dom_define(handle,descriptor,props)`,
`now()` — Signaturen in `referenz/index.d.ts`; Verhalten hier **nicht** getestet.
Ebenfalls ungetestet: SSR (lui-ssr), Template-Files, RequireJS/Legacy/Noeval-Varianten.