// Kinetic typography: builds the DOM for each title card and returns handles
// (lines / words / chars) for the GSAP master timeline to animate.

function splitChars(text) {
  const frag = document.createDocumentFragment();
  const chars = [];
  const words = [];
  text.split(' ').forEach((word, wi, arr) => {
    const w = document.createElement('span');
    w.className = 'w';
    for (const ch of word) {
      const c = document.createElement('span');
      c.className = ch === '.' ? 'ch dot' : 'ch';
      c.textContent = ch;
      w.appendChild(c);
      chars.push(c);
    }
    frag.appendChild(w);
    words.push(w);
    if (wi < arr.length - 1) frag.appendChild(document.createTextNode(' '));
  });
  return { frag, chars, words };
}

/**
 * card({ id, lines: [{ text, cls }], cls, accent })
 * Returns { el, lines: [{ el, inner, chars, words }], bar }
 */
export function card(layer, { id, lines, cls = '', accent = true }) {
  const el = document.createElement('div');
  el.className = 'card ' + cls;
  el.id = id;
  const out = { el, lines: [], bar: null };
  if (accent) {
    const bar = document.createElement('i');
    bar.className = 'bar';
    el.appendChild(bar);
    out.bar = bar;
  }
  for (const ln of lines) {
    const mask = document.createElement('div');
    mask.className = 'mask ' + (ln.cls || '');
    const inner = document.createElement('div');
    inner.className = 'inner';
    const { frag, chars, words } = splitChars(ln.text);
    inner.appendChild(frag);
    mask.appendChild(inner);
    el.appendChild(mask);
    out.lines.push({ el: mask, inner, chars, words });
  }
  layer.appendChild(el);
  return out;
}

export function crawl(layer, { id, text, cls = '' }) {
  const el = document.createElement('div');
  el.className = 'crawl ' + cls;
  el.id = id;
  el.textContent = text;
  layer.appendChild(el);
  return el;
}
