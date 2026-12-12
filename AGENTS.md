# AGENTS.md

Demo app built on the **lui.js** framework (github.com/L3P3/lui).

## Workspace state

- Directory is currently **empty** (no code, no git, no toolchain). Scaffold from scratch when asked.
- Intended setup: plain HTML + JS via CDN script tag, **no bundler, no npm install required**. Verify by opening the HTML file in a browser (or `python3 -m http.server`).
- There are no tests, linters, or typecheck scripts. Do not invent commands for them.

## lui framework gotchas (from the official README)

These are the rules that differ from React / common defaults and cause silent breakage:

- **Include:** `<script src="https://cdn.jsdelivr.net/gh/L3P3/lui@2/lui.js"></script>` registers a global `lui`. Use `lui.dev.js` while developing (extra error checks). Never use uncompiled `src/lui.js` from the repo.
- **Components** are plain functions `function C(props) { return [node, node, ...] }` returning a **flat array of nodes**. Never return a single node or nested arrays.
- **DOM nodes:** `node_dom('button[innerText=Go][disabled]', props)`. Descriptor is CSS-selector-like; static attributes in the descriptor are faster than in props — put them there and sort alphabetically.
- **Special props only** (not real DOM attrs): `C` (children), `D` (dataset), `F` (conditional CSS classes: `{cls: bool}`), `S` (inline styles), `R` (callback receiving the element, i.e. the `ref` equivalent). Everything else maps to attributes as strings.
- **Hooks are identified by calling order per instance.** Never call them inside `if`, loops, `switch`, or callbacks — only directly in the component body. Exceptions: stateless `hook_assert` and `hook_rerender` may be called anywhere.
- **`hook_state(initial)`** returns `[value, setter, getter]`. Setters re-render **synchronously** (unlike React batching). To batch multiple setter calls into one render, wrap them in `defer()` ... `defer_end()`.
- **Lists:** use `node_map(Comp, items, extraProps)` (not `node` in a loop). Items must be strings/numbers/objects with **unique `id`** — no duplicate values. A component used with `node_map` **must** use `hook_dom` as its root element.
- **`hook_dom(descriptor, props)`** wraps the component's children in that element; must not be skipped or called twice per component. Root attributes of the whole app go there too (not via legacy return patterns).
- **State machines:** `hook_model({init, ...pureTransforms})` — transforms must be pure (no mutation), Redux-style.
- **Callbacks passed as props:** define them outside the component, or wrap in `hook_callback` — otherwise the child re-renders every time (`new Function() !== new Function()`).
- **`init(Root, rootElement?, props?)`** mounts once (body by default). After `init`, lui owns the root element — don't touch it manually.
- **Variants matter:** core `lui.js` lacks some hooks (`hook_callback`, `hook_sub`, `hook_map`, `hook_transition`, `hook_delay`, `hook_object_changes`). Those need the **`x` (extended) variant** — see the `dist` branch of the repo for available combinations. Check the API table in the README for which variant a function needs.
- **Early exit:** `hook_assert(condition)` interrupts rendering of the current component (like `return null` but valid anywhere); pair with `hook_async(fn, deps, fallback)` for pending promises.
- **Exact signatures:** `index.d.ts` in the L3P3/lui repo is the source of truth (fetch it if unsure).

## References

- README: https://raw.githubusercontent.com/L3P3/lui/refs/heads/master/README.md
- Types: https://raw.githubusercontent.com/L3P3/lui/master/index.d.ts
- Example apps: `examples/` dir of the repo (minicraft is the richest), plus live demos at l3p3.de/dev/lui/