// Crew engine: five named agents build the page from a blank white screen.
// Plain DOM, one rAF loop. Reads happen before writes in each frame.
// Page coordinates (y includes scroll) keep agents attached to what they work on while you scroll.

export const AGENTS = [
  { id: 'personal', name: 'Vignesh Personal Agent', short: 'Personal Agent', color: '#f2907f',
    job: 'Uploads the photos and video', tool: 'Ask me about Vignesh' },
  { id: 'frontend', name: 'Vignesh Frontend Dev', short: 'Frontend Dev', color: '#6cb8ff',
    job: 'Types the headings, links and buttons', tool: 'Rebuild a section, read live stats' },
  { id: 'designer', name: 'Vignesh UI Designer', short: 'UI Designer', color: '#b99cf5',
    job: 'Paints each section and draws the cards', tool: 'Blueprint view, repaint a section' },
  { id: 'scout', name: 'Vignesh Info Scout', short: 'Info Scout', color: '#5fcf86',
    job: 'Writes the information, splits up when there is a lot', tool: 'Find anything on the page' },
  { id: 'judge', name: 'Vignesh Judge', short: 'Judge', color: '#e9b46c',
    job: 'Reviews every finished section', tool: 'Review the section in view' },
];

// Hand-drawn glyphs, one stroke family (24 grid, 1.7 stroke).
export const GLYPHS = {
  personal: 'M12 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2ZM5.4 19.4c.9-3.3 3.4-5 6.6-5s5.7 1.7 6.6 5',
  frontend: 'M8.6 7.4 4 12l4.6 4.6M15.4 7.4 20 12l-4.6 4.6M13.4 5.6l-2.8 12.8',
  designer: 'M4.6 19.4l3.9-1 9.6-9.6a2 2 0 0 0-2.9-2.9L5.6 15.5l-1 3.9ZM13.6 7.5l2.9 2.9',
  scout: 'M10.6 16.2a5.6 5.6 0 1 0 0-11.2 5.6 5.6 0 0 0 0 11.2ZM14.7 14.7 19.4 19.4',
  judge: 'M12 3.8 18.6 6.4v5.1c0 4-2.8 6.8-6.6 8.3-3.8-1.5-6.6-4.3-6.6-8.3V6.4L12 3.8ZM9 11.8l2.1 2.1 4-4.2',
};
export const glyphSvg = (id, size = 14) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GLYPHS[id]}"/></svg>`;

