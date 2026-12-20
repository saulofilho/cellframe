# Cellframe

![Cellframe: a double-line box with the tagline, beside four boxes in the PRESS F1, Back to 1985, BURN-IN and COLD CASE themes](media/card.png)

**Docs and live demo: <https://saulofilho.github.io/cellframe/>**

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
| 0 | cell model: measure a cell, check box glyphs are one cell wide | ✅ |
| 1 | `box`: light ┌─┐ heavy ┏━┓ double ╔═╗ round ╭─╮, notched title and foot, rules, fill | ✅ |
| 2 | `table`, `bar` (+ busy bar), `spark`, `spin`, and parts inside boxes | ✅ |
| 3 | controls: `[ OK ]` buttons with key letter, checkboxes, radios, inputs, keyboard | ✅ |
| 4 | windows: close glyph, shadow, cell-grid placement, stacking, modal, exploding open/close | ✅ |
| 5 | themes from each project's palette, `alert` / `pop` tones, contrast tests | ✅ |
| 6 | docs page with copyable markup, ready for GitHub Pages; adopted in press-f1 | ✅ |

The whole plan is in [PLAN.md](PLAN.md). All four projects use it now.

## Use it in a project

No build step and nothing to install. Copy the three files in `src/` into
the project (each project keeps its own copy; there is no shared CDN) and add:

```html
<link rel="stylesheet" href="vendor/cellframe/cellframe.css">
<link rel="stylesheet" href="vendor/cellframe/themes.css">
<script defer src="vendor/cellframe/cellframe.js"></script>
```

The docs page (`index.html`) shows every part with its markup under it and a
Copy button. It is a static page, so GitHub Pages can serve it straight from
the root of `main` (a `.nojekyll` file is included).

First adopter: **press-f1**, whose front panel and keypad under the screen
are Cellframe boxes in the PRESS F1 theme, with `data-keys="alt"` because the
page's own BIOS screen owns the keyboard.

Second: **back-to-1985**, a page that is one canvas. Cellframe draws the
notice window that explodes open over the desktop on small or touch screens,
with Start and Tour buttons.

Third: **burn-in**, whose status line under the preview is a heavy "TUBE
STATUS" box in the BURN-IN theme; it turns to the `alert` tone (red
phosphor) when no ink is found.

Fourth: **cold-case-fm1**, whose site draws the effect pads (FX held + a
key) as a round-edged `table` in the cold-case theme.

A box or table wider than its container (a table on a phone) scrolls
sideways instead of losing its right edge. `fill` boxes always fit, and
windows sit on their desk, so those two still clip.

## Box attributes

![Light, heavy, double and round boxes in the four themes](media/boxes.png)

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

## Table

![Tables in the Back to 1985, PRESS F1 and COLD CASE themes, with headers, column alignment and joins in the box weight](media/tables.png)

```html
<pre class="tui" data-tui="table" data-weight="double" data-title="DRIVES" data-align="l l r">
DEVICE | TYPE         | SIZE
IDE0   | QUANTUM 540A | 540M
---
FDD A  | 1.44M        | 1440K
</pre>
```

Cells are split by `|`; the first row is the header (turn it off with
`data-header="0"`). `data-align` takes `l`, `r` or `c` per column. `---` and
`===` rows draw rules across the columns. With `data-cols` the last column
grows, or the widest columns shrink. Box attributes (`data-weight`,
`data-title`, `data-foot`, …) work the same. The drawing is hidden from screen
readers, which get a real, visually hidden `<table>` with the same words.

## Bar, spark, spin

Inline parts. They work on their own or inside a box or table cell, where they
count in cells like text.

```html
<span data-tui="bar" data-value="0.73" data-cols="20" data-percent data-label="Memory"></span>
<span data-tui="bar" data-value="busy" data-cols="20" data-size="4" data-label="Scanning"></span>
<span data-tui="spark" data-values="1 3 5 8 5 3" data-label="Signal"></span>
<span data-tui="spin" data-frames="braille" data-label="Loading"></span>
```

| part | attributes |
|---|---|
| `bar` | `data-value` (number, or `busy`), `data-max` (default 1), `data-cols` (default 20), `data-fine` (eighth blocks ▏▎▍▌▋▊▉), `data-percent`, `data-full` / `data-empty` (one glyph each, default █ ░), `data-size` (busy block, default 3), `data-rate` (ms per step, default 100), `data-label` |
| `spark` | `data-values`, or numbers as the element's text; `data-min` / `data-max` (default: the values' own), `data-cols` (keep the last n), `data-label` |
| `spin` | `data-frames`: `braille` ⠋⠙⠹ · `line` \|/- · `quarter` ▖▘▝▗ · `shade` ░▒▓█, or any string of glyphs; `data-rate`; `data-label` |

