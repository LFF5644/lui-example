/* LUI Demo-App — zeigt die wichtigsten Features von lui + luix (v2.5.6).
   Alle Komponenten sind einfache Funktionen, die flache Node-Arrays zurückgeben.
   Verwendet wird die erweiterte Dev-Variante (luix.dev.js), damit
   hook_callback, hook_static, hook_async, hook_effect verfügbar sind
   und alle Dev-Prüfungen aktiv sind.

   Eingehaltene Framework-Regeln (Quelle: github.com/L3P3/lui, src/lui.js):
   - Descriptor = Tag + [attrs], ohne Punkte/#/Großbuchstaben
     (sonst "dom: invalid tag"). Klassen daher über className/F-Props.
   - Komponenten geben ein FLACHES Array mit STABILER Länge zurück
     (bedingte Slots = null, nie weglassen).
   - node_map übergibt das Item als Prop `I`; Item-Komponenten brauchen
     hook_dom als Wurzel.
   - hook_async: getter MUSS immer ein Promise liefern (auch im Block-Zustand).
   - hook_callback/hook_effect/hook_async: deps kommen VOR den Event-Args.
   - defer()/defer_end() nur außerhalb des Renderns (aus Event/Timer).
   - hook_model-Transforms pure; cmd nur aus Handlern/Timer dispatchen. */

/* lui's Dev-Build überschreibt window.onerror (Render-Queue-Reset) —
   mitverketten statt ersetzen, Errors laufen über die Console. */
const lui_onerror = window.onerror;
window.onerror = (...args) => {
  if (typeof lui_onerror === 'function') lui_onerror(...args);
  return false;
};

const { init, node, node_dom, node_map, hook_dom, hook_effect,
  hook_state, hook_model, hook_callback, hook_static, hook_async } = window.lui;

/* ------------------------------------------------------------------ */
/* 1. Zähler — hook_state + bedingte CSS-Klasse (F) für Pop-Animation */
/* ------------------------------------------------------------------ */
function Zaehler() {
  const [count, set_count, count_get] = hook_state(0);
  const [pop, set_pop] = hook_state(false);
  const [step, set_step] = hook_state(1);

  // Pop-Animation; Setter sind stabil → hook_static sicher.
  const poppen = hook_static(() => {
    set_pop(true);
    setTimeout(() => set_pop(false), 300);
  });

  // hook_callback ruft fn(...deps, event) auf — deps kommen VOR dem Event.
  // Nur Argumente + stabile Werte im fn-Body (Wrapper bleibt Erst-Render-Closure).
  // Delta NICHT aus dem Button-Text parsen (Label zeigt ja jetzt den Schritt).
  const minus = hook_callback((step) => {
    set_count(count_get() - step);
    poppen();
  }, [step]);
  const plus = hook_callback((step) => {
    set_count(count_get() + step);
    poppen();
  }, [step]);

  const zuruecksetzen = hook_static(() => set_count(0));
  const schritt = hook_static((e) => {
    set_step(Math.max(1, Number(e.target.value) || 1));
  });

  // hook_dom gibt das ELEMENT zurück, keine Node → nur als Anweisung,
  // nie im Return-Array!
  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: 'hook_state + CSS-Animation' }),
      node_dom('span', { innerText: 'Zähler' }),
    ]),
    // statische + bedingte Klasse gemeinsam in F (F überschreibt className)
    node_dom('p', { F: { big: true, pop }, innerText: String(count) }),
    node_dom('div', { className: 'row' }, [
      node_dom('button', { className: 'danger', innerText: '-' + step, onclick: minus }),
      node_dom('button', { innerText: '+' + step, onclick: plus }),
      node_dom('button', { innerText: 'Zurücksetzen', onclick: zuruecksetzen }),
    ]),
    node_dom('label', { innerText: 'Schrittweite: ' }),
    node_dom('input[type=number][min=1][value=1]', { oninput: schritt }),
  ];
}

/* ------------------------------------------------------------------ */
/* 2. Farbdemo — hook_state für mehreren Werten + defer-Bündelung     */
/* ------------------------------------------------------------------ */
function Farbe() {
  const [hue, set_hue] = hook_state(265);
  const [saettigung, set_saettigung] = hook_state(70);
  const [hell, set_hell] = hook_state(55);

  // Mehrere Setter in einem deferred-Block = EIN Re-Render (nur aus Event!).
  const zufall = hook_static(() => {
    window.lui.defer();
    set_hue(Math.floor(Math.random() * 360));
    set_saettigung(50 + Math.floor(Math.random() * 40));
    set_hell(45 + Math.floor(Math.random() * 25));
    window.lui.defer_end();
  });

  // Slider-Werte sind Strings → mit + in Zahlen wandeln.
  const hue_setzer = hook_static((e) => set_hue(+e.target.value));
  const saettigung_setzer = hook_static((e) => set_saettigung(+e.target.value));
  const hell_setzer = hook_static((e) => set_hell(+e.target.value));

  const farbe = `hsl(${hue},${saettigung}%,${hell}%)`;

  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: 'defer() bündelt mehrere Setter' }),
      node_dom('span', { innerText: 'Farbdemo' }),
    ]),
    node_dom('div', { S: { background: farbe }, className: 'swatch' }),
    node_dom('div', { className: 'row' }, [
      // Kontrolliert über value-Prop: Slider folgen dem State (auch bei
      // Zufallsfarbe), lui applied geänderte Props beim Re-Render.
      node_dom('input[type=range][max=360][min=0]', { oninput: hue_setzer, value: String(hue) }),
      node_dom('input[type=range][max=100][min=20]', { oninput: saettigung_setzer, value: String(saettigung) }),
      node_dom('input[type=range][max=80][min=20]', { oninput: hell_setzer, value: String(hell) }),
    ]),
    node_dom('div', { className: 'row' }, [
      node_dom('button', { className: 'primary', innerText: '🎲 Zufallsfarbe', onclick: zufall }),
    ]),
  ];
}