const TEXT_SEL = 'h1,h2,h3,h4,h5,h6,p,li,a,button,label,figcaption,blockquote,dt,dd,td,th';
const EXCLUDE = '.crew-layer,.crew-ui,.site-menu-overlay,.dialog-overlay,.skip,script,style,noscript,svg,.hl,template';
// Parts of the page that run their own entrance; the crew leaves them alone.
const HANDS_OFF = '.achievement-collage,.work-line';
const AGENT_BY_ID = Object.fromEntries(AGENTS.map(a => [a.id, a]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const rand = (a, b) => a + Math.random() * (b - a);
const quote = s => { s = s.replace(/\s+/g, ' ').trim(); return '“' + (s.length > 26 ? s.slice(0, 25) + '…' : s) + '”'; };
const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
const bytes = n => (!n ? '' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const div = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; };

function fileOf(el) {
  if (el.tagName === 'CANVAS') return { name: '3D room · WebGL scene', size: '' };
  const src = el.currentSrc || el.src || el.querySelector?.('source')?.src || '';
  let name = 'image', size = 0;
  try {
    const u = new URL(src, location.href);
    name = decodeURIComponent(u.pathname.split('/').pop()) || name;
    const e = performance.getEntriesByName(u.href)[0];
    size = e ? e.encodedBodySize || e.transferSize || e.decodedBodySize : 0;
  } catch {}
  return { name: name.length > 26 ? name.slice(0, 12) + '…' + name.slice(-11) : name, size: bytes(size) };
}

// Contrast helpers for the Judge.
const rgb = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); return m ? m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number) : null; };
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
function bgOf(el) {
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null;
    if (alpha(cs.backgroundColor) > 0.9) return rgb(cs.backgroundColor);
  }
  return [255, 255, 255];
}
function contrast(el) {
  const fg = rgb(getComputedStyle(el).color), bg = bgOf(el);
  if (!fg || !bg) return null;
  const a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function createCrew({ root, layer, small, reduced, build, onProgress, onLog, onComplete, onBuilt }) {
  const S = { units: [], sections: [], agents: [], speed: 1, paused: false, complete: !build, started: false, dead: false, fps: 60, done: {} };
  AGENTS.forEach(a => (S.done[a.id] = 0));
  const covers = div('crew-covers'), fx = div('crew-fx'), crew = div('crew-agents');
  layer.append(covers, fx, crew);
  const sy = () => scrollY;

  /* ---------- scanning the page into sections and units ---------- */
  function scanSections() {
    return [...root.children].filter(el => {
      if (el.matches(EXCLUDE) || el.closest(EXCLUDE)) return false;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') return false;
      const r = el.getBoundingClientRect();
      return r.height > 40 && r.width > 100;
    }).map((el, i) => ({ el, i, state: build ? 'blank' : 'painted', judged: !build, units: [], cover: null, paint: null }));
  }
  S.sections = scanSections();

  function sectionFor(el) {
    const own = S.sections.find(s => s.el.contains(el));
    if (own) return own;
    const y = el.getBoundingClientRect().top + sy();
    let best = S.sections[0];
    for (const s of S.sections) { const t = s.el.getBoundingClientRect().top + sy(); if (t <= y + 1) best = s; }
    return best;
  }

  function scanUnits() {
    const all = [...root.querySelectorAll('*')].filter(el => !el.closest(EXCLUDE) || el.tagName === 'svg' && !el.parentElement.closest(EXCLUDE));
    const styles = new Map();
    const fixed = [];
    for (const el of all) { const cs = getComputedStyle(el); styles.set(el, cs); if (cs.position === 'fixed') fixed.push(el); }
    const inFixed = el => fixed.some(f => f.contains(el));
    const shown = el => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect(); const cs = styles.get(el) || getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.display !== 'none'; };

    // text units: outermost text-bearing block for every visible text node
    const set = new Set();
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeValue.trim() && n.parentElement && !n.parentElement.closest(EXCLUDE) ? 1 : 2) });
    for (let n; (n = tw.nextNode());) { const p = n.parentElement; const u = p.closest(TEXT_SEL); set.add(u && root.contains(u) ? u : p); }
    for (const el of set) el.dataset.crewT = '1';
    const texts = [...set].filter(el => !el.parentElement.closest('[data-crew-t]') && shown(el) && !inFixed(el));
    const units = texts.map(el => {
      const chars = el.textContent.replace(/\s+/g, ' ').trim().length;
      const heading = /^(H[1-6]|A|BUTTON|LABEL)$/.test(el.tagName) || chars <= 48;
      return { el, kind: 'text', role: heading ? 'frontend' : 'scout', chars };
    });
    // media
    root.querySelectorAll('img,video,canvas,iframe').forEach(el => {
      if (el.closest(EXCLUDE) || inFixed(el) || !shown(el)) return;
      const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 24) return;
      units.push({ el, kind: 'media', role: 'personal' });
    });
    // drawings
    root.querySelectorAll('svg').forEach(el => {
      if (el.parentElement.closest(EXCLUDE) || el.closest('[data-crew-t]') || inFixed(el) || !shown(el)) return;
      const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
      units.push({ el, kind: 'svg', role: 'designer' });
    });
    // blocks: cards, panels, frames - anything with a visible surface
    const secEls = new Set(S.sections.map(s => s.el));
    for (const el of all) {
      if (secEls.has(el) || el.dataset.crewT || el.closest('[data-crew-t]') || /^(IMG|VIDEO|CANVAS|IFRAME|svg|SOURCE|PATH|BR)$/i.test(el.tagName) || el.closest('svg')) continue;
      const cs = styles.get(el); if (!cs || cs.position === 'fixed' || inFixed(el)) continue;
      const surface = alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && alpha(cs.borderTopColor) > 0.08) || (parseFloat(cs.borderLeftWidth) > 0 && alpha(cs.borderLeftColor) > 0.08);
      if (!surface || !shown(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 24) continue;
      const sec = sectionFor(el); const sr = sec?.el.getBoundingClientRect();
      if (sr && r.width * r.height > sr.width * Math.min(sr.height, innerHeight) * 0.8) continue;
      units.push({ el, kind: 'block', role: 'designer' });
    }
    for (const el of set) delete el.dataset.crewT;

    const offs = [...root.querySelectorAll(HANDS_OFF)];
    for (let i = units.length - 1; i >= 0; i--) { const el = units[i].el; if (el.closest(HANDS_OFF) || offs.some(o => el.contains(o))) units.splice(i, 1); }
    units.sort((a, b) => (a.el === b.el ? 0 : a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
    const byEl = new Map(units.map(u => [u.el, u]));
    units.forEach((u, i) => {
      u.i = i; u.state = 'todo'; u.parents = [];
      for (let e = u.el.parentElement; e && e !== root; e = e.parentElement) if (byEl.has(e)) u.parents.push(byEl.get(e));
      u.sec = sectionFor(u.el); u.sec?.units.push(u);
      u.el.setAttribute('data-crew', 'todo');
    });
    return units;
  }

  if (build) {
    S.units = scanUnits();
    S.sections.forEach(s => { s.cover = div('crew-cover'); covers.appendChild(s.cover); });
    root.classList.add('crew-building');
  }
  document.documentElement.classList.remove('crew-boot');

  /* ---------- agents ---------- */
  const CURSOR = '<svg class="crew-arrow" viewBox="0 0 20 22" width="19" height="21" aria-hidden="true"><path d="M2.2 1.6 17.4 10.9c.7.4.5 1.4-.3 1.5l-6.1.9-3.3 5.9c-.4.7-1.4.6-1.6-.2L2.2 1.6Z"/></svg>';
  function makeAgent(def, parent) {
    const n = parent ? parent.clones.length + 2 : 0;
    const el = div('crew-agent' + (parent ? ' is-clone' : ''));
    el.style.setProperty('--c', def.color);
    el.innerHTML = CURSOR + `<div class="crew-tag"><span class="crew-ico">${glyphSvg(def.id, 12)}</span><b>${small ? def.short : def.name}${parent ? ' <em>' + n + '</em>' : ''}</b>${parent ? '' : '<em class="crew-many" hidden></em>'}</div><div class="crew-status"></div>`;
    crew.appendChild(el);
    const box = div('crew-box', '<i></i><i></i><i></i><i></i><small></small>');
    box.style.setProperty('--c', def.color); fx.appendChild(box);
    const a = { def, parent, clones: [], el, box, status: el.querySelector('.crew-status'), x: 0, y: 0, mode: 'idle', task: null, queue: [], move: null, clickT: 0, idleSince: performance.now(), slot: AGENTS.indexOf(def), n };
    return a;
  }
  /* ---------- splitting and merging ---------- */
  const easeBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function setBadge(a) {
    const em = a.el.querySelector('.crew-many'); if (!em) return;
    const n = a.clones.length; em.hidden = !n;
    if (n) { em.textContent = '\u00d7' + (n + 1); em.classList.remove('bump'); void em.offsetWidth; em.classList.add('bump'); }
  }
  function thread(color) { const t = div('crew-thread'); t.style.setProperty('--c', color); fx.appendChild(t); return t; }
  function drawThread(t, x1, y1, x2, y2, o) {
    const Y = sy(), dx = x2 - x1, dy = y2 - y1;
    t.style.width = Math.hypot(dx, dy) + 'px'; t.style.opacity = o;
    t.style.transform = `translate3d(${x1}px,${y1 - Y}px,0) rotate(${Math.atan2(dy, dx)}rad)`;
  }
  // The parent pulses, then clones burst out in a fan with a springy overshoot, tied to it by threads.
  function spawnClones(a, n) {
    const out = [];
    const base = a.x > innerWidth * 0.6 ? Math.PI * 0.62 : Math.PI * 0.12; // fan away from the screen edge
    const spread = Math.PI * 0.72, R = small ? 54 : 78;
    for (let i = 0; i < n; i++) {
      const c = makeAgent(a.def, a); c.x = a.x; c.y = a.y;
      const ang = base + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
      c.mode = 'spawn'; c.spawn = { t: 0, delay: 40 + i * 75, dx: Math.cos(ang) * R, dy: Math.sin(ang) * R };
      c.thread = thread(a.def.color); c.el.style.setProperty('--s', 0);
      a.clones.push(c); S.agents.push(c); out.push(c);
    }
    a.el.classList.remove('splitting'); void a.el.offsetWidth; a.el.classList.add('splitting');
    setTimeout(() => a.el.classList.remove('splitting'), 650);
    ripple(a.x, a.y, a.def.color, true); a.el.classList.add('is-split'); setBadge(a);
    log(a.def.short + ' split into ' + (a.clones.length + 1));
    return out;
  }
  function startMerge(a) {
    const side = Math.random() < 0.5 ? -1 : 1;
    a.merging = true; a.mode = 'merge'; a.move = { sx: a.x, sy: a.y, t: 0, dur: 620, bend: side * (small ? 26 : 44) };
    a.thread = a.thread || thread(a.def.color); setStatus(a, ''); a.box.classList.remove('on');
  }
  const dockPoint = () => ({ x: innerWidth / 2, y: sy() + innerHeight - 40 });
  AGENTS.forEach((def, i) => { const a = makeAgent(def); const p = dockPoint(); a.x = p.x + (i - 2) * 22; a.y = p.y; S.agents.push(a); });
  const agent = id => S.agents.find(a => a.def.id === id && !a.parent);

  function setStatus(a, text) { if (a._st !== text) { a._st = text; a.status.textContent = text || ''; a.el.classList.toggle('has-status', !!text); } }
  function ripple(x, y, color, big) {
    const r = div('crew-ripple' + (big ? ' big' : ''));
    r.style.setProperty('--c', color); r.style.transform = `translate3d(${x}px,${y - sy()}px,0)`;
    fx.appendChild(r); setTimeout(() => r.remove(), 700);
  }
  function stamp(x, y, color, html, ms = 1900) {
    const s = div('crew-stamp', html); s.style.setProperty('--c', color);
    s.style.transform = `translate3d(${clamp(x, 12, innerWidth - 300)}px,${y - sy()}px,0)`;
    fx.appendChild(s); const y0 = y;
    const st = { el: s, y: y0, x: clamp(x, 12, innerWidth - 300) }; S.stamps = (S.stamps || []).concat(st);
    setTimeout(() => { s.classList.add('out'); setTimeout(() => { s.remove(); S.stamps = S.stamps.filter(t => t !== st); }, 400); }, ms);
  }
  let logT = 0; const log = t => { const n = performance.now(); if (n - logT > 380) { logT = n; onLog?.(t); } };

  /* ---------- tasks ---------- */
  const page = r => ({ x: r.left, y: r.top + sy() });
  const anchorIn = (el, fx_ = 0.08, fy_ = 0.5) => () => { const r = el.getBoundingClientRect(); const p = page(r); return { x: p.x + Math.min(r.width * fx_, 26), y: p.y + clamp(r.height * fy_, 6, 44) }; };

  function typeTask(u) {
    let parts = [], caret, typed = 0, k = -1;
    const cps = (u.role === 'scout' ? Math.max(120, u.chars / 1.7) : Math.max(38, u.chars / 1.25)) * (small ? 1.5 : 1);
    return {
      unit: u, el: u.el, anchor: () => { const r = u.el.getBoundingClientRect(); return { x: r.left + Math.min(14, r.width * 0.1), y: r.bottom + sy() - Math.min(8, r.height * 0.25) }; }, status: () => 'typing ' + quote(u.el.textContent),
      label: u.el.tagName.toLowerCase(),
      start() {
        const tw = document.createTreeWalker(u.el, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeValue.trim() && !n.parentElement.closest('svg,style,script') ? 1 : 2) });
        const nodes = []; for (let n; (n = tw.nextNode());) nodes.push(n);
        parts = nodes.map(n => { const w = document.createElement('span'); w.className = 'crew-tw'; const a = document.createElement('span'); const b = document.createElement('span'); b.className = 'crew-rest'; b.textContent = n.nodeValue; w.append(a, b); n.replaceWith(w); return { n, w, a, b, text: n.nodeValue, start: 0 }; });
        let acc = 0; parts.forEach(p => { p.start = acc; acc += p.text.length; }); this.total = acc;
        caret = document.createElement('span'); caret.className = 'crew-caret'; caret.style.setProperty('--c', u.def?.color || AGENT_BY_ID[u.role].color);
        u.el.setAttribute('data-crew', 'typing');
      },
      step(dt) {
        if (!u.el.isConnected) return true;
        typed = Math.min(this.total, typed + cps * dt / 1000);
        const c = Math.floor(typed);
        let idx = parts.findIndex(p => c < p.start + p.text.length); if (idx < 0) idx = parts.length - 1;
        if (idx !== k) { for (let j = 0; j < idx; j++) { parts[j].a.textContent = parts[j].text; parts[j].b.textContent = ''; } k = idx; parts[idx]?.w.insertBefore(caret, parts[idx].b); }
        const p = parts[idx]; if (p) { const n = clamp(c - p.start, 0, p.text.length); p.a.textContent = p.text.slice(0, n); p.b.textContent = p.text.slice(n); }
        return typed >= this.total;
      },
      end() { caret?.remove(); parts.forEach(p => { if (p.w.isConnected) p.w.replaceWith(p.n); }); u.el.removeAttribute('data-crew'); },
      log: a => a.def.short + ' typed ' + quote(u.el.textContent),
    };
  }
  function uploadTask(u) {
    const f = fileOf(u.el); let t = 0, card, bar, pct; const dur = (u.el.tagName === 'VIDEO' || u.el.tagName === 'CANVAS' ? 1600 : rand(850, 1300)) * (small ? 0.7 : 1);
    return {
      unit: u, el: u.el, anchor: anchorIn(u.el, 0.5, 0.5), label: u.el.tagName.toLowerCase(),
      status: () => (u.el.tagName === 'CANVAS' ? 'rendering ' : 'uploading ') + f.name + ' · ' + Math.round(easeOut(t) * 100) + '%',
      start() {
        card = div('crew-upload', `<span class="crew-upload-ico">${glyphSvg('personal', 16).replace(GLYPHS.personal, u.el.tagName === 'VIDEO' ? 'M4.5 6.5h10.5v11H4.5zM15 10.4l4.5-2.6v8.4L15 13.6' : 'M4.5 5.5h15v13h-15zM4.5 15.5l4.2-4.2 3.3 3.3 2.4-2.4 5.1 5.1M15.6 9.2h.01')}</span><span class="crew-upload-meta"><b>${f.name}</b><small>${f.size || (u.el.tagName === 'CANVAS' ? 'WebGL' : 'local file')}</small></span><span class="crew-upload-bar"><i></i></span><em>0%</em>`);
        card.style.setProperty('--c', AGENT_BY_ID.personal.color); fx.appendChild(card);
        bar = card.querySelector('.crew-upload-bar i'); pct = card.querySelector('em'); this.card = card;
      },
      step(dt) { t = Math.min(1, t + dt / dur); const p = easeOut(t); bar.style.transform = `scaleX(${p})`; pct.textContent = Math.round(p * 100) + '%'; return t >= 1; },
      place(r) { if (!card) return; const w = Math.min(260, Math.max(170, r.width - 24)); card.style.width = w + 'px'; card.style.transform = `translate3d(${r.left + (r.width - w) / 2}px,${r.top + clamp(r.height / 2 - 30, 4, 9999)}px,0)`; },
      end() { card?.remove(); u.el.removeAttribute('data-crew'); u.el.animate?.([{ filter: 'blur(14px) saturate(.4)', opacity: 0.2 }, { filter: 'blur(0) saturate(1)', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' }); },
      log: () => 'Personal Agent uploaded ' + f.name,
    };
  }
  function drawTask(u) {
    let t = 0, outline; const dur = u.kind === 'svg' ? 700 : 520;
    return {
      unit: u, el: u.el, anchor: anchorIn(u.el, 0.02, 0.06), label: u.kind === 'svg' ? 'svg' : (u.el.className && typeof u.el.className === 'string' ? '.' + u.el.className.split(' ')[0] : u.el.tagName.toLowerCase()),
      status: () => (u.kind === 'svg' ? 'drawing an illustration' : 'drawing a card'),
      start() {
        if (u.kind === 'svg') {
          u.el.removeAttribute('data-crew');
          u.el.querySelectorAll('path,line,polyline,polygon,circle,rect,ellipse').forEach(p => {
            const st = getComputedStyle(p).stroke; let len = 0; try { len = p.getTotalLength(); } catch {}
            if (st && st !== 'none' && len) p.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: dur / S.speed, easing: 'cubic-bezier(.6,.1,.2,1)' });
            else p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur / S.speed });
          });
        } else { outline = div('crew-outline'); outline.style.setProperty('--c', AGENT_BY_ID.designer.color); fx.appendChild(outline); this.outline = outline; }
      },
      step(dt) { t = Math.min(1, t + dt / dur); if (outline) outline.style.setProperty('--p', easeIO(t)); return t >= 1; },
      place(r) { if (outline) { outline.style.transform = `translate3d(${r.left}px,${r.top}px,0)`; outline.style.width = r.width + 'px'; outline.style.height = r.height + 'px'; } },
      end() { if (outline) { outline.classList.add('out'); setTimeout(() => outline.remove(), 380); } if (u.el.getAttribute('data-crew')) { u.el.removeAttribute('data-crew'); u.el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }); } },
      log: () => 'UI Designer drew ' + (u.kind === 'svg' ? 'an illustration' : 'a card'),
    };
  }
  // One click paints every blank section on screen at once (the first screen is usually header + hero).
  function paintTask(s, group = [s]) {
    let t = 0; const dur = 720; let centers = [];
    const anchor = () => { const r = s.el.getBoundingClientRect(); const vy = clamp(r.top + 120, 110, innerHeight * 0.42); return { x: r.left + Math.min(r.width * 0.18, 180), y: vy + sy() }; };
    return {
      sec: s, anchor, label: 'section', status: () => 'painting ' + (group.length > 1 ? group.length + ' sections' : 'the section'),
      start(a) { centers = group.map(g => { const r = g.el.getBoundingClientRect(); g.state = 'painting'; return { g, cx: a.x - r.left, cy: a.y - sy() - r.top }; }); },
      step(dt) { t = Math.min(1, t + dt / dur); const rad = easeIO(t) * Math.hypot(innerWidth, innerHeight) * 1.15; centers.forEach(c => (c.g.paint = { cx: c.cx, cy: c.cy, r: rad })); return t >= 1; },
      end() { group.forEach(g => { g.state = 'painted'; g.paint = null; if (g.cover) g.cover.style.display = 'none'; }); },
      log: () => 'UI Designer painted ' + (group.length > 1 ? group.length + ' sections' : s.el.id ? '#' + s.el.id : 'a section'),
    };
  }
  function judgeTask(s) {
    const head = s.units.find(u => u.kind === 'text' && u.role === 'frontend' && u.el.isConnected) || null;
    let t = 0;
    return {
      sec: s, el: head?.el, anchor: head ? anchorIn(head.el, 0.5, 0.3) : () => { const r = s.el.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: clamp(r.top + 100, 90, innerHeight * 0.4) + sy() }; },
      label: 'review', status: () => 'reviewing the section',
      start(a) {
        const links = s.el.querySelectorAll('a[href]').length, imgs = [...s.el.querySelectorAll('img')], noAlt = imgs.filter(i => !i.hasAttribute('alt')).length;
        const facts = [links && links + (links === 1 ? ' link' : ' links'), imgs.length && imgs.length + (imgs.length === 1 ? ' image' : ' images'), s.units.length + ' layers'].filter(Boolean).join(' · ');
        stamp(a.x - 8, a.y + 20, AGENT_BY_ID.judge.color, `<span class="crew-ico">${glyphSvg('judge', 13)}</span><b>${noAlt ? 'Flagged' : 'Approved'}</b><span>${noAlt ? noAlt + ' image without alt text' : facts}</span>`);
      },
      step(dt) { t += dt; return t > 650; },
      end() { s.judged = true; },
      log: () => 'Judge approved ' + (s.el.id ? '#' + s.el.id : 'a section'),
    };
  }
  function pointTask(el, status, hold = 1800, onStart) {
    let t = 0;
    return { el, anchor: anchorIn(el, 0.06, 0.4), label: el.tagName.toLowerCase(), status: () => status, start: a => onStart?.(a), step(dt) { t += dt; return t > hold; }, end() {}, point: true };
  }

  /* ---------- scheduling ---------- */
  const inRange = r => r.bottom > -40 && r.top < innerHeight + 60 && r.width > 0;
  const ready = u => u.state === 'todo' && u.sec?.state === 'painted' && u.parents.every(p => p.state === 'done');
  function available(role, cache) {
    const list = [];
    for (const u of S.units) {
      if (u.role !== role || !ready(u)) continue;
      if (!u.el.isConnected) { u.state = 'done'; continue; }
      let r = cache.get(u.el); if (!r) { r = u.el.getBoundingClientRect(); cache.set(u.el, r); }
      if (inRange(r)) list.push(u);
    }
    return list;
  }
  const taskFor = u => (u.kind === 'text' ? typeTask(u) : u.kind === 'media' ? uploadTask(u) : drawTask(u));
  function assign(a, task) { if (a.mode === 'spawn') { a.pending = task; return; } a.task = task; a.mode = 'move'; const p = task.anchor(); a.move = { sx: a.x, sy: a.y, t: 0, dur: clamp(260 + Math.hypot(p.x - a.x, p.y - a.y) * 0.32, 280, 820) / Math.sqrt(S.boost || 1) }; a.el.classList.remove('away'); }
  function claim(a, u) { u.state = 'claimed'; u.def = a.def; assign(a, taskFor(u)); }
  const maxAgents = small ? 9 : 14;

  function schedule() {
    if (!build || !S.started) return;
    const cache = new Map();
    for (const a of S.agents) {
      if (a.mode !== 'idle' || a.queue.length || a.merging) continue;
      const role = a.def.id;
      if (role === 'designer' && !a.parent) {
        const group = S.sections.filter(s => s.state === 'blank' && inRange(s.el.getBoundingClientRect()));
        if (group.length) {
          // anchor on the biggest visible section so the click lands in the middle of what you see
          const vis = g => { const r = g.el.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); };
          const lead = group.slice().sort((x, y) => vis(y) - vis(x))[0];
          group.forEach(g => (g.state = 'claimed')); assign(a, paintTask(lead, group)); continue;
        }
      }
      if (role === 'judge') {
        const s = S.sections.find(s => !s.judged && s.state === 'painted' && s.units.every(u => u.state === 'done') && inRange(s.el.getBoundingClientRect()));
        if (s) { s.judged = 'claimed'; assign(a, judgeTask(s)); continue; }
        continue;
      }
      const list = available(role, cache);
      if (list.length) {
        // a busy agent splits into clones that work in parallel
        const live = S.agents.length;
        if (!a.parent && a.clones.length === 0 && list.length >= (S.boost > 1.6 ? 2 : 4) && live < maxAgents + (S.boost > 1.6 ? 4 : 0) && role !== 'designer') {
          const n = Math.min((small ? 2 : 4) + (S.boost > 1.6 ? 2 : 0), list.length - 1, maxAgents + (S.boost > 1.6 ? 4 : 0) - live);
          spawnClones(a, n);
        }
        claim(a, list[0]);
      } else if (a.parent && performance.now() - a.idleSince > 350) {
        startMerge(a);
      }
    }
  }

  function finishUnit(a, task) {
    const u = task.unit; if (u) { u.state = 'done'; S.done[a.def.id]++; onBuilt?.(a.def.id, S.done[a.def.id]); }
    if (task.log) log(task.log(a));
  }

  /* ---------- the loop ---------- */
  let raf = 0, last = performance.now(), schedT = 0, progT = 0, fpsN = 0, fpsT = performance.now();
  // Fast scrolling makes the crew work faster: boost follows scroll speed, plus a catch-up push
  // while a blank section is on screen. Rises quickly, eases back down when scrolling stops.
  let lastY = scrollY, vel = 0; S.boost = 1;
  function tick(now) {
    if (S.dead) return;
    raf = requestAnimationFrame(tick);
    const rawDt = Math.min(250, now - last); last = now;
    fpsN++; if (now - fpsT > 1000) { S.fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; }
    const yNow = scrollY; const inst = Math.abs(yNow - lastY) / Math.max(1, rawDt); lastY = yNow;
    vel = inst > vel ? vel + (inst - vel) * 0.5 : vel + (inst - vel) * (1 - Math.exp(-rawDt / 450));
    const behind = build && !S.complete && S.sections.some(s => s.state !== 'painted' && s.cover && s.cover.style.display !== 'none');
    // Opening push: the first seconds run about 2.4x and ease to normal, so the page never looks stuck.
    const since = S.startedAt ? now - S.startedAt : 0;
    const opening = S.startedAt ? 1 + 0.2 * Math.max(0, 1 - since / 5000) : 1;
    const target = Math.max(opening, clamp(1 + vel * 0.7, 1, 1.88) * (behind && vel > 0.4 ? 1.1 : 1));
    S.boost += (clamp(target, 1, 1.88) - S.boost) * (target > S.boost ? 1 - Math.exp(-rawDt / 260) : 1 - Math.exp(-rawDt / 800));
    const rush = vel > 0.6 || (S._fast && vel > 0.25); if (rush !== !!S._fast) { S._fast = rush; layer.classList.toggle('crew-rush', S._fast); if (S._fast) log('Scrolling fast: the crew speeds up'); }
    const dt = S.paused || !S.started ? 0 : rawDt * S.speed * S.boost;
    const Y = sy(), W = innerWidth, H = innerHeight;

    if (now - schedT > (S.boost > 1.5 ? 60 : 110)) { schedT = now; schedule(); }

    // read phase
    const secRects = S.sections.map(s => (s.state !== 'painted' && s.cover ? s.el.getBoundingClientRect() : null));
    const reads = S.agents.map(a => { const el = a.task?.el || a.task?.sec?.el; return el && el.isConnected ? el.getBoundingClientRect() : null; });

    // write phase: covers
    S.sections.forEach((s, i) => {
      const r = secRects[i]; if (!r || !s.cover) return;
      const vis = r.bottom > -50 && r.top < H + 50;
      s.cover.style.display = vis ? '' : 'none'; if (!vis) return;
      const top = Math.max(r.top, -10), bottom = Math.min(r.bottom, H + 10);
      s.cover.style.transform = `translate3d(${r.left}px,${top}px,0)`; s.cover.style.width = r.width + 'px'; s.cover.style.height = Math.max(0, bottom - top) + 'px';
      if (s.paint) { s.cover.style.setProperty('--mx', s.paint.cx + 'px'); s.cover.style.setProperty('--my', s.paint.cy - (top - r.top) + 'px'); s.cover.style.setProperty('--r', s.paint.r + 'px'); s.cover.classList.add('painting'); }
    });

    // agents
    const idleSpots = S.agents.filter(a => a.mode === 'idle');
    S.agents.forEach((a, i) => {
      const r = reads[i];
      if (a.mode === 'move' && a.task) {
        const p = a.task.anchor(); a.move.t = Math.min(1, a.move.t + dt / a.move.dur); const e = easeIO(a.move.t);
        a.x = a.move.sx + (p.x - a.move.sx) * e; a.y = a.move.sy + (p.y - a.move.sy) * e;
        setStatus(a, a.task.point ? a.task.status() : '');
        if (a.move.t >= 1) { a.mode = 'click'; a.clickT = 0; a.el.classList.add('clicking'); ripple(a.x, a.y, a.def.color); }
      } else if (a.mode === 'click') {
        a.clickT += dt; const p = a.task.anchor(); a.x = p.x; a.y = p.y;
        if (a.clickT > 150 || S.paused) { a.el.classList.remove('clicking'); if (a.clickT > 150) { a.mode = 'work'; a.task.start?.({ x: a.x, y: a.y }); a.box.classList.toggle('on', !!a.task.el); if (a.task.el && r) a.box.querySelector('small').textContent = (small ? a.def.short : a.def.name) + ' · ' + (a.task.label || '') + ' ' + Math.round(r.width) + '×' + Math.round(r.height); } }
      } else if (a.mode === 'work') {
        const p = a.task.anchor(); a.x = p.x; a.y = p.y; // parked: the cursor stays put while it works
        const doneNow = a.task.step(dt);
        setStatus(a, a.task.status());
        if (doneNow) {
          a.task.end?.(); finishUnit(a, a.task); a.box.classList.remove('on');
          const cb = a.task.then; a.task = null; setStatus(a, '');
          if (a.queue.length) assign(a, a.queue.shift()); else { a.mode = 'idle'; a.idleSince = now; }
          cb?.();
        }
      } else if (a.mode === 'spawn') {
        const p = a.parent, sp = a.spawn; sp.t += rawDt;
        const k = clamp((sp.t - sp.delay) / 560, 0, 1), e = easeBack(k);
        a.x = p.x + sp.dx * e; a.y = p.y + sp.dy * e;
        a.el.style.setProperty('--s', Math.min(1, k * 1.4));
        if (a.thread) drawThread(a.thread, p.x + 4, p.y + 4, a.x + 4, a.y + 4, k < 1 ? 0.9 : 0);
        if (k >= 1) {
          a.thread?.remove(); a.thread = null; a.el.style.removeProperty('--s'); a.mode = 'idle'; a.idleSince = now;
          if (a.pending) { const t = a.pending; a.pending = null; assign(a, t); }
        }
      } else if (a.mode === 'merge') {
        // fly home along a curve, shrinking into the parent, with the thread reeling in
        const p = a.parent, m = a.move; m.t = Math.min(1, m.t + rawDt / m.dur); const e = easeIO(m.t);
        const mx = (m.sx + p.x) / 2, my = (m.sy + p.y) / 2, dx = p.x - m.sx, dy = p.y - m.sy, len = Math.hypot(dx, dy) || 1;
        const cx = mx - dy / len * m.bend, cy = my + dx / len * m.bend, u = 1 - e;
        a.x = u * u * m.sx + 2 * u * e * cx + e * e * p.x; a.y = u * u * m.sy + 2 * u * e * cy + e * e * p.y;
        a.el.style.setProperty('--s', 1 - Math.max(0, (e - 0.55) / 0.45) * 0.85);
        if (a.thread) drawThread(a.thread, p.x + 4, p.y + 4, a.x + 4, a.y + 4, 0.75 * (1 - e * 0.6));
        if (m.t >= 1) {
          a.thread?.remove(); a.el.remove(); a.box.remove(); S.agents.splice(S.agents.indexOf(a), 1);
          p.clones.splice(p.clones.indexOf(a), 1); setBadge(p);
          p.el.classList.remove('absorb'); void p.el.offsetWidth; p.el.classList.add('absorb'); setTimeout(() => p.el.classList.remove('absorb'), 420);
          if (!p.clones.length) { p.el.classList.remove('is-split'); ripple(p.x, p.y, p.def.color); log(p.def.short + ' merged back'); }
        }
      } else {
        // idle: wait at the right edge of the screen and come along with the scroll
        const k = idleSpots.indexOf(a);
        const tx = (a.parent ? a.parent.x + 18 * (a.n - 1) : W - (small ? 70 : 150) - (k % 2) * (small ? 26 : 46));
        const ty = a.parent ? a.parent.y + 14 * (a.n - 1) : Y + H * (0.2 + (a.slot * 0.13)) + Math.sin(now / 1400 + a.slot) * 6;
        const f = 1 - Math.exp(-rawDt * 0.006 * S.boost); a.x += (tx - a.x) * f; a.y += (ty - a.y) * f;
        if (S.complete && !a.parent) a.el.classList.add('away');
      }
      // box follows its element
      if (a.box.classList.contains('on') && r) { a.box.style.transform = `translate3d(${r.left - 4}px,${r.top - 4}px,0)`; a.box.style.width = r.width + 8 + 'px'; a.box.style.height = r.height + 8 + 'px'; }
      if (a.task?.place && r) a.task.place(r);
      const vx = a.x, vy = a.y - Y;
      a.el.style.transform = `translate3d(${vx}px,${vy}px,0)`;
      const flip = vx > W - (small ? 150 : 260); if (flip !== a._flip) { a._flip = flip; a.el.classList.toggle('flip', flip); }
    });
    (S.stamps || []).forEach(s => (s.el.style.transform = `translate3d(${s.x}px,${s.y - Y}px,0)`));

    if (now - progT > 300) {
      progT = now;
      const total = S.units.length + S.sections.length;
      const done = S.units.filter(u => u.state === 'done').length + S.sections.filter(s => s.state === 'painted').length;
      onProgress?.(done, total || 1);
      if (build && !S.complete && done >= total && S.agents.every(a => a.mode === 'idle')) { S.complete = true; root.classList.remove('crew-building'); onComplete?.(); }
    }
  }
  raf = requestAnimationFrame(tick);

  /* ---------- public api ---------- */
  function sectionInView() {
    const mid = innerHeight / 2;
    return S.sections.find(s => { const r = s.el.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; }) || S.sections[0];
  }
  function interrupt(a) {
    // finish whatever the agent was doing, instantly, so nothing is left half-built
    if (a.task) {
      if (a.mode !== 'work') a.task.start?.({ x: a.x, y: a.y });
      let guard = 0; while (!a.task.step(1e6) && guard++ < 50);
      a.task.end?.(); finishUnit(a, a.task); a.box.classList.remove('on');
    }
    a.task = null; a.queue = []; a.mode = 'idle'; a.el.classList.remove('clicking'); setStatus(a, '');
  }
  function run(id, tasks) {
    const a = agent(id); interrupt(a); a.el.classList.remove('away');
    a.queue = tasks.slice(1); assign(a, tasks[0]);
    return a;
  }
  const scrollToEl = el => new Promise(res => {
    const r = el.getBoundingClientRect();
    if (r.top > 90 && r.bottom < innerHeight - 90) return res();
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); setTimeout(res, reduced ? 50 : 650);
  });

  const api = {
    state: S,
    start() {
      if (!S.startedAt) {
        S.startedAt = performance.now(); S.boost = 1.2;
        // launch the agents from near the top of the screen instead of the dock, so work starts at once
        S.agents.forEach((a, i) => { a.x = innerWidth * (0.12 + i * 0.07); a.y = scrollY + innerHeight * 0.22 + i * 10; a.idleSince = 0; });
        schedule();
      }
      S.started = true; layer.classList.add('crew-live');
    },
    setPaused(v) { S.paused = v; },
    setSpeed(v) { S.speed = v; },
    skip() {
      S.agents.filter(a => a.parent).forEach(a => { if (a.mode !== 'spawn' && a.mode !== 'merge') interrupt(a); a.thread?.remove(); a.el.remove(); a.box.remove(); });
      S.agents.forEach(a => setBadge(a));
      S.agents = S.agents.filter(a => !a.parent); S.agents.forEach(a => { interrupt(a); a.clones = []; a.el.classList.remove('is-split'); });
      S.units.forEach(u => { if (u.state !== 'done') { u.state = 'done'; u.el.removeAttribute('data-crew'); } });
      S.sections.forEach(s => { s.state = 'painted'; s.judged = true; if (s.cover) s.cover.style.display = 'none'; });
      if (!S.complete) { S.complete = true; root.classList.remove('crew-building'); S.agents.forEach(a => a.el.classList.add('away')); onComplete?.(); }
    },
    async ask(selector, status) {
      const el = selector && document.querySelector(selector); if (!el) return;
      await scrollToEl(el); run('personal', [pointTask(el.querySelector('h1,h2') || el, status || 'here it is', 2600)]);
    },
    find(q) {
      q = q.trim().toLowerCase(); if (q.length < 2) return [];
      const els = [...root.querySelectorAll(TEXT_SEL)].filter(el => !el.closest(EXCLUDE) && el.getClientRects().length && el.textContent.toLowerCase().includes(q));
      const leaf = els.filter(el => !els.some(o => o !== el && el.contains(o)));
      return leaf.slice(0, 12).map(el => { const t = (el.innerText || el.textContent).replace(/\s+/g, ' ').trim(); const i = Math.max(0, t.toLowerCase().indexOf(q)); return { el, snippet: (i > 30 ? '…' + t.slice(i - 24, i + 60) : t.slice(0, 84)) + (t.length > i + 60 ? '…' : '') }; });
    },
    async show(results) {
      if (!results.length) return;
      await scrollToEl(results[0].el);
      const inView = results.filter(r => { const b = r.el.getBoundingClientRect(); return b.bottom > 60 && b.top < innerHeight - 60; }).slice(0, small ? 3 : 5);
      const lead = agent('scout'); interrupt(lead);
      // split for the extra matches, then merge back when done
      const need = inView.length - 1;
      const fresh = need > lead.clones.length ? spawnClones(lead, need - lead.clones.length) : [];
      lead.el.classList.remove('away');
      inView.forEach((r, i) => {
        const a = i === 0 ? lead : lead.clones[i - 1]; if (!a) return; a.merging = false; if (!fresh.includes(a)) interrupt(a); a.el.classList.remove('away');
        assign(a, pointTask(r.el, 'found it', 2600));
      });
    },
    async review() {
      const s = sectionInView(); const el = s.el;
      const links = [...el.querySelectorAll('a')], imgs = [...el.querySelectorAll('img')], btns = [...el.querySelectorAll('button')];
      const heads = [...el.querySelectorAll('h1,h2,h3')].filter(h => h.getClientRects().length);
      const issues = [];
      const deadLinks = links.filter(a => !a.getAttribute('href') || a.getAttribute('href') === '#');
      const noAlt = imgs.filter(i => !i.hasAttribute('alt'));
      const broken = imgs.filter(i => i.complete && i.naturalWidth === 0);
      const unnamed = btns.filter(b => !(b.getAttribute('aria-label') || b.textContent.trim()));
      const ratios = heads.map(h => ({ h, c: contrast(h) })).filter(x => x.c);
      const low = ratios.filter(x => x.c < 3);
      const minC = ratios.length ? Math.min(...ratios.map(x => x.c)) : null;
      const checks = [
        { ok: !deadLinks.length, text: links.length + ' links have a destination', bad: deadLinks.length + ' link without a destination', els: deadLinks },
        { ok: !noAlt.length, text: imgs.length + ' images have alt text', bad: noAlt.length + ' image without alt text', els: noAlt },
        { ok: !broken.length, text: 'Every image loaded', bad: broken.length + ' image failed to load', els: broken },
        { ok: !unnamed.length, text: btns.length + ' buttons are named', bad: unnamed.length + ' button without a name', els: unnamed },
        { ok: !low.length, text: minC ? 'Heading contrast ' + minC.toFixed(1) + ':1 at its lowest' : 'Heading contrast not measurable here', bad: low.length + ' heading below 3:1 contrast', els: low.map(x => x.h) },
      ];
      checks.forEach(c => c.ok || issues.push(...c.els.slice(0, 2).map(e => ({ el: e, text: c.bad }))));
      await scrollToEl(heads[0] || el);
      const tasks = (issues.length ? issues.slice(0, 3).map(i => pointTask(i.el, 'flag: ' + i.text, 1500)) : heads.slice(0, 2).map(h => pointTask(h, 'looks right', 1100)));
      const passed = checks.filter(c => c.ok).length;
      if (!tasks.length) tasks.push(pointTask(el, 'reviewing', 900));
      const lastT = tasks[tasks.length - 1]; const a0 = lastT.start;
      lastT.start = a => { a0?.(a); stamp(a.x - 8, a.y + 22, AGENT_BY_ID.judge.color, `<span class="crew-ico">${glyphSvg('judge', 13)}</span><b>${passed} / ${checks.length} checks</b><span>${issues.length ? 'see the flags' : 'approved'}</span>`, 2600); };
      run('judge', tasks);
      return { section: el.id ? '#' + el.id : 'this section', checks, passed };
    },
    stats() {
      const nav = performance.getEntriesByType('navigation')[0];
      const res = performance.getEntriesByType('resource');
      const kb = Math.round((res.reduce((n, r) => n + (r.transferSize || 0), 0) + (nav?.transferSize || 0)) / 1024);
      return { elements: document.querySelectorAll('*').length, load: nav ? (nav.loadEventEnd || nav.domContentLoadedEventEnd) / 1000 : null, fps: S.fps, boost: S.boost, kb, layers: S.units.length, sections: S.sections.length };
    },
    rebuild() {
      const s = sectionInView(); if (!s) return;
      S.agents.forEach(a => { if (a.task?.unit?.sec === s || a.task?.sec === s) interrupt(a); });
      if (!s.cover) { s.cover = div('crew-cover'); covers.appendChild(s.cover); }
      if (!s.units.length) { root.classList.add('crew-building'); /* first rebuild without an initial build pass */ }
      s.units.forEach(u => { if (u.el.isConnected) { u.state = 'todo'; u.el.setAttribute('data-crew', 'todo'); } });
      s.state = 'blank'; s.judged = false; s.paint = null; s.cover.classList.remove('painting'); s.cover.style.display = '';
      S.complete = false; api.start(); root.classList.add('crew-building'); log('Frontend Dev cleared ' + (s.el.id ? '#' + s.el.id : 'the section'));
    },
    repaint() {
      const s = sectionInView(); if (!s) return;
      if (!s.cover) { s.cover = div('crew-cover'); covers.appendChild(s.cover); }
      s.paint = null; s.cover.classList.remove('painting'); s.cover.style.display = '';
      s.state = 'claimed'; api.start();
      run('designer', [paintTask(s)]);
    },
    destroy() {
      S.dead = true; cancelAnimationFrame(raf);
      S.agents.forEach(a => interrupt(a));
      S.units.forEach(u => u.el.removeAttribute('data-crew'));
      root.classList.remove('crew-building');
      layer.innerHTML = '';
    },
  };
  if (build) {
    // the hero is the first thing anyone sees: rebuild it fresh after resize or font swap is not needed,
    // but rescan if the page scanned before layout settled (no units at all)
    if (!S.units.length) api.skip();
  }
  return api;
}
