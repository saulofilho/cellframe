// Docs page: before Cellframe draws (this script runs first), copy the markup
// of every example marked .ex, and show it under the example with a Copy
// button. What you see there is exactly what you would write.
(function () {
  'use strict';
  const BLOCK = '[data-tui="box"], [data-tui="table"], [data-tui="window"]';
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tidy = (s) => s.replace(/\s+$/g, '').replace(/^\n+/, '');

  // ?shot=<section id>: show that one section alone, for the README images
  // (tools/make-images.sh). Windows in it start open.
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot && document.getElementById(shot)) {
    document.documentElement.dataset.shot = shot;
    document.getElementById(shot).classList.add('shot-on');
    for (const w of document.querySelectorAll(`#${shot} [data-tui="window"][hidden]`)) w.hidden = false;
  }

  for (const ex of document.querySelectorAll('.ex')) {
    // the top-level blocks of the example, or (for inline parts) the element itself
    const blocks = [...ex.querySelectorAll(BLOCK)].filter((b) => !b.parentElement.closest(BLOCK));
    const parts = blocks.length ? blocks.map((b) => b.outerHTML) : [ex.innerHTML.trim()];
    let code = tidy(parts.join('\n\n'));
    // windows need their desk (a positioned container with the theme): show it
    if (ex.classList.contains('cf-desk')) {
      code = `<div class="cf-desk" data-cf-theme="${ex.dataset.cfTheme}" style="height: 20lh">\n${code}\n</div>`;
    }

    const d = document.createElement('details');
    d.className = 'code';
    const sum = document.createElement('summary');
    sum.textContent = blocks.length > 1 ? `Markup (${blocks.length} blocks)` : 'Markup';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy';
    copy.textContent = 'Copy';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code); copy.textContent = 'Copied'; }
      catch (_) { copy.textContent = 'Select and copy'; }
      setTimeout(() => { copy.textContent = 'Copy'; }, 1600);
    });
    const pre = document.createElement('pre');
    pre.innerHTML = '<code>' + esc(code) + '</code>';
    d.append(sum, copy, pre);
    ex.after(d);
  }
})();
