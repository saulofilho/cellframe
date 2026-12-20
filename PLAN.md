# Cellframe — plan

A shared, framework-free TUI kit for the web. It draws boxes, tables, bars,
sparklines, spinners, buttons and windows out of box-drawing and block
characters. The markup is the same in every project; a theme gives the look.

First users: `press-f1/` (1999 BIOS ode), `back-to-1985/` (Windows 1.0 ode),
`burn-in/` (80s megacorp CRT ident), `cold-case-fm1/` (noir).

## Ground rules

- **Own implementation.** Written from the general idea of a text-mode UI only.
  No code, CSS, markup or assets are taken from any other site or library.
- **No frameworks, no build step.** One script, two style sheets. Drop them in
  a page with `<script defer>` and `<link>`; nothing to install.
- **Whole cells.** Everything is measured in monospace cells: widths, padding,
  buttons, brackets, window positions, animation steps. Nothing is ever placed
  at half a cell.
- **Readable by screen readers.** The words stay in the DOM as text. The drawn
  edges, rules and fills are `aria-hidden`.
- **Live.** Boxes redraw when their size or font changes (ResizeObserver,
  `document.fonts.ready`) and when nodes or attributes are added or changed
  (MutationObserver).
- **Motion is optional.** Anything that moves stands still under
  `prefers-reduced-motion: reduce`.
- English-only docs and demo. README updated in the same commit as each phase.

## Markup

```html
<pre class="tui" data-tui="box" data-weight="double"
     data-title="STATUS" data-title-align="center" data-foot="F1 HELP">
CPU    : <span class="cf-a">AM-486DX/66</span>
MEMORY : 16384K OK
---
IDE0   : QUANTUM 540A
</pre>
```

| attribute          | values                                   | default |
|--------------------|------------------------------------------|---------|
| `data-tui`         | `box` (later: `table bar spark spin button check input window`) | — |
| `data-weight`      | `light` ┌─┐ · `heavy` ┏━┓ · `double` ╔═╗ · `round` ╭─╮ | `light` |
| `data-title`       | text notched into the top edge           | none    |
| `data-title-align` | `left` · `center` · `right`              | `left`  |
| `data-foot`        | text notched into the bottom edge        | none    |
| `data-foot-align`  | `left` · `center` · `right`              | `left`  |
| `data-cols`        | outer width in cells, or `fill`          | fit content |
| `data-rows`        | minimum inner rows                       | content |
| `data-pad`         | inner padding in cells, left and right   | `1`     |
| `data-cf-theme`    | on any ancestor: `press-f1` · `back-to-1985` · `burn-in` · `cold-case` | none |

Content lines that are exactly `---` become a light rule across the box
(╟──╢ in a double box); `===` becomes a rule in the box's own weight (╠══╣).
Inline elements (`<span class="cf-a">` accent, `<span class="cf-h">`
highlight, `<b>`, `<a>`) are kept.

JavaScript: `Cellframe.render(el)`, `Cellframe.set(el, content)`,
`Cellframe.measure(el)`, `Cellframe.refresh()`, and the pure
`Cellframe.layoutBox(lines, options)` that the tests drive.

## Phases

### Phase 0 — cell model ✅ (prototype)
- Measure one cell of the element's own font: width from 100 × `M`, height
  from the line box. Cache by font and line height.
- Check that box-drawing glyphs are one cell wide in that font; warn in the
  console when the browser fell back to a font where they are not.
- Expose the cell as CSS variables `--cf-cw` / `--cf-ch` on each element.
- Text width = code points (one cell each). Wide CJK / emoji are out of scope
  for now and noted as a known limit.
- Keep the source content of each element apart from what is drawn, so every
  redraw starts from the source.

### Phase 1 — box ✅ (prototype)
- Four weights: light, heavy, double, round.
- Title notched into the top edge (`┌─ TITLE ─────┐`), left, centred or right;
  same for a foot on the bottom edge. Too-long labels are cut with `…`.
- Fit-to-content, fixed `data-cols`, or `fill` (as many whole cells as the
  container holds, redrawn on resize).
- Rules `---` / `===` with the right tee glyphs for each weight.
- Node tests on the pure layout: every row is the same width, labels land
  where asked, rules use the right tees.

### Phase 2 — table, bar, spark, spin ✅ (prototype)
- `table`: columns from a header row; widths in cells, alignment per column
  (`data-align="l r c"`), joins ┬ ┼ ┴ in the box's weight, optional header rule.
  Source as plain rows split by `|`; a visually hidden real `<table>` with
  the same words sits beside the drawing for screen readers.
  *(Built that way; reading a real `<table>` as the source is left for later.)*
- `bar`: `data-value` / `data-max`, filled with █ and ░, with eighth-blocks
  ▏▎▍▌▋▊▉ for the partial cell; label and percent in cells. Indeterminate busy
  bar (`data-value="busy"`): a block that steps one cell per tick. `role=
  "progressbar"` with `aria-valuenow`.
- `spark`: a list of numbers drawn with ▁▂▃▄▅▆▇█, scaled to min/max or given
  bounds; the numbers stay readable as text for screen readers.
