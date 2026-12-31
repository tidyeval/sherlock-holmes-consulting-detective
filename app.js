// ============================================================
// SPIELOBERFLÄCHE — Adressbuch, Kutsche, Zeitung, Fallakte, Lösung.
// Arbeitet mit jedem Fall im Format von case-*.js.
// ============================================================
import { createLondon } from './engine.js';
import { findRoadPath } from './data.js';
import { createSound } from './sound.js';
import { createPaper } from './paper.js';
import { createNotebook } from './notebook.js';
import { playIntro } from './cinema.js';
import { createQuality, NAMES } from './quality.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const prose = t => (Array.isArray(t) ? t : [t]).map(p => `<p>${p}</p>`).join('');
const I = { eye: '<path d="M3 5h9l5 5-5 5H3zM6 10h4"/>', thread: '<circle cx="5" cy="5" r="2"/><circle cx="15" cy="15" r="2"/><path d="M6.5 6.5c1 4 6 3 7 7"/>', orbit: '<path d="M15.6 6.2A7 7 0 1 0 17 11M16.5 2.8v4h-4"/>', sound: '<path d="M4 8v4h3l4 3V5L7 8zM14 7.5a4 4 0 0 1 0 5"/>', home: '<path d="M3 10l7-6 7 6M5 9v7h10V9"/>', pen: '<path d="M15.5 2.5C9 4 6 9 5 14l-2 4 4-2c5-1 9-5 10.500-13zM5 14c2-4 4-6 7-8"/>', film: '<path d="M3 4h14v12H3zM8.500 7.500v5l4-2.500z"/>', gauge: '<path d="M3 14a7 7 0 1 1 14 0M10 14l3.500-5"/>', full: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>' };
const ico = (id, k, t) => `<button class="ico" id="${id}" title="${t}" aria-label="${t}"><svg viewBox="0 0 20 20">${I[k]}</svg></button>`;

export function createApp(C) {
  const places = C.places, byId = Object.fromEntries(places.map(p => [p.id, p])), code = p => p.code;
  const KEY = 'holmes-' + C.id, saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const S = { at: byId[saved.at] ? saved.at : C.start, seen: (saved.seen || C.seen || []).filter(i => byId[i]), hot: new Set(saved.hot || []), notes: saved.notes || '', pages: saved.pages, clips: saved.clips, board: saved.board, marks: saved.marks, ticks: saved.ticks, solved: saved.solved || null, sel: null, area: 'ALLE', thread: false, labels: true };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ at: S.at, seen: S.seen, hot: [...S.hot], pages: S.pages, clips: S.clips, board: S.board, marks: S.marks, ticks: S.ticks, solved: S.solved })); } catch {} };
  for (const id of S.seen) (C.clues[id]?.leads || []).forEach(l => S.hot.add(l));
  const counted = () => S.seen.filter(id => id !== C.freeStart && !C.bonus?.includes(id) && C.clues[id]).length;

  document.title = C.title + ' — Holmes’ London 1888';
  $('#stage').insertAdjacentHTML('beforeend', `
    <div id="labels"></div>
    <div class="top"><div class="panel brand"><h1>${C.brand || 'Holmes’ London'}</h1><p>${C.title}</p></div>
      <div class="bars"><nav class="panel bar" aria-label="Ermittlung"><button id="b-dir">Adressbuch</button><button id="b-times">The Times</button><button id="b-book">Notizbuch<span class="badge" id="n-seen">0</span></button>${ico('b-quick', 'pen', 'Schnellnotiz (N)')}</nav>
      <nav class="panel bar" aria-label="Stimmung"><button data-mood="night" class="on">Gaslicht</button><button data-mood="rain">Nebel &amp; Regen</button><button data-mood="map">Karte</button></nav>
      <nav class="panel bar" aria-label="Ansicht">${ico('b-home', 'home', 'Übersicht')}${ico('b-lab', 'eye', 'Namen ein/aus')}${ico('b-thr', 'thread', 'Roter Faden der Ermittlung')}${ico('b-tour', 'orbit', 'Rundflug')}${ico('b-snd', 'sound', 'Ton ein/aus')}${ico('b-film', 'film', 'Intro erneut abspielen')}${ico('b-full', 'full', 'Vollbild')}${ico('b-q', 'gauge', 'Grafikqualität').replace('</svg>', '</svg><span></span>')}</nav></div></div>
    <aside class="panel side off" id="side"><div class="tabs"><button class="on" data-tab="dir">Adressbuch</button><button data-tab="cab">Kutschfahrt</button></div>
      <div class="pane on" id="p-dir"><div class="find"><input id="q" type="search" placeholder="Name, Gewerbe oder Nummer" aria-label="Adressbuch durchsuchen"/><div class="chips" id="areas"></div></div><div class="list" id="list"></div>${C.freeAddress ? '<form class="goto" id="goto"><label for="g-num">Adresse direkt ansteuern</label><select id="g-area" aria-label="Bezirk"><option>NW</option><option>WC</option><option>EC</option><option>E</option><option>SW</option><option>SE</option></select><input id="g-num" inputmode="numeric" placeholder="Nummer"/><button class="alt">Hin</button></form>' : ''}</div>
      <div class="pane" id="p-cab"><div class="plan"><div class="field"><label for="c-from">Von</label><select id="c-from"></select></div><div class="field"><label for="c-to">Bis</label><select id="c-to"></select></div><div class="route" id="c-info"></div><label class="chk"><input type="checkbox" id="c-follow" checked/> Mitfahren (Kamera folgt)</label><button class="go" id="c-go">Kutschfahrt starten</button><p class="muted" style="font-size:15px">Eine Spazierfahrt zählt nicht als Spur. Ermittelt wird erst mit „Hinfahren und ermitteln“ auf der Ortskarte.</p></div></div></aside>
    <aside class="panel card off" id="card"><header><div class="code" id="k-code"></div><h2 id="k-name"></h2><button class="x" id="k-x" aria-label="Schließen">×</button></header><div class="body prose" id="k-body"></div><footer><div class="trip" id="k-trip"></div><button class="go" id="k-go"></button><button class="alt" id="k-now">Ohne Fahrt aufsuchen</button></footer></aside>
    <div class="panel foot"><span>Standort: <b id="f-at"></b></span><span>Spuren verfolgt: <b id="f-n"></b></span></div>
    <div class="panel ridebar"><h3 id="r-t"></h3><p id="r-s"></p><div class="prog"><i id="r-p"></i></div><div class="act"><button class="alt" id="r-cam">Freie Kamera</button><button class="alt" id="r-skip">Direkt ankommen</button></div></div>
    <div class="modal desk" id="m-times" role="dialog" aria-label="The Times"><button class="x" data-x aria-label="Zeitung schließen">×</button><div class="np-stage"></div><nav class="np-nav" aria-label="Zeitung blättern"></nav></div>
    <div class="modal desk" id="m-book" role="dialog" aria-label="Notizbuch"><button class="x" data-x aria-label="Notizbuch schließen">×</button><div class="nb"><div class="nb-tabs" role="group" aria-label="Lesezeichen"></div><div class="nb-spread"></div></div><nav class="nb-foot" aria-label="Seiten"></nav></div>
    <form class="quick" id="quick"><button type="button" class="x" aria-label="Schließen">×</button><label for="q-note">Schnellnotiz</label><textarea id="q-note" rows="3" placeholder="Was ist Ihnen aufgefallen?"></textarea><small></small><button class="ink sm">Notieren</button></form>
    <div class="panel toast" id="toast" role="status"></div>`);

  const Q = createQuality(), E = createLondon({ canvas: $('#gl'), stage: $('#stage'), quality: Q.level });
  const root = document.body, sound = createSound(), closeAll = () => { paper.close(); note.close(); };
  let toastT; const toast = t => { const o = $('#toast'); o.innerHTML = t; o.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => o.classList.remove('on'), 4200); };

  // ---------- Adressbuch ----------
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), areas = ['ALLE', ...['NW', 'WC', 'EC', 'E', 'SW', 'SE'].filter(a => places.some(p => p.area === a && !p.hidden))];
  $('#areas').append(...areas.map(a => { const b = el('button', a === S.area ? 'on' : '', a === 'ALLE' ? 'Alle' : a); b.onclick = () => { S.area = a; $$('#areas button').forEach(x => x.classList.toggle('on', x === b)); list(); }; return b; }));
  function list() {
    const q = norm($('#q').value.trim()), box = $('#list'); box.textContent = ''; let cat = null;
    const rows = places.filter(p => (!p.hidden || S.seen.includes(p.id)) && (S.area === 'ALLE' || p.area === S.area) && (!q || norm([p.name, p.code, p.sub, p.cat].join(' ')).includes(q)));
    for (const p of rows) { if (p.cat && p.cat !== cat) { cat = p.cat; box.append(el('div', 'cat', cat)); } const seen = S.seen.includes(p.id), hot = C.showLeads && !seen && S.hot.has(p.id), b = el('button', 'row' + (p.id === S.sel ? ' sel' : '') + (seen ? ' seen' : '') + (hot ? ' hot' : ''), `<b>${p.name}</b><span class="code">${p.code}</span>${p.sub || hot ? `<small>${hot ? 'Heiße Spur' : p.sub}</small>` : ''}`); b.onclick = () => select(p.id, true); box.append(b); }
    if (!rows.length) box.append(el('p', 'cat', 'Kein Eintrag gefunden.'));
  }
  $('#q').oninput = list;
  if (C.freeAddress) $('#goto').onsubmit = e => { e.preventDefault(); const c = $('#g-num').value.trim() + ' ' + $('#g-area').value, p = places.find(x => x.code === c); if (p) select(p.id, true); else toast(`Unter <b>${c || '—'}</b> gibt es in diesem Fall nichts zu entdecken. Das zählt nicht als Spur.`); };

  // ---------- Ortskarte ----------
  function select(id, fly) {
    S.sel = id; const p = byId[id], here = S.at === id, seen = S.seen.includes(id), cl = C.clues[id]; card.classList.remove('off');
    $('#k-code').textContent = p.code + (p.areaName ? ' · ' + p.areaName : ''); $('#k-name').textContent = p.name;
    $('#k-body').innerHTML = seen ? (cl ? (cl.headline ? `<p><b>${cl.headline}</b></p>` : '') + prose(cl.text) : '<p class="muted">Hier gibt es in diesem Fall nichts zu erfahren.</p>') : (p.desc ? `<p>${p.desc}</p>` : p.sub ? `<p>${p.sub}</p>` : '') + '<p class="muted">Noch nicht aufgesucht.</p>'; $('#k-body').scrollTop = 0;
    const r = here ? null : findRoadPath(byId[S.at], p); $('#k-trip').innerHTML = here ? 'Sie sind hier.' : `Von ${byId[S.at].name}: <b>etwa ${r.minutes} Min.</b>${r.streets.length ? ' über ' + r.streets.slice(0, 3).join(', ') : ''}`;
    const g = $('#k-go'); g.textContent = seen ? (here ? 'Bereits im Notizbuch' : 'Noch einmal hinfahren') : here ? 'Hier ermitteln' : 'Hinfahren und ermitteln'; g.disabled = seen && here; $('#k-now').hidden = seen || here;
    E.setMark(here ? null : p); if (fly && !E.ride) E.flyTo(p.x, p.z, p.top > 7 ? 19 : 13, p.top ? p.top * .32 : 1); $('#c-to').value = id; plan(); list();
  }
  const card = $('#card'); $('#k-x').onclick = () => { card.classList.add('off'); S.sel = null; E.setMark(null); list(); };
  $('#k-go').onclick = () => { const id = S.sel; if (id === S.at) return visit(id); drive(S.at, id, true, () => visit(id)); };
  $('#k-now').onclick = () => { S.at = S.sel; E.setPawn(byId[S.at]); visit(S.sel); };
  E.onPick = id => { const p = places.find(x => x.id === id || x.landmark === id); if (p) select(p.id, true); };
  function visit(id) {
    S.at = id; E.setPawn(byId[id]); const fresh = !S.seen.includes(id);
    if (fresh) { S.seen.push(id); (C.clues[id]?.leads || []).forEach(l => S.hot.add(l)); (C.reveals?.[id] || []).forEach(x => { if (byId[x]) byId[x].hidden = false; }); }
    save(); status(); thread(); select(id, false); E.flyTo(byId[id].x, byId[id].z, byId[id].top > 7 ? 17 : 11, byId[id].top ? byId[id].top * .3 : 1); if (fresh && C.clues[id]) { sound.playSfx('clue'); toast(C.bonus?.includes(id) ? 'Bonusspur: Sie zählt nicht. Die Aussage steht im Notizbuch.' : 'Neue Spur im Notizbuch.'); }
  }
  for (const id of S.seen) (C.reveals?.[id] || []).forEach(x => { if (byId[x]) byId[x].hidden = false; });
  function status() { $('#f-at').textContent = byId[S.at].name; $('#f-n').textContent = counted() + (C.showPar ? ` (Holmes: ${C.par})` : ''); note.badge(); $('#c-from').value = S.at; }

  // ---------- Kutsche ----------
  const vis = places.filter(p => !p.hidden); for (const s of ['#c-from', '#c-to']) $(s).append(...vis.map(p => new Option(`${p.name} (${p.code})`, p.id)));
  function plan() { const a = byId[$('#c-from').value], b = byId[$('#c-to').value]; if (!a || !b) return; const r = findRoadPath(a, b); $('#c-info').innerHTML = r.path ? `<b>Etwa ${r.minutes} Minuten</b><br/>${r.streets.join(' · ') || 'Nebenstraßen'}` : 'Start und Ziel liegen am selben Ort.'; $('#c-go').disabled = !r.path; }
  $('#c-from').onchange = $('#c-to').onchange = plan;
  function drive(a, b, follow, done) {
    closeAll(); E.setMark(null); const home = () => sound.setMood(E.mood); const r = E.startRide(byId[a], byId[b], { follow, onTick: t => { $('#r-p').style.width = t * 100 + '%'; }, onEnd: () => { root.classList.remove('riding'); home(); done?.(); } }); if (!r) return done?.(); sound.setMood('ride'); sound.playSfx('bell');
    root.classList.add('riding'); $('#b-tour').classList.remove('on'); $('#r-t').textContent = `${byId[a].name} → ${byId[b].name}`; $('#r-s').textContent = `Etwa ${r.minutes} Min. · ${r.streets.join(' · ')}`; $('#r-cam').textContent = follow ? 'Freie Kamera' : 'Mitfahren'; if (!follow) E.view({ pos: [6, 58, 58], tgt: [0, 0, 4] });
  }
  $('#c-go').onclick = () => { const b = $('#c-to').value; drive($('#c-from').value, b, $('#c-follow').checked, () => { S.at = b; E.setPawn(byId[b]); save(); status(); select(b, true); }); };
  $('#r-skip').onclick = () => E.skipRide(); $('#r-cam').onclick = e => { const f = !E.ride?.follow; E.setFollow(f); e.target.textContent = f ? 'Freie Kamera' : 'Mitfahren'; };

  // ---------- Notizbuch, Zeitung, Lösung ----------
  const note = createNotebook({ C, S, byId, save, sound, prose, modal: $('#m-book'), quiz, onReplay: () => replay(), onReset: () => { localStorage.removeItem(KEY); location.reload(); }, onGo: id => { note.close(); select(id, true); } });
  const paper = createPaper({ C, S, save, sound, modal: $('#m-times'), clip: (c, from) => { if (!note.clip(c, from)) toast('Dieser Ausschnitt steht schon im Notizbuch.'); } });
  paper.listen($('#k-body'), () => S.sel && S.seen.includes(S.sel) && byId[S.sel].name);
  const draft = {};   // angekreuzte, noch nicht eingereichte Antworten
  function quiz(leaf, solved) {
    const done = S.solved, half = Math.ceil(C.questions.length / 2), el2 = (c, t) => el('div', c, t); let last = null;
    const ask = (q, i) => { const e = el2('q', `${q.series && q.series !== last ? `<h4>${last = q.series}</h4>` : ''}<p>${q.q}${q.points ? ` <small>(${q.pointsText || q.points + ' Punkte'})</small>` : ''}</p>${q.options.map(o => { const on = (done ? done.answers[i] : draft[i])?.includes(o.id), good = [].concat(q.correct).includes(o.id); return `<label class="opt ${done ? (good ? 'good' : on ? 'bad' : '') : ''}"><input type="${Array.isArray(q.correct) ? 'checkbox' : 'radio'}" name="q${i}" value="${o.id}" ${on ? 'checked' : ''} ${done ? 'disabled' : ''}/><span>${o.label}</span></label>`; }).join('')}`); e.onchange = () => { draft[i] = $$('input:checked', e).map(x => x.value); sound.playSfx('pen'); }; return e; };
    const Q = C.questions.map(ask); if (done) return [leaf('Die Auflösung', el2('', result(done))), leaf('Holmes und Sie', C.holmes && el2('prose', prose(C.holmes)), el('h4', '', 'Ihre Antworten'), ...Q)];
    const b = el('button', 'ink seal', 'Lösung einreichen'), a = el2('acts'); a.append(b); b.onclick = () => { const answers = C.questions.map((_, i) => draft[i] || []), miss = answers.filter(x => !x.length).length; if (miss && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = `${miss} ohne Antwort. Trotzdem einreichen?`; return; } S.solved = { answers, leads: counted() }; save(); solved(); };
    return [leaf('Fall lösen', el2('nb-hint', 'Antworten Sie erst, wenn Sie sicher sind. Danach erfahren Sie Holmes’ Lösung, und die Ermittlung ist beendet.'), ...Q.slice(0, half)), leaf('', ...Q.slice(half), a)];
  }
  function points(d) { return C.questions.reduce((s, q, i) => { const a = d.answers[i] || [], c = [].concat(q.correct); return s + (Array.isArray(q.correct) ? Math.max(0, a.filter(x => c.includes(x)).length - a.filter(x => !c.includes(x)).length) * q.points : a[0] === q.correct ? q.points : 0); }, 0); }
  function result(d) { const p = points(d), diff = (C.par - d.leads) * 5, noLess = C.noBonusBelowPar && diff > 0 ? 0 : diff, t = Math.max(0, p + noLess); return `<div class="score"><div><b>${p}</b>Punkte für Antworten</div><div><b>${noLess > 0 ? '+' : ''}${noLess}</b>${d.leads} Spuren, Holmes brauchte ${C.par}</div><div><b>${t}</b>Ihr Ergebnis</div><div><b>100</b>Sherlock Holmes</div></div><div class="prose">${C.cast ? `<img class="verdict" src="${C.cast.Holmes}" alt="Sherlock Holmes"/>` : ''}<p><b>${t >= 100 ? 'Sie sind Holmes ebenbürtig.' : t >= 70 ? 'Bemerkenswert, mein lieber Kollege.' : t >= 40 ? 'Ordentliche Arbeit, mit Lücken.' : 'Holmes zündet sich seufzend die Pfeife an.'}</b></p>${prose(C.solution)}</div>`; }

  // ---------- Kopfzeile ----------
  $('#b-dir').onclick = e => { const o = $('#side').classList.toggle('off'); e.currentTarget.classList.toggle('on', !o); }; $('#b-times').onclick = async () => { await note.close(); paper.open(); }; $('#b-book').onclick = async () => { await paper.close(); note.open(); }; $('#b-quick').onclick = () => note.quick(); $('#b-film').onclick = () => replay();
  $$('[data-x]').forEach(b => b.onclick = closeAll); $$('.modal').forEach(m => m.onclick = e => { if (e.target === m) closeAll(); }); addEventListener('keydown', e => { if (root.classList.contains('cine')) return; if (e.key === 'Escape') return closeAll(); if (e.target.closest?.('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && paper.on) paper.turn(d); else if (d && note.on) note.flip(2 * d); else if (e.key.toLowerCase() === 'n') { e.preventDefault(); note.quick(true); } });
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => paper.resize(), 200); });
  $$('.tabs button').forEach(b => b.onclick = () => { $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab)); });
  $$('[data-mood]').forEach(b => b.onclick = () => { $$('[data-mood]').forEach(x => x.classList.toggle('on', x === b)); const was = E.mood; E.setMood(b.dataset.mood); if (!E.ride) sound.setMood(b.dataset.mood); root.classList.toggle('map-mode', b.dataset.mood === 'map'); if (was === 'map' && b.dataset.mood !== 'map' && !E.ride) E.home(); });
  $('#b-home').onclick = () => { E.setTour(false); $('#b-tour').classList.remove('on'); E.home(); }; $('#b-lab').onclick = e => { S.labels = !S.labels; e.currentTarget.classList.toggle('on', S.labels); $('#labels').style.display = S.labels ? '' : 'none'; }; $('#b-lab').classList.add('on');
  $('#b-tour').onclick = e => { const v = !E.touring; E.setTour(v); e.currentTarget.classList.toggle('on', v); }; E.onTourEnd = () => $('#b-tour').classList.remove('on'); $('#b-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.();
  $('#b-thr').onclick = e => { S.thread = !S.thread; e.currentTarget.classList.toggle('on', S.thread); thread(); if (S.thread && S.seen.length < 2) toast('Der rote Faden verbindet Ihre Spuren, sobald Sie zwei Orte besucht haben.'); };
  const thread = () => E.setThread(S.thread ? S.seen.map(i => byId[i]) : []);
  const showQ = () => { root.classList.toggle('tv', Q.level === 'tv'); $('#b-q span').textContent = NAMES[Q.pref]; $('#b-q').title = `Grafikqualität: ${NAMES[Q.pref]}${Q.pref === 'auto' ? ` (zurzeit ${NAMES[Q.level]})` : ''}. Klicken zum Wechseln.`; };
  const useQ = () => { if (E.quality !== Q.level) E.setQuality(Q.level); showQ(); }; showQ();
  $('#b-q').onclick = () => { Q.next(); useQ(); toast(`Grafikqualität: ${NAMES[Q.pref]}${Q.pref === 'auto' ? ` (zurzeit ${NAMES[Q.level]})` : ''}`); }; E.onSlow = ms => { if (Q.drop(ms)) { useQ(); toast(`Das Gerät kommt nicht nach. Grafikqualität jetzt: ${NAMES[Q.level]}.`); } };
  sound.onChange = on => $('#b-snd').classList.toggle('on', on); $('#b-snd').onclick = () => sound.toggle();

  // ---------- Schilder: überlappungsfrei nach Wichtigkeit ----------
  const pins = places.map(p => { const lm = !!p.landmark, e = el('div', 'pin' + (lm ? '' : ' addr'), (p.name.startsWith(p.code) ? '' : `<i>${p.code}</i>`) + p.name); e.onclick = () => select(p.id, true); $('#labels').append(e); return { p, e, y: p.top ? p.top + .5 : 3.4, w: 0, h: 0, on: false, sel: false, seen: false, hot: false, since: -99, lm }; });
  const V = E.camera.position.clone(); let tick = 0;
  E.onFrame(() => {
    if (!S.labels || document.body.classList.contains('cine')) return; tick++; const [w, h] = E.size(), cp = E.camera.position, full = tick % 6 === 0;
    // Ort jedes Bild neu setzen, auch beim Ausblenden; E.camera ist hier frei vom Kantenglättungs-Versatz (den gibt es nur in post.render)
    for (const q of pins) { V.set(q.p.x, q.y, q.p.z); const d = V.distanceTo(cp), m = q.on ? 40 : 0; V.project(E.camera); q.sx = (V.x * .5 + .5) * w; q.sy = (.5 - V.y * .5) * h; q.d = d; q.ok = V.z < 1 && q.sx > -20 - m && q.sx < w + 20 + m && q.sy > 80 - m && q.sy < h - 20 + m; if (V.z < 1) q.e.style.transform = `translate3d(${q.sx.toFixed(2)}px,${q.sy.toFixed(2)}px,0) translate(-50%,-100%)`; }
    if (!full) return;
    for (const q of pins) { const seen = S.seen.includes(q.p.id), sel = q.p.id === S.sel, hot = !!C.showLeads && S.hot.has(q.p.id) && !seen; q.want = q.ok && (!q.p.hidden || seen) && (q.lm || sel || seen || q.d < (q.on ? 38 : 33)); if (sel !== q.sel) q.e.classList.toggle('sel', q.sel = sel); if (seen !== q.seen) q.e.classList.toggle('seen', q.seen = seen); if (hot !== q.hot) q.e.classList.toggle('hot', q.hot = hot); q.pr = (sel ? 1e4 : 0) + (seen ? 200 : 0) + (hot ? 150 : 0) + (q.lm ? 100 : 0) + (q.on ? 25 : 0) - q.d; if (q.want && !q.w) { q.w = q.e.offsetWidth; q.h = q.e.offsetHeight; } }
    // Hysterese: Sichtbares weicht erst bei echter Überdeckung, Neues braucht freien Abstand, und jeder Wechsel gilt mindestens 0,8 Sekunden
    const put = []; for (const q of pins.filter(q => q.want || q.on).sort((a, b) => b.pr - a.pr)) { const gx = q.on ? -4 : 16, gy = q.on ? -3 : 8, free = q.want && !put.some(o => Math.abs(o.sx - q.sx) < (o.w + q.w) / 2 + gx && Math.abs(o.sy - q.sy) < (o.h + q.h) / 2 + gy), show = q.sel ? free : tick - q.since < 48 ? q.on : free; if (show) put.push(q); if (show !== q.on) { q.on = show; q.since = tick; q.e.classList.toggle('vis', show); } }
  });
  document.fonts?.ready.then(() => pins.forEach(q => { q.w = 0; }));   // Breiten erst mit der echten Schrift messen

  // ---------- Start ----------
  async function replay() { if (E.ride || root.classList.contains('cine')) return; if (E.mood === 'map') $('[data-mood=night]').click(); await paper.close(); await note.close(); E.setTour(false); $('#b-tour').classList.remove('on'); E.setMark(null); await playIntro({ E, C, sound }); }
  E.setPawn(byId[S.at]); status(); list(); plan(); E.start(); window.E = E; window.APP = { S, C, select, visit, drive, points, paper, note, sound };
  const fresh = !saved.seen && C.titles; if (!fresh) E.home();
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    $('#load').classList.add('done'); window.ready = true; if (!fresh) { sound.resumeOnGesture(); if (!saved.seen) select(S.at, false); return; }
    await playIntro({ E, C, sound }); save(); setTimeout(() => toast('Adelaide Smalls ganzer Bericht steht im Notizbuch. Das Adressbuch und die Times liegen bereit.'), 1500);
  }));
}
