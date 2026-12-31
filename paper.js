// ============================================================
// THE TIMES — gefaltete Zeitung zum Aufschlagen, Blättern, Anstreichen und Ausschneiden
// ============================================================
import { h, turnLeaf, calm } from './pageturn.js';

export function createPaper({ C, S, save, sound, clip, modal }) {
  const host = modal.querySelector('.np-stage'), nav = modal.querySelector('.np-nav'); let mode = 'text', at = 0, count = 2, busy = false, pw = 0, ph = 0, big = null, live = [];
  S.marks ||= []; S.ticks ||= [];
  const text = i => { const d = document.createElement('div'); d.innerHTML = article(i); return d.textContent; };
  const article = i => { const a = C.paper.articles[i]; return `<h4>${a.h}</h4>${[].concat(a.t).map(p => `<p>${p}</p>`).join('')}`; };

  // ---------- Seiten setzen ----------
  function flow() {
    const f = h('np-flow'); f.lang = 'de';
    C.paper.articles.forEach((_, i) => { const a = h('art' + (S.ticks.includes(i) ? ' tick' : ''), article(i), 'section'); a.dataset.a = i; f.append(a); S.marks.filter(m => m.a === i).forEach(m => paint(a, m)); }); return f;
  }
  function paint(art, m) { // Bereich [s,e) der Textzeichen rot anstreichen
    const w = document.createTreeWalker(art, NodeFilter.SHOW_TEXT), hit = []; let o = 0; while (w.nextNode()) { const n = w.currentNode, a = Math.max(m.s, o), b = Math.min(m.e, o + n.length); if (a < b) hit.push([n, a - o, b - o]); o += n.length; }
    for (const [n, a, b] of hit) { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); const k = document.createElement('mark'); k.dataset.m = m.id; if (m.fresh) k.className = 'fresh'; r.surroundContents(k); }
  }
  const HEAD = ['The Times', 'Monday, March 12, 1888'];
  function page(i) {
    const p = h('np-page' + (i % 2 ? ' odd' : ''));
    if (mode === 'scan') { p.classList.add('scan'); const src = C.paper.pages[i]; if (src) { p.append(h('', '', 'img')); p.firstChild.src = src; p.firstChild.alt = `The Times, Originalseite ${i + 1}`; p.firstChild.draggable = false; p.onpointermove = e => loupe(e, p, src); p.onpointerleave = () => loupe(null, p); } return p; }
    p.append(h('np-head', i === 0 ? `<b class="mast">${HEAD[0]}</b>` : i === 1 ? `<span>${C.paper.dateline}</span>` : `<span>${i % 2 ? HEAD[1] : i + 1}</span><b>${HEAD[0]}</b><span>${i % 2 ? i + 1 : HEAD[1]}</span>`));
    const c = h('np-clip'); if (i < count) { const f = flow(); f.style.transform = `translateX(${-i * (pw - 2 * PAD + GAP)}px)`; c.append(f); } else c.append(h('np-end', '<p>❦</p><p>Printed and published at Printing House Square, Blackfriars, in the City of London.</p>')); p.append(c); return p;
  }
  const PAD = 26, GAP = 22;
  function measure() {
    const w = Math.min(1240, innerWidth - 60), hgt = Math.min(840, innerHeight - 96); pw = Math.floor(Math.max(560, Math.min(w, hgt * 1.62)) / 2); ph = hgt; host.style.cssText = `width:${pw * 2}px;height:${ph}px;--pw:${pw}px;--ph:${ph}px;--pad:${PAD}px;--gap:${GAP}px`;
    if (mode === 'scan') { count = C.paper.pages.length; return; } count = 99; const p = page(2); p.style.visibility = 'hidden'; host.append(p); const f = p.querySelector('.np-flow'); f.style.transform = 'none'; count = Math.max(2, Math.ceil((f.scrollWidth + GAP - 2) / (pw - 2 * PAD + GAP))); p.remove();
  }
  function show() { host.querySelectorAll('.np-page,.np-cross').forEach(x => x.remove()); live = [page(at), page(at + 1)]; live[1].classList.add('right'); host.append(...live, h('np-cross')); bar(); }
  function bar() {
    const last = at + 2 >= count; nav.innerHTML = `<button class="turn" data-d="-1" ${at ? '' : 'disabled'} aria-label="Zurückblättern">‹</button><span>Seite ${at + 1} und ${at + 2} von ${count + count % 2}</span><button class="turn" data-d="1" ${last ? 'disabled' : ''} aria-label="Weiterblättern">›</button><button class="sw" data-v="text" aria-pressed="${mode === 'text'}">Deutsch</button><button class="sw" data-v="scan" aria-pressed="${mode === 'scan'}">Original mit Lupe</button>`;
    nav.querySelectorAll('.turn').forEach(b => b.onclick = () => turn(+b.dataset.d)); nav.querySelectorAll('.sw').forEach(b => b.onclick = () => { if (busy || b.dataset.v === mode) return; mode = b.dataset.v; at = 0; hideTool(); sound.playSfx('pageTurn'); measure(); show(); });
  }
  async function turn(d) {
    const to = at + 2 * d; if (busy || to < 0 || to >= count) return; busy = true; hideTool(); getSelection().removeAllRanges(); sound.playSfx('pageTurn'); const [L, R] = live, nl = page(to), nr = page(to + 1); nr.classList.add('right');
    if (d > 0) { const under = page(to + 1); under.classList.add('right'); R.replaceWith(under); await turnLeaf(host, flat(R), nl, 1); } else { L.replaceWith(page(to)); await turnLeaf(host, flat(L), flat(nr), -1); }
    at = to; show(); busy = false;
  }
  const flat = p => { p.classList.remove('right'); return p; };

  // ---------- Auf- und Zufalten: zweimal gefaltet, unten hängt nach, dann schlägt das Titelblatt auf ----------
  async function unfold(rev = false) {
    if (calm()) return; const W = pw, H = ph, box = h('np-fold'), part = (src, bottom) => { const f = h('q'), c = src.cloneNode(true); c.classList.remove('right'); c.style.top = bottom ? `${-H / 2}px` : 0; f.append(c, h('shade')); return f; };
    const cover = h('np-page cover', `<div class="np-coverhead"><b class="mast">The Times</b><span>${C.paper.dateline}</span></div><div class="np-lead"><h3>The Wimbledon Meeting</h3><p>Der letzte Tag um den Preis der Königin.</p><h3>Arms Trade Fair Closes</h3><p>21 Salutschüsse in der Royal Agricultural Hall.</p></div><div class="np-lead"><h3>Daring Daylight Robbery</h3><p>Rauchbombe bei Garrard and Co. Belohnung 500 £.</p><h3>Latest Intelligence</h3><p>New York, St. Petersburg, Wien, Kalkutta, Melbourne.</p></div>`), blank = h('np-page');
    const half = (cls, face, back) => { const g = h('np-half ' + cls), mk = b => { const s = h('np-panel ' + (b ? 'bot' : 'upper')), F = part(face, b), B = part(back, b); B.classList.add('back'); s.append(F, B); return s; }; const t = mk(false), b = mk(true); g.append(t, b); return { g, b }; };
    const R = half('r', page(at + 1), blank), L = half('l', page(at), cover); box.append(R.g, L.g); host.querySelectorAll('.np-page,.np-cross').forEach(x => x.remove()); host.append(box);
    const D = rev ? 760 : 2050, o = { duration: D, fill: 'both', direction: rev ? 'reverse' : 'normal' }, e1 = 'cubic-bezier(.35,.05,.25,1)';
    const A = [box.animate([{ transform: `translate(${-W / 2}px,${H * .75}px) rotateX(38deg) rotateZ(-13deg) scale(.62)`, opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, offset: .08 }, { transform: `translate(${-W / 2}px,${H * .25}px) rotateX(10deg) rotateZ(-4deg) scale(.88)`, offset: .27, easing: e1 }, { transform: `translate(${-W / 2}px,0px) rotateX(5deg) rotateZ(-1.5deg) scale(.94)`, offset: .58, easing: e1 }, { transform: 'translate(0,0) rotateX(0deg) rotateZ(0deg) scale(1)', opacity: 1 }], o)];
    A.push(R.b.animate([{ transform: 'rotateX(-179deg)' }, { transform: 'rotateX(-179deg)', offset: .24, easing: e1 }, { transform: 'rotateX(0deg)', offset: .6 }, { transform: 'rotateX(0deg)' }], o), L.b.animate([{ transform: 'rotateX(178deg)' }, { transform: 'rotateX(178deg)', offset: .23, easing: e1 }, { transform: 'rotateX(0deg)', offset: .59 }, { transform: 'rotateX(0deg)' }], o), L.g.animate([{ transform: 'rotateY(179.4deg)' }, { transform: 'rotateY(179.4deg)', offset: .54, easing: e1 }, { transform: 'rotateY(0deg)', offset: .98 }, { transform: 'rotateY(0deg)' }], o));
    box.querySelectorAll('.shade').forEach(s => A.push(s.animate([{ opacity: .55 }, { opacity: .5, offset: .3 }, { opacity: .25, offset: .62 }, { opacity: .4, offset: .8 }, { opacity: 0 }], o)));
    await Promise.all(A.map(a => a.finished)); box.remove();
  }

  // ---------- Roter Stift und Schere ----------
  const tool = h('tool panel'); tool.hidden = true; document.querySelector('#stage').append(tool); let pick = null;
  const hideTool = () => { tool.hidden = true; pick = null; };
  function offer(rect, items) { tool.replaceChildren(...items.map(([t, fn]) => { const b = h(t.startsWith('Rot') ? 'red' : '', t, 'button'); b.onmousedown = e => e.preventDefault(); b.onclick = () => { fn(b); hideTool(); getSelection().removeAllRanges(); }; return b; })); tool.hidden = false; const w = tool.offsetWidth; tool.style.left = Math.max(10, Math.min(innerWidth - w - 10, rect.left + rect.width / 2 - w / 2)) + 'px'; tool.style.top = (rect.top > 66 ? rect.top - 52 : rect.bottom + 10) + 'px'; }
  const mark = (a, s, e) => { const m = { id: Date.now().toString(36), a, s, e, fresh: true }; S.marks.push(m); sound.playSfx('pen'); refresh(); delete m.fresh; save(); };
  const refresh = () => { live = live.map((p, i) => { const n = page(at + i); if (i) n.classList.add('right'); p.replaceWith(n); return n; }); };
  host.addEventListener('mouseup', e => setTimeout(() => {
    if (busy || mode !== 'text') return; const sel = getSelection(), art = (sel.rangeCount && !sel.isCollapsed ? (sel.getRangeAt(0).startContainer.parentElement) : e.target)?.closest?.('.art'); if (!art || !host.contains(art)) return hideTool(); const a = +art.dataset.a, head = C.paper.articles[a].h;
    let s, t, rect;
    if (!sel.isCollapsed) { const r = sel.getRangeAt(0).cloneRange(); if (!art.contains(r.endContainer)) r.setEnd(art, art.childNodes.length); const pre = document.createRange(); pre.setStart(art, 0); pre.setEnd(r.startContainer, r.startOffset); s = pre.toString().length; t = s + r.toString().length; rect = sel.getRangeAt(0).getBoundingClientRect(); }
    else {
      const old = e.target.closest('mark'); if (old) { const m = S.marks.find(x => x.id === old.dataset.m); return m && offer(old.getBoundingClientRect(), [['Ins Notizbuch übernehmen', b => clip({ h: head, x: text(a).slice(m.s, m.e) }, b)], ['Markierung entfernen', () => { S.marks = S.marks.filter(x => x !== m); save(); refresh(); }]]); }
      if (e.target.closest('h4')) { S.ticks = S.ticks.includes(a) ? S.ticks.filter(x => x !== a) : [...S.ticks, a]; sound.playSfx('pen'); save(); return refresh(); }
      const p = e.target.closest('p'); if (!p) return hideTool(); const pre = document.createRange(); pre.setStart(art, 0); pre.setEndBefore(p); s = pre.toString().length; t = s + p.textContent.length; rect = p.getBoundingClientRect(); rect = { left: e.clientX, width: 0, top: Math.max(rect.top, e.clientY - 30), bottom: e.clientY };
    }
    const all = text(a), letter = c => c && /[\p{L}\p{N}]/u.test(c); while (s > 0 && letter(all[s]) && letter(all[s - 1])) s--; while (t < all.length && letter(all[t - 1]) && letter(all[t])) t++;   // auf ganze Wörter erweitern
    const quote = all.slice(s, t).trim(); if (quote.length < 2) return hideTool();
    offer(rect, [['Rot anstreichen', () => mark(a, s, t)], ['Ins Notizbuch übernehmen', b => { clip({ h: head, x: quote }, b); mark(a, s, t); }]]);
  }));
  /** Auch Zeugenaussagen lassen sich ausschneiden */
  const listen = (box, head) => box.addEventListener('mouseup', () => setTimeout(() => { const sel = getSelection(); if (sel.isCollapsed || !box.contains(sel.anchorNode) || !head()) return; const x = sel.toString().replace(/\s+/g, ' ').trim(); if (x.length > 2) offer(sel.getRangeAt(0).getBoundingClientRect(), [['Ins Notizbuch übernehmen', b => clip({ h: head(), x }, b)]]); }));
  document.addEventListener('pointerdown', e => { if (!tool.hidden && !tool.contains(e.target)) hideTool(); });

  function loupe(e, p, src) { if (!e) { big?.remove(); big = null; return; } const i = p.querySelector('img'), r = i.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (x < 0 || y < 0 || x > 1 || y > 1) return loupe(null); if (!big) { big = h('loupe'); document.querySelector('#stage').append(big); } const Z = 2.5, D = 230; big.style.cssText = `left:${e.clientX - D / 2}px;top:${e.clientY - D / 2}px;background-image:url(${src});background-size:${r.width * Z}px ${r.height * Z}px;background-position:${D / 2 - x * r.width * Z}px ${D / 2 - y * r.height * Z}px`; }

  return {
    get on() { return modal.classList.contains('on'); }, turn,
    async open() { if (busy || modal.classList.contains('on')) return; busy = true; modal.classList.add('on'); sound.playSfx('paper'); mode = 'text'; measure(); at = Math.min(at, count - 1 - (count - 1) % 2); bar(); await unfold(); show(); busy = false; },
    async close() { if (busy || !modal.classList.contains('on')) return; busy = true; hideTool(); loupe(null); sound.playSfx('paper'); modal.classList.add('leave'); if (mode === 'text') await unfold(true); modal.classList.remove('on', 'leave'); host.replaceChildren(); busy = false; },
    listen, resize() { if (this.on && !busy) { measure(); at = Math.min(at, count - 1 - (count - 1) % 2); show(); } },
  };
}
