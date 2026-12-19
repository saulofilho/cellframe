// Demo page for Cellframe. Builds the theme × weight matrix after load,
// so every box there is drawn through the MutationObserver path.
(function () {
  'use strict';
  const WEIGHTS = ['light', 'heavy', 'double', 'round'];
  const THEMES = [
    { id: 'press-f1', name: 'PRESS F1', title: 'ALLIED MEGABITS BIOS', foot: 'F1 help',
      text: 'CPU    : <span class="cf-a">AM-486DX/66</span>\nMEMORY : 16384K OK\n---\nIDE0   : QUANTUM 540A\nIDE1   : <span class="cf-h">NONE</span>' },
    { id: 'back-to-1985', name: 'Back to 1985', title: 'MS-DOS Executive', foot: 'C:\\WINDOWS',
      text: '<span class="cf-a">A</span>:  <span class="cf-a">B</span>:  <span class="cf-a">C</span>:\n---\nCALC.EXE     CLOCK.EXE\nPAINT.EXE    WRITE.EXE\nREVERSI.EXE' },
    { id: 'burn-in', name: 'BURN-IN', title: 'ORBITAL SYSTEMS', foot: 'node 07',
      text: 'SIGNAL ▁▂▃▅▇█▇▅▃▂▁\nYIELD  <span class="cf-a">██████████</span>░░\n---\nSTAFF  ▇▆▅▄▃▂▁ DOWN\n<span class="cf-h">&gt;</span> OBEY_' },
    { id: 'cold-case', name: 'COLD CASE', title: 'CASE FILE 004', foot: '3/5 clues',
      text: 'SCENE : THE PIER, 02:14\nRAIN  : ▒▒▒▒▒▒▒▒░░\n---\nCLUES : ■ ■ ■ □ □\nWHO   : <span class="cf-a">THE SAXOPHONIST</span>' },
  ];

  const box = (attrs, html) => {
    const el = document.createElement('pre');
    el.className = 'tui';
    for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
    el.innerHTML = html;
    return el;
  };

  // matrix
  const matrix = document.getElementById('matrix');
  for (const t of THEMES) {
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.cfTheme = t.id;
    const name = document.createElement('p');
    name.className = 'theme-name';
    name.textContent = `data-cf-theme="${t.id}"  ·  ${t.name}`;
    row.appendChild(name);
    for (const w of WEIGHTS) {
      row.appendChild(box({ 'data-tui': 'box', 'data-weight': w, 'data-title': t.title, 'data-foot': `${w} · ${t.foot}` }, t.text));
    }
    matrix.appendChild(row);
  }

  // rules
  const rules = document.getElementById('rules');
  for (const w of WEIGHTS) {
    rules.appendChild(box({ 'data-tui': 'box', 'data-weight': w, 'data-title': w.toUpperCase() },
      'top\n---\nlight rule\n===\nown weight\n---\nbottom'));
  }

  // live controls
  const live = document.getElementById('live');
  const liveRow = document.getElementById('live-row');
  const ALIGNS = ['left', 'center', 'right'];
  const LIVE_THEMES = THEMES.map((t) => t.id);
  const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  let n = 0;
  document.getElementById('b-weight').onclick = () => { live.dataset.weight = cycle(WEIGHTS, live.dataset.weight || 'light'); };
  document.getElementById('b-align').onclick = () => { live.dataset.titleAlign = cycle(ALIGNS, live.dataset.titleAlign || 'left'); };
  document.getElementById('i-title').oninput = (e) => { live.dataset.title = e.target.value; };
  document.getElementById('b-text').onclick = () => {
    const lines = ['CALC.EXE', 'CLOCK.EXE', 'NOTEPAD.EXE', 'PAINT.EXE', 'REVERSI.EXE', 'WRITE.EXE'];
    const k = 1 + Math.floor(Math.random() * lines.length);
    Cellframe.set(live, lines.slice(0, k).join('\n'));
  };
  document.getElementById('b-add').onclick = () => {
    n += 1;
    liveRow.appendChild(box({ 'data-tui': 'box', 'data-weight': WEIGHTS[n % 4], 'data-title': `BOX ${n}` }, `added #${n}\nby script`));
  };
  document.getElementById('b-theme').onclick = () => { liveRow.dataset.cfTheme = cycle(LIVE_THEMES, liveRow.dataset.cfTheme); };

  // cell report
  const report = () => {
    const seen = new Map();
    document.querySelectorAll('.tui').forEach((el) => {
      const c = Cellframe.measure(el);
      const f = getComputedStyle(el).fontFamily.split(',')[0];
      const k = `${f} ${getComputedStyle(el).fontSize}`;
      if (!seen.has(k)) seen.set(k, c);
    });
    document.getElementById('cells').textContent = [...seen].map(([k, c]) =>
      `${k.padEnd(28)} cell ${c.w.toFixed(3)} × ${c.h.toFixed(2)} px   box glyphs ${c.ok ? 'one cell wide ✓' : 'WIDTH MISMATCH: ' + c.off.join(' ')}`).join('\n');
  };
  requestAnimationFrame(report);
  if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(report));
})();

