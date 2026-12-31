// ============================================================
// NOTIZBUCH — ledergebunden: Fall, eigene Notizen, Spuren, Verdächtige, Lösung
// ============================================================
import { h, turnLeaf, freeze, calm } from './pageturn.js';

const TAGS = [['verdaechtig', 'Verdächtig'], ['alibi', 'Alibi'], ['hinweis', 'Heißer Hinweis'], ['aus', 'Ausgeschlossen']];
const TABS = [['fall', 'Der Fall'], ['notizen', 'Notizen'], ['spuren', 'Spuren'], ['tafel', 'Verdächtige'], ['loesung', 'Lösung']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createNotebook({ C, S, byId, save, sound, modal, prose, quiz, onReplay, onReset, onGo }) {
  const book = modal.querySelector('.nb'), spread = modal.querySelector('.nb-spread'), tabs = modal.querySelector('.nb-tabs'), quick = document.querySelector('#quick'); let tab = 'fall', pageNo = 0, busy = false, live = [];
  if (!S.pages) { S.pages = [{ h: 'Gedanken zum Fall', x: S.notes || '' }, { h: 'Zeitlinie der Tatnacht', x: '' }]; } S.clips ||= []; S.board ||= [];
  const keep = () => { save(); badge(); }, badge = () => { document.querySelector('#n-seen').textContent = S.seen.filter(i => C.clues[i]).length + S.clips.length; };
  const write = (el, fn) => { el.addEventListener('input', () => { fn(el.value); save(); sound.playSfx('pen'); }); return el; };
  const btn = (cls, t, fn) => { const b = h(cls, t, 'button'); b.type = 'button'; b.onclick = fn; return b; };
  const leafOf = (title, ...kids) => { const p = h('nb-page'); if (title) p.append(h('', title, 'h3')); const s = h('scroll'); s.append(...kids.filter(Boolean)); p.append(s); return p; };

  const VIEW = {
    fall: () => [leafOf(C.title, h('nb-date', C.date), h('prose', prose(C.intro))), leafOf('Spielregeln', h('prose', prose(C.rules || [])), acts(btn('ink', 'Intro erneut abspielen', onReplay), (() => { const b = btn('ink', 'Fall neu beginnen', () => { if (b.dataset.sure) return onReset(); b.dataset.sure = 1; b.textContent = 'Wirklich? Spuren und Notizen löschen'; }); return b; })()))],
    notizen: () => [0, 1].map(i => { const n = S.pages[pageNo + i], no = pageNo + i + 1; if (!n) { const p = leafOf('', no === S.pages.length + 1 && btn('ink add', 'Neue Seite anlegen', () => { S.pages.push({ h: '', x: '' }); keep(); redraw(); })); p.classList.add('empty'); return p; } const p = h('nb-page lined'), t = h('nb-title', '', 'input'), x = h('nb-write', '', 'textarea'); t.value = n.h; t.placeholder = 'Überschrift'; t.setAttribute('aria-label', 'Überschrift der Seite ' + no); x.value = n.x; x.spellcheck = false; x.placeholder = i ? '' : 'Schreiben Sie hier: Namen, Zeiten, Widersprüche …'; x.setAttribute('aria-label', 'Notizseite ' + no); write(t, v => { n.h = v; }); write(x, v => { n.x = v; }); p.append(t, x, h('nb-no', String(no))); return p; }),
    spuren: () => {
      const seen = S.seen.filter(i => C.clues[i]);
      return [leafOf('Befragungen', ...(seen.length ? seen.map(i => { const d = h('entry', `<summary><span>${byId[i].code}</span>${byId[i].name}</summary><div class="prose">${prose(C.clues[i].text)}</div>`, 'details'); d.querySelector('.prose').append(acts(btn('ink sm', 'Auf der Karte zeigen', () => onGo(i)), btn('ink sm', 'Zu den Verdächtigen', () => { addBoard(byId[i].name, byId[i].code); go('tafel'); }))); return d; }) : [h('nb-hint', 'Noch keine. Besuchen Sie einen Ort aus dem Adressbuch, dann steht die Aussage hier.')])),
        leafOf('Ausschnitte', ...(S.clips.length ? S.clips.map((c, i) => { const s = h('scrap', `<b>${esc(c.h)}</b><p>${esc(c.x)}</p>`); s.style.setProperty('--r', ((i * 37) % 5 - 2) * .45 + 'deg'); const x = h('nb-line', '', 'input'); x.value = c.c || ''; x.placeholder = 'Anmerkung'; x.setAttribute('aria-label', 'Anmerkung zum Ausschnitt'); write(x, v => { c.c = v; }); s.append(x, btn('rm', '×', () => { S.clips.splice(i, 1); keep(); redraw(); })); s.lastChild.setAttribute('aria-label', 'Ausschnitt entfernen'); return s; }) : [h('nb-hint', 'Noch keine. Markieren Sie in der Times oder in einer Aussage eine Stelle und wählen Sie „Ins Notizbuch übernehmen“.')]))];
    },
    tafel: () => {
      const card = b => { const e = h('sus ' + (b.tag || ''), `<b>${esc(b.n)}</b>`), t = h('tags'), x = h('nb-line', '', 'input'); if (b.k) e.append(h('kind', esc(b.k))); TAGS.forEach(([id, l]) => { const q = btn(id + (b.tag === id ? ' on' : ''), l, () => { b.tag = b.tag === id ? '' : id; sound.playSfx('pen'); keep(); redraw(); }); q.setAttribute('aria-pressed', b.tag === id); t.append(q); }); x.value = b.x || ''; x.placeholder = 'Motiv, Gelegenheit, Widerspruch'; x.setAttribute('aria-label', 'Notiz zu ' + b.n); write(x, v => { b.x = v; }); const rm = btn('rm', '×', () => { S.board.splice(S.board.indexOf(b), 1); keep(); redraw(); }); rm.setAttribute('aria-label', b.n + ' entfernen'); e.append(t, x, rm); return e; };
      const f = h('nb-new', '<input name="n" placeholder="Person oder Ort" aria-label="Person oder Ort" autocomplete="off"/><button class="ink sm">Eintragen</button>', 'form'); f.onsubmit = e => { e.preventDefault(); const v = f.n.value.trim(); if (v) { addBoard(v); redraw(); spread.querySelector('.nb-new input')?.focus(); } };
      const open = S.seen.filter(i => C.clues[i] && !S.board.some(b => b.n === byId[i].name)).slice(-6), hints = open.length ? h('sugg', '<span>Zuletzt besucht:</span>') : null; open.forEach(i => hints.append(btn('', byId[i].name, () => { addBoard(byId[i].name, byId[i].code); redraw(); })));
      const half = Math.ceil(S.board.length / 2) || 0, a = S.board.slice(0, Math.max(3, half)), b = S.board.slice(Math.max(3, half)); return [leafOf('Personen und Orte', f, hints, ...a.map(card), !S.board.length && h('nb-hint', 'Tragen Sie ein, wen Sie im Auge behalten, und vergeben Sie einen Vermerk.')), leafOf('Weitere Einträge', ...(b.length ? b.map(card) : [h('nb-hint', 'Hier geht es weiter, sobald die linke Seite voll ist.')]))];
    },
    loesung: () => quiz(leafOf, () => { sound.playSfx('solved'); redraw(); spread.querySelectorAll('.scroll').forEach(s => { s.scrollTop = 0; }); }),
  };
  const acts = (...b) => { const a = h('acts'); a.append(...b); return a; };
  const addBoard = (n, k = '') => { if (!S.board.some(b => b.n.toLowerCase() === n.toLowerCase())) S.board.push({ n, k, tag: '', x: '' }); sound.playSfx('pen'); keep(); };
  const make = () => { const p = VIEW[tab](); p[1].classList.add('right'); return p; };
  function redraw() { const s = live.map(p => p.querySelector('.scroll')?.scrollTop || 0); live.forEach(p => p.remove()); live = make(); spread.prepend(...live); live.forEach((p, i) => { const q = p.querySelector('.scroll'); if (q) q.scrollTop = s[i] || 0; }); paintTabs(); }
  function paintTabs() { tabs.replaceChildren(...TABS.map(([id, l]) => { const b = btn(id + (id === tab ? ' on' : ''), l, () => go(id)); b.setAttribute('aria-pressed', id === tab); return b; })); const foot = modal.querySelector('.nb-foot'); foot.replaceChildren(); if (tab === 'notizen') { const prev = btn('turn', '‹', () => flip(-2)), next = btn('turn', '›', () => flip(2)); prev.disabled = !pageNo; next.disabled = pageNo + 2 > S.pages.length; prev.setAttribute('aria-label', 'Zurückblättern'); next.setAttribute('aria-label', 'Weiterblättern'); foot.append(prev, h('', `Seite ${pageNo + 1} und ${pageNo + 2}`, 'span'), next); } }
  async function swap(dir) { // altes Blatt schlägt um, neues liegt darunter
    busy = true; sound.playSfx('pageTurn'); const [L, R] = live, neu = make(), f = p => { const c = freeze(p); c.classList.remove('right'); return c; }; paintTabs();
    if (dir > 0) { const old = f(R); R.replaceWith(neu[1]); await turnLeaf(spread, old, f(neu[0]), 1, 700); L.replaceWith(neu[0]); } else { const old = f(L); L.replaceWith(neu[0]); await turnLeaf(spread, old, f(neu[1]), -1, 700); R.replaceWith(neu[1]); }
    live = neu; busy = false;
  }
  function go(id) { if (busy || id === tab) return; const d = TABS.findIndex(t => t[0] === id) - TABS.findIndex(t => t[0] === tab); tab = id; return swap(d); }
  function flip(d) { if (busy || tab !== 'notizen' || pageNo + d < 0 || pageNo + d > S.pages.length) return; pageNo += d; return swap(d); }

  // ---------- Schnellnotiz ----------
  const qx = quick.querySelector('textarea'), qOpen = v => { quick.classList.toggle('on', v); document.querySelector('#b-quick').classList.toggle('on', v); if (v) { quick.querySelector('small').textContent = 'Ort: ' + byId[S.at].name; qx.focus(); } else qx.blur(); };
  const qSave = () => { const v = qx.value.trim(); if (v) { let p = S.pages.find(q => q.h === 'Schnellnotizen'); if (!p) S.pages.push(p = { h: 'Schnellnotizen', x: '' }); p.x += (p.x ? '\n' : '') + `• ${v} (${byId[S.at].name})`; qx.value = ''; sound.playSfx('pen'); keep(); if (api.on) redraw(); pulse(); } qOpen(false); };
  quick.onsubmit = e => { e.preventDefault(); qSave(); }; qx.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); qSave(); } if (e.key === 'Escape') qOpen(false); }; qx.addEventListener('input', () => sound.playSfx('pen')); quick.querySelector('.x').onclick = () => qOpen(false);
  const pulse = () => { const b = document.querySelector('#b-book'); b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', filter: 'brightness(1.6)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' }); };

  const api = {
    get on() { return modal.classList.contains('on'); }, get busy() { return busy; }, badge, flip, quick: v => qOpen(v ?? !quick.classList.contains('on')), addBoard,
    async open(id) {
      if (busy) return; if (modal.classList.contains('on')) return id && go(id); tab = id || tab; live = []; spread.replaceChildren(); redraw(); modal.classList.add('on'); sound.playSfx('pageTurn'); if (calm()) return; busy = true;
      const [L] = live, cover = h('nb-cover', `<div class="emb"><i>221B</i><b>${C.title}</b><span>Notizen zum Fall, März 1888</span></div>`), back = freeze(L); L.style.visibility = 'hidden'; book.classList.add('shut'); book.animate([{ transform: 'translateX(-25%) translateY(60px) rotateX(16deg) scale(.9)', opacity: 0 }, { transform: 'translateX(-25%) translateY(0) rotateX(6deg) scale(.96)', opacity: 1, offset: .32 }, { transform: 'none' }], { duration: 1200, easing: 'cubic-bezier(.3,.1,.25,1)' });
      const lid = h('nb-hold'); lid.append(cover); setTimeout(() => book.classList.remove('shut'), 380); await turnLeaf(spread, lid, back, 1, 820, 380); L.style.visibility = ''; busy = false;
    },
    async close() { if (busy || !this.on) return; save(); busy = true; if (!calm()) await book.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50px) rotateX(14deg) scale(.93)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).finished; modal.classList.remove('on'); busy = false; },
    /** Ausschnitt fliegt als Papierschnipsel ins Notizbuch */
    clip({ h: head, x }, from) {
      if (S.clips.some(c => c.x === x && c.h === head)) return false; S.clips.push({ h: head, x }); sound.playSfx('pen'); keep(); const a = from.getBoundingClientRect(), b = document.querySelector('#b-book').getBoundingClientRect(), s = h('fly', esc(x.slice(0, 90))); document.querySelector('#stage').append(s); s.style.left = a.left + 'px'; s.style.top = a.top + 'px';
      if (calm()) { s.remove(); return true; } const dx = b.left + b.width / 2 - a.left - 90, dy = b.top - a.top; s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .45}px,${dy * .45 - 70}px) rotate(-9deg) scale(.85)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) rotate(12deg) scale(.15)`, opacity: .3 }], { duration: 780, easing: 'cubic-bezier(.5,0,.4,1)' }).finished.then(() => { s.remove(); pulse(); }); return true;
    },
  };
  // Leder deckt nur das geschlossene Buch: solange der Deckel zu ist, bleibt die linke Hälfte unsichtbar (.shut)
  return api;
}