- `spin`: frames ⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏ (and `| / - \`), one cell, a shared clock so all
  spinners on a page step together. Still under reduced motion.
- All three are inline parts that a box or table can hold: they count in cells
  like text, and changing their attributes redraws the box.
- Found while building: braille is often missing from the system mono and
  falls back to a wider font. Spinner glyphs sit in a `1ch` box, so the
  edge stays put.

### Phase 3 — controls inside boxes ✅ (prototype)
- `[ OK ]` buttons: real `<button>` elements drawn as cells, with the accent
  key letter (`data-hotkey="O"`) underlined/coloured and bound to Alt+key or the
  bare key inside a focused box. Focus shows as inverted cells.
- Checkboxes `[x]` / `[ ]` and radios `(•)` / `( )`: real inputs, drawn glyphs.
- Text inputs `[________]` with a block cursor; width in cells.
- Layout helpers to place a row of buttons right/centre in whole cells.
- Keyboard first: Tab order, arrow keys between buttons, Esc/Enter.
- Built: `button`, `check`, `radio`, `input`; `::right` / `::center` lines.
  Controls are live — the real element is drawn in place, never a copy — so
  listeners, focus, caret and value survive redraws. Found while building:
  drawing has to happen *after* deciding to redraw (a thrown-away drawing
  would carry the real controls off with it), and focus has to be noted
  *before* drawing. Both are covered now.

### Phase 4 — windows and the exploding window ✅ (prototype)
- `window`: a box with a title bar row, optional close glyph `[■]`, optional
  shadow drawn as ▒ or a dimmed cell offset by one cell right and one down.
- Positioned on the page's cell grid (`data-x`, `data-y` in cells).
- Open/close animation that "explodes" from the centre: each frame grows the
  frame by whole cells, a fixed number of frames, a fixed step time, no easing.
  Closing runs it backwards. `prefers-reduced-motion: reduce` → appears and
  disappears in one frame.
- Stack order, focus trapping for modal windows, Esc to close.
- Built that way. The shadow is a CSS shadow offset by exactly 2 cells and
  1 row, not ▒ glyphs: a background behind inline text leaves thin gaps
  between rows. Each burst frame is a small `<pre>` of whole cells placed
  inside the window while the real drawing waits hidden, so the controls
  inside are never disturbed.

### Phase 5 — themes ✅
Variables only (`--cf-bg --cf-fg --cf-edge --cf-title --cf-title-bg
--cf-accent --cf-hi --cf-glow --cf-font --cf-size --cf-lh`), set by
`[data-cf-theme]`. Prototype versions of all four exist already; this phase
tunes them against each project and picks fonts.
- **PRESS F1** — BIOS blue `#0000a8`, light grey text, white titles, yellow
  accents.
- **Back to 1985** — white ground, black ink, titles inverted (white on black),
  accents bold and underlined.
- **BURN-IN** — black, green phosphor with glow and a red/cyan chroma fringe,
  pale titles, yellow accents.
- **COLD CASE** — noir: black, white and grey, a single red accent.
- Decide whether to ship an OFL monospace font with full box-drawing coverage
  so lines join with no gaps on every platform, or keep system fonts.
- Done. Colours read from each project's code: press-f1 `src/screen.js` +
  `src/setup.js` (EGA attributes), back-to-1985 `src/gfx.js` + `src/wm.js`
  (1-bit, inverted active title, dithered grey), burn-in `js/presets.js`
  "Phosphor" + `css/site.css` (fringe), cold-case-fm1 `docs/index.html`
  (ink, paper, grey, blood). Added `alert` and `pop` tones per theme, and a
  contrast test (WCAG 4.5:1 text, 3:1 lines), which moved two colours.
- **Font decision: keep system fonts, ship none.** The system mono passes the
  one-cell check for every glyph drawn as text; the project fonts cannot
  stand in (PRECINCT has no box-drawing glyphs and 8-px cells; PRESS F1 and
  Back to 1985 draw their fonts on canvas). Projects may set `--cf-font`,
  and the Phase 0 check warns on any glyph that does not fit.

### Phase 6 — docs on GitHub Pages and first adoption ✅
- The demo page becomes the docs: every part, every attribute, the four
  themes side by side, copyable markup.
- Adopt in one project first — suggested **press-f1** (its BIOS screens are
  boxes and bars already) — by copying `src/` in (no shared CDN, each project
  stays self-contained), then the other three.

Done in v0.6:
- `index.html` is the docs: a table of contents, "Get started", every example
  with its own markup under it (copied by `docs.js` *before* Cellframe draws,
  so it is exactly what you write) and a Copy button, and a reference of every
  attribute and JS call. `.nojekyll` lets Pages serve it as is.
- Renamed `data-key` → **`data-hotkey`**: press-f1 (and any page with its own
  keypad) already uses `data-key` for the key a button sends.
- New **`data-keys="alt"`**: the page owns the keyboard; inside such a block
  only Alt+letter is handled.
- press-f1: front panel and keypad are two double boxes in the PRESS F1
  theme, copied into `press-f1/vendor/cellframe/`. Switches show on (yellow)
  and off (grey), like Setup's value and dim attributes.
- back-to-1985: the notice window for small and touch screens (the page is
  one canvas, so an overlay is the one place for it).
- burn-in: the tube status readout under the preview (the control panel is
  sliders and swatches, which are not text-mode parts).
- cold-case-fm1: the effect pads table on the site (docs/index.html).
  Found there: `.tui` had `max-width: 100%; overflow: hidden`, so a wide
  table was clipped on a phone. Fixed in the kit: a box or table that is not
  `fill` scrolls sideways (`overflow-x: auto`). At 375 px the docs page had
  17 such blocks, all clipped before.
- Still to do: turn Pages
  on in the repo settings (a step for the owner).

## Known risks

- **Gaps between rows.** Vertical lines join only when the line height matches
  the font's box glyphs. The default `--cf-lh` is tuned per font; a bundled
  font (Phase 5) would remove the guesswork.
- **Font fallback.** If a font lacks box glyphs the browser borrows them from
  another font with a different width. Phase 0 detects and warns.
- **Wide characters.** CJK and emoji take two cells; not handled yet.
- **Zoom and subpixels.** Cells are measured in fractional pixels; layout never
  depends on pixel positions, only on counts of cells, so zoom stays aligned.

## Port

Local preview: `python3 -m http.server 9123` (launch.json name `cellframe`).