- A bar is a `role="progressbar"` with `aria-valuenow`; a busy bar has
  `aria-busy`. A spark's numbers are kept as visually hidden text.
- Everything that moves (busy bars, spinners) runs on one shared clock, so
  they step together, and pauses while the tab is hidden. Under
  `prefers-reduced-motion: reduce` they stand still.
- A spinner glyph sits in a one-cell (`1ch`) box, so a font that lacks braille
  cannot push the box edge out.
- Change a part's attributes (even one drawn inside a box) and the box
  redraws.

Theme variables for parts: `--cf-bar`, `--cf-bar-empty`, `--cf-spark`,
`--cf-spin`, `--cf-th`, `--cf-th-weight`.

## Controls

![A Save As dialog, a BIOS setup page with radios and checkboxes, a phosphor access panel and a noir case file, each with buttons and key letters](media/controls.png)

Real buttons, checkboxes, radios and text inputs, drawn in cells. They work
on their own or inside a box, where they count in cells like text.

```html
<pre class="tui" data-tui="box" data-title="Save As" data-title-align="center">
File name: <span data-tui="input" data-cols="16" data-hotkey="n" data-label="File name"><input value="REPORT.TXT"></span>
<label data-tui="check" data-hotkey="b"><input type="checkbox" checked> Make backup</label>
<label data-tui="radio" data-hotkey="a"><input type="radio" name="fmt" checked> ASCII</label>
::right <button data-tui="button" data-hotkey="o" data-default>OK</button> <button data-tui="button" data-hotkey="c" data-cancel>Cancel</button>
</pre>
```

```
┌─────────── Save As ───────────┐
│ File name: [REPORT.TXT      ] │
│ [x] Make backup               │
│ (•) ASCII                     │
│             [ OK ] [ Cancel ] │
└───────────────────────────────┘
```

| control | markup | cells |
|---|---|---|
| button | `<button data-tui="button">OK</button>` (any element works; it gets `role="button"`) | `[ OK ]` = label + 4 |
| check | `<label data-tui="check"><input type="checkbox"> Label</label>` | `[x] Label`; `[-]` when indeterminate |
| radio | `<label data-tui="radio"><input type="radio" name="g"> Label</label>` | `(•) Label`; the whole group redraws |
| input | `<span data-tui="input" data-cols="16"><input></span>` | `[` + 16 + `]`; the field is exactly `16ch` |

- `data-hotkey="o"`: the first matching letter of the label takes the accent.
  Inside a box, pressing that letter presses the control (unless you are
  typing in a field); **Alt+letter** works from anywhere, matched by physical
  key so macOS Option works too. The control gets `aria-keyshortcuts`.
- `data-keys="alt"` on a block (or any ancestor): the page owns the
  keyboard, so inside it only Alt+letter works (no bare letters, arrows,
  Enter or Esc). Use it when the page has its own key handling.
- Arrow keys move between the buttons of a box. **Enter** in a field presses
  the `data-default` button; **Esc** presses the `data-cancel` button.
  Disabled controls are skipped.
- Focus shows as inverted cells. A box line starting with `::right ` or
  `::center ` is placed that way in whole cells (for button rows).
- The controls are the real elements, never copies: listeners you add, focus,
  the caret and typed values all survive a redraw.

Theme variables for controls: `--cf-key`, `--cf-key-weight`, `--cf-key-deco`,
`--cf-mark`, `--cf-default`, `--cf-focus-bg`, `--cf-focus-fg`, `--cf-dim`,
`--cf-field-focus`.

## Windows

![Windows on two desks: a PRESS F1 About window and a red Save dialog with shadows, and two overlapping Back to 1985 windows on the dithered desk](media/windows.png)

```html
<div class="cf-desk" data-cf-theme="press-f1" style="height: 20lh">
  <button data-tui="button" data-hotkey="s" data-tui-open="w-save">Save &amp; Exit</button>
  <pre class="tui" id="w-save" data-tui="window" data-title="SAVE" data-modal data-shadow
       data-x="center" data-y="center" hidden>
SAVE to CMOS and EXIT (Y/N)?
::center <button data-tui="button" data-hotkey="y" data-default data-tui-close>Yes</button>  <button data-tui="button" data-hotkey="n" data-cancel data-tui-close>No</button>
</pre>
</div>
```