/* ------------------------------------------------------------------ */
/* 3. Todos — hook_model (reine Transforms) + node_map + Filter      */
/* ------------------------------------------------------------------ */
function TodoEintrag(props) {
  // node_map übergibt das Item als Prop `I` (nicht z.B. `todo`!).
  const { I: todo, umschalten, entfernen } = props;

  // cmd-Funktionen aus hook_model sind stabil → hook_static sicher.
  // todo.id ist pro Listeneintrag konstant, daher stabil im Closure.
  const klick = hook_static((e) => umschalten(todo.id));
  const loeschen = hook_static(() => entfernen(todo.id));

  hook_dom('li', { F: { done: todo.done } });

  return [
    node_dom('input[type=checkbox]', { checked: todo.done, onclick: klick }),
    node_dom('span', { className: 'txt', innerText: todo.text }),
    node_dom('button', { className: 'mini', innerText: '✕', onclick: loeschen }),
  ];
}

function Todos() {
  const [todos, cmd] = hook_model({
    init: () => [
      { id: 1, text: 'lui.js ausprobieren', done: true },
      { id: 2, text: 'Demo-App bauen', done: false },
      { id: 3, text: 'Diesen Punkt abhaken', done: false },
    ],
    // pure Transforms: neue id = Maximum + 1 (kein externer Zähler!)
    hinzu: (s, text) => [...s, { id: (s.length ? s[s.length - 1].id : 0) + 1, text, done: false }],
    umschalten: (s, id) => s.map(t => (t.id === id ? { ...t, done: !t.done } : t)),
    entfernen: (s, id) => s.filter(t => t.id !== id),
  });

  const [neuerText, set_neuerText] = hook_state('');
  const [nurOffene, set_nurOffene] = hook_state(false);

  // neuerText ist State → hook_callback mit Deps, sonst stale Closure.
  // Deps-first: (text, e) statt (e, text)!
  const einreichen = hook_callback((text, e) => {
    e.preventDefault();
    const t = text.trim();
    if (t) cmd.hinzu(t);
    set_neuerText('');
  }, [neuerText]);

  const text_setzer = hook_static((e) => set_neuerText(e.target.value));
  const filter_wechsel = hook_static((e) => set_nurOffene(e.target.checked));

  // Sichtbarkeit im Parent filtern: node_map handhabt die Listenlänge.
  const sichtbar = nurOffene ? todos.filter(t => !t.done) : todos;
  const offen = todos.filter(t => !t.done).length;

  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: `hook_model · ${offen} offen von ${todos.length}` }),
      node_dom('span', { innerText: 'Todos' }),
    ]),
    node_dom('form', { className: 'row', onsubmit: einreichen }, [
      node_dom('input[type=text][placeholder=Neue Aufgabe]', {
        oninput: text_setzer,
        value: neuerText,
      }),
      node_dom('button[type=submit]', { className: 'primary', innerText: 'Hinzufügen' }),
    ]),
    node_dom('ul', { className: 'todos' }, [
      node_map(TodoEintrag, sichtbar, {
        entfernen: cmd.entfernen,
        umschalten: cmd.umschalten,
      }),
    ]),
    node_dom('label', { className: 'check' }, [
      node_dom('input[type=checkbox]', { checked: nurOffene, onchange: filter_wechsel }),
      node_dom('span', { innerText: 'nur offene anzeigen' }),
    ]),
  ];
}

/* ------------------------------------------------------------------ */
/* 4. Ampel — hook_model + hook_effect mit Auto-Modus und Cleanup     */
/* ------------------------------------------------------------------ */
const FOLGE = ['gruen', 'gelb', 'rot'];
const AMPel_ON = { gruen: 'on-green', gelb: 'on-yellow', rot: 'on-red' };