// yield slider: changes data-value on the bar drawn inside the box
(function () {
  const r = document.getElementById('r-yield');
  if (!r) return;
  r.oninput = () => {
    const bar = document.getElementById('yield');
    if (bar) bar.dataset.value = String(r.value / 100);
  };
})();

// controls: log events, so it is plain that listeners survive redraws
(function () {
  const log = document.getElementById('log');
  if (!log) return;
  const lines = [];
  const say = (msg) => { lines.unshift(msg); log.textContent = lines.slice(0, 6).join('\n'); };
  window.demoSay = say;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tui="button"]');
    if (b) say(`pressed [ ${b.textContent.replace(/^\[ | \]$/g, '')} ]  in "${b.closest('[data-title]')?.dataset.title}"`);
  });
  document.addEventListener('change', (e) => {
    const i = e.target;
    if (i.type === 'checkbox') say(`${i.checked ? 'checked' : 'cleared'}: ${i.closest('label')?.textContent.slice(4)}`);
    if (i.type === 'radio') say(`boot sequence: ${i.value}`);
  });
  const save = document.getElementById('dlg-save');
  document.getElementById('b-redraw').onclick = () => {
    save.dataset.weight = save.dataset.weight === 'double' ? 'light' : 'double';
    say(`redrew Save As (${save.dataset.weight})`);
  };
})();

// windows: log opening and closing too
(function () {
  const log = document.getElementById('log');
  if (!log) return;
  const add = (msg) => window.demoSay && window.demoSay(msg);
  document.addEventListener('cf-open', (e) => add(`opened window "${e.target.dataset.title}"`));
  document.addEventListener('cf-close', (e) => add(`closed window "${e.target.dataset.title}"`));
})();

// theme sheet: each theme plain, as alert and as pop, with the same parts
(function () {
  const sheet = document.getElementById('sheet');
  if (!sheet) return;
  const THEMES = [['press-f1', 'PRESS F1'], ['back-to-1985', 'Back to 1985'], ['burn-in', 'BURN-IN'], ['cold-case', 'COLD CASE']];
  const TONES = [[null, 'base', 'double'], ['alert', 'alert', 'double'], ['pop', 'pop', 'light']];
  let n = 0;
  for (const [id, name] of THEMES) {
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.cfTheme = id;
    row.innerHTML = `<p class="theme-name">data-cf-theme="${id}"  ·  ${name}</p>`;
    for (const [tone, label, weight] of TONES) {
      n += 1;
      const pre = document.createElement('pre');
      pre.className = 'tui';
      pre.dataset.tui = 'box';
      pre.dataset.weight = weight;
      pre.dataset.title = label.toUpperCase();
      pre.dataset.foot = tone ? `data-cf-tone="${tone}"` : 'no tone';
      if (tone) pre.dataset.cfTone = tone;
      pre.innerHTML = [
        `Text with an <span class="cf-a">accent</span> and <span class="cf-h">highlight</span>`,
        `LOAD <span data-tui="bar" data-value="0.6" data-cols="12" data-percent></span>`,
        `<label data-tui="check" data-hotkey="s"><input type="checkbox" name="s${n}" checked> Sound</label>`,
        `::right <button data-tui="button" data-hotkey="o" data-default>OK</button> <button data-tui="button" data-hotkey="c">Cancel</button>`,
      ].join('\n');
      row.appendChild(pre);
    }
    sheet.appendChild(row);
  }
})();