```
╔════════════ SAVE ════════════╗
║ SAVE to CMOS and EXIT (Y/N)? ║
║                              ║
║       [ Yes ]  [ No ]        ║
╚══════════════════════════════╝
```

A window is a box (double by default) with a centred title. It takes every
box attribute, plus:

| attribute | effect |
|---|---|
| `data-close` | a real close button `[■]` cut into the top edge at the left |
| `data-shadow` | dimmed cells offset exactly two cells right and one row down (`--cf-shadow`) |
| `data-x` / `data-y` | position on the container's cell grid, in cells, or `center`; the container must be positioned (`.cf-desk` is) |
| `data-modal` | `aria-modal`, and Tab stays inside the window |
| `data-steps` / `data-step` | burst frames (default 6) and ms per frame (default 32) |
| `data-esc="false"` | Esc does not close it |
| `hidden` | starts closed |

- `Cellframe.open(win)` and `Cellframe.close(win)` return promises. Or use
  markup: `data-tui-open="id"` on anything opens that window,
  `data-tui-close` inside a window (or `data-tui-close="id"`) closes it.
- **Exploding window:** opening draws an empty frame that grows from the
  centre to full size in whole cells, a fixed number of frames at a fixed step
  time, with no easing. Closing runs it backwards. Under
  `prefers-reduced-motion: reduce` the window just appears and disappears.
- On open, focus goes to the `data-default` button (or the first control);
  on close it returns to whatever opened the window. Esc presses the
  `data-cancel` button, or closes the window. A window comes to the front
  when you click or focus it. Windows get `role="dialog"` and an
  `aria-label` from their title. The `cf-open` and `cf-close` events bubble.

## Themes

![The theme sheet: each of the four themes plain, with the alert tone and with the pop tone](media/themes.png)

Set `data-cf-theme` on any ancestor. Each theme takes its colours from its
project's own palette:

| theme | from | look |
|---|---|---|
| `press-f1` | press-f1's EGA text-mode attributes | white on blue `#0000aa`, values yellow, selection and focus red, popups grey |
| `back-to-1985` | back-to-1985's 1-bit drawing | black on white, inverted titles, underlined key letters, dithered desk |
| `burn-in` | BURN-IN's Phosphor palette | green phosphor on black, red accent, glow and a red/cyan fringe |
| `cold-case` | COLD CASE's site | paper on ink, grey lines, blood red as the one colour |

Inside a theme, `data-cf-tone="alert"` (a warning: PRESS F1's red question
box, BURN-IN in red phosphor, COLD CASE on blood) or `data-cf-tone="pop"`
(a popup: PRESS F1's grey, COLD CASE on paper) recolours one box or window.

`test/themes.test.mjs` checks that every theme and tone defines the core
colours and passes WCAG contrast: text 4.5:1, lines and fills 3:1. Two
colours moved for this: COLD CASE's red text is `#ea2e36` (the site's
`#d3121c` is 3.6:1 on black), and key letters in PRESS F1's grey popup are
EGA blue (red on grey is 3.3:1).

**Fonts.** Cellframe uses the system monospace font (`ui-monospace`, SF Mono,
Menlo, Consolas, DejaVu Sans Mono…), where every glyph it draws as text is
one cell wide. A project can set `--cf-font`; if that font lacks a glyph and
the browser borrows a wider one, the cell check warns in the console.
Spinner glyphs sit in a one-cell box, so braille from another font is fine.

To make your own theme, copy one block of `src/themes.css`; the variables are
listed at the top of the file.

## Run

```bash
python3 -m http.server 9123
```

Then open http://localhost:9123. Tests for every layout (Node 18+, no
dependencies):

```bash
node --test test/
```

The images in `media/` (the share card, the PNG icon and the pictures in this
README) are drawn by Cellframe itself and rendered with headless Chrome
against the local server above. The card is `tools/card.html`; each README
picture is one section of the docs page, opened with `?shot=<section>`:

```bash
sh tools/make-images.sh
```

## Notes

Written from scratch from the general idea of a text-mode UI; no code, styles
or assets were taken from any other site or library. Licence: not chosen yet.