function Ampel() {
  const [zustand, cmd] = hook_model({
    init: () => 'rot',
    naechste: (s) => FOLGE[(FOLGE.indexOf(s) + 1) % FOLGE.length],
  });
  const [auto, set_auto] = hook_state(false);

  // Effect läuft synchron beim Render; [auto]: läuft nur solange auto true.
  // Cleanup räumt den Timer beim Wechsel bzw. Unmount ab.
  hook_effect((auto) => {
    if (!auto) return;
    const timer = setInterval(() => cmd.naechste(), 1000);
    return () => clearInterval(timer);
  }, [auto]);

  const weiter = hook_static(() => cmd.naechste());
  // auto ist State → hook_callback mit Deps (deps-first), sonst stale Closure.
  const auto_wechsel = hook_callback((auto) => set_auto(!auto), [auto]);

  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: 'hook_model + hook_effect (Timer)' }),
      node_dom('span', { innerText: 'Ampel' }),
    ]),
    // F überschreibt className → Basis-Klasse `light` mit in F legen.
    node_dom('div', { className: 'row' }, FOLGE.map((name) => node_dom('div', {
      F: {
        light: true,
        [AMPel_ON[name]]: zustand === name,
      },
    }))),
    node_dom('div', { className: 'row' }, [
      node_dom('button', { className: 'primary', innerText: '▶ Weiter', onclick: weiter }),
      node_dom('button', { innerText: auto ? '⏸ Auto aus' : '▶ Auto an', onclick: auto_wechsel }),
    ]),
  ];
}

/* ------------------------------------------------------------------ */
/* 5. Uhr — hook_state + hook_effect (Intl-Formatierung, de-DE)       */
/* ------------------------------------------------------------------ */
// Der Formatter ist reine Konstante → auf Modulebene, nicht im Hook.
const DATUM_FORMAT = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

function Uhr() {
  const [zeit, set_zeit] = hook_state(new Date());

  // Effect ohne Deps: einmal beim Mount; Cleanup räumt den Interval ab.
  hook_effect(() => {
    const timer = setInterval(() => set_zeit(new Date()), 1000);
    return () => clearInterval(timer);
  });

  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: 'hook_effect + Intl (de-DE)' }),
      node_dom('span', { innerText: 'Uhr' }),
    ]),
    node_dom('p', { className: 'clock', innerText: DATUM_FORMAT.format(zeit) }),
    node_dom('p', { className: 'muted', innerText: 'Jede Sekunde neu gerendert — nur diese Karte.' }),
  ];
}

/* ------------------------------------------------------------------ */
/* 6. Geheimnis — hook_async (Ladezustand)                            */
/* ------------------------------------------------------------------ */
function Geheimnis() {
  const [freigegeben, set_freigegeben] = hook_state(false);
  const [passwort, set_passwort] = hook_state('');

  // passwort ist State → hook_callback mit Deps (deps-first!).
  const pruefen = hook_callback((passwort, e) => {
    e.preventDefault();
    if (passwort === 'lui') set_freigegeben(true);
    else set_passwort('');
  }, [passwort]);

  const passwort_setzer = hook_static((e) => set_passwort(e.target.value));

  // hook_async ruft getter(...deps) auf und verkettet .then() —
  // der getter muss ALSO immer ein Promise liefern (hier: resolved null).
  const daten = hook_async((freigegeben) => (
    freigegeben
      ? new Promise((resolve) => {
        setTimeout(() => resolve('🎉 Gesichert: lui.js ist leicht, aber nur mit den richtigen Hooks!'), 800);
      })
      : Promise.resolve(null)
  ), [freigegeben], null);

  // Stabile Kinderanzahl (5): bedingte Slots mit null belegen,
  // das Array darf nie schrumpfen/wachsen ("returned childs count changed").
  hook_dom('section', { className: 'card' });

  return [
    node_dom('h2', null, [
      node_dom('small', { innerText: 'hook_async · Passwort: „lui“' }),
      node_dom('span', { innerText: 'Geheimnis' }),
    ]),
    freigegeben
      ? node_dom('p', { innerText: daten || 'Lade…' })
      : null,
    freigegeben
      ? null
      : node_dom('form', { className: 'row', onsubmit: pruefen }, [
        node_dom('input[type=password][placeholder=Passwort]', {
          oninput: passwort_setzer,
          value: passwort,
        }),
        node_dom('button[type=submit]', { className: 'primary', innerText: 'Öffnen' }),
      ]),
    freigegeben
      ? null
      : node_dom('p', { className: 'muted', innerText: 'Tipp: Passwort ist „lui“.' }),
  ];
}

/* ------------------------------------------------------------------ */
/* App-Wurzel                                                         */
/* ------------------------------------------------------------------ */
function App() {
  // ACHTUNG Root: hook_dom('main') wäre hier ein No-op — init() setzt body
  // schon als rootElement, hook_dom erzeugt nie ein Element wenn e.j gesetzt
  // ist (Descriptor wird dann ignoriert, props landen auf body). Also main
  // explizit als Nodewraper:
  return [
    node_dom('main', null, [
      node_dom('h1', { innerHTML: 'LUI <span>Demo</span>' }),
      node_dom('p', { className: 'sub', innerText: 'Kleines Framework, große Wirkung — sei gegrüßt!' }),
      node(Zaehler, null),
      node(Farbe, null),
      node(Todos, null),
      node(Ampel, null),
      node(Uhr, null),
      node(Geheimnis, null),
      node_dom('footer', { innerText: 'Gebaut mit lui.js · github.com/L3P3/lui' }),
    ]),
  ];
}

init(App);