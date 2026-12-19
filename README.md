# Cellframe

A framework-free TUI kit for the web. Boxes, tables, bars, sparklines,
spinners, buttons and windows drawn in box-drawing and block characters,
measured in whole monospace cells. The markup is the same in every project;
a theme gives the look.

```html
<link rel="stylesheet" href="src/cellframe.css">
<link rel="stylesheet" href="src/themes.css">
<script defer src="src/cellframe.js"></script>

<div data-cf-theme="press-f1">
  <pre class="tui" data-tui="box" data-weight="double" data-title="STATUS">
CPU    : <span class="cf-a">AM-486DX/66</span>
MEMORY : 16384K OK
---
IDE0   : QUANTUM 540A
</pre>
</div>
```

```
╔═ STATUS ══════════════╗
║ CPU    : AM-486DX/66  ║
║ MEMORY : 16384K OK    ║
╟───────────────────────╢
║ IDE0   : QUANTUM 540A ║
╚═══════════════════════╝
```

Screen readers get the words; the drawn edges are `aria-hidden`. Boxes
redraw when their container resizes, when fonts load, and when boxes or their
attributes are added or changed.

## Status

| phase | what | state |
|---|---|---|
| 0 | cell model: measure a cell, check box glyphs are one cell wide | prototype ✅ |
| 1 | `box`: light ┌─┐ heavy ┏━┓ double ╔═╗ round ╭─╮, notched title and foot, rules, fill | prototype ✅ |
| 2 | `table`, `bar` (+ busy bar), `spark`, `spin` | next |
| 3 | controls: `[ OK ]` buttons with key letter, checkboxes, inputs | — |
| 4 | windows and the exploding open/close, whole-cell steps, still under reduced motion | — |
| 5 | themes: PRESS F1, Back to 1985, BURN-IN, COLD CASE (prototype values in) | — |
| 6 | docs on GitHub Pages, adoption in press-f1 first | — |

The whole plan is in [PLAN.md](PLAN.md).

## Box attributes

| attribute | values | default |
|---|---|---|
| `data-tui` | `box` | — |
| `data-weight` | `light` `heavy` `double` `round` | `light` |
| `data-title` / `data-foot` | text notched into the top / bottom edge | none |
| `data-title-align` / `data-foot-align` | `left` `center` `right` | `left` |
| `data-cols` | outer width in cells, or `fill` | fit content |
| `data-rows` | minimum inner rows | content |
| `data-pad` | inner padding in cells | `1` |
| `data-cf-theme` (any ancestor) | `press-f1` `back-to-1985` `burn-in` `cold-case` | none |

A content line of `---` draws a light rule, `===` a rule in the box's weight.
Inside a box, `<span class="cf-a">` is the accent colour and
`<span class="cf-h">` the highlight.

JavaScript: `Cellframe.set(el, text)` replaces a box's words and redraws;
`Cellframe.refresh()` re-measures and redraws everything;
`Cellframe.measure(el)` returns the cell `{w, h, ok}`.

## Run

```bash
python3 -m http.server 9123
```

Then open http://localhost:9123. Tests for the layout (Node 18+, no
dependencies):

```bash
node --test test/
```

## Notes

Written from scratch from the general idea of a text-mode UI; no code, styles
or assets were taken from any other site or library. Licence: not chosen yet.
