// Umblättern und Aufschlagen mit echter 3D-Drehung. Genutzt von Zeitung und Notizbuch.
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const h = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const freeze = node => { const c = node.cloneNode(true), a = node.querySelectorAll('textarea,input,select'), b = c.querySelectorAll('textarea,input,select'), s = node.querySelectorAll('.scroll'), t = c.querySelectorAll('.scroll'); a.forEach((x, i) => { b[i].value = x.value; if (b[i].tagName === 'TEXTAREA') b[i].textContent = x.value; }); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); requestAnimationFrame(() => s.forEach((x, i) => { t[i].scrollTop = x.scrollTop; })); return c; };
/** Blatt über die rechte (dir 1) oder linke (dir -1) Hälfte von host legen und umschlagen */
export async function turnLeaf(host, front, back, dir = 1, ms = 850, delay = 0) {
  if (calm()) return; const leaf = h('leaf ' + (dir > 0 ? 'fwd' : 'rev')), f = h('face f'), b = h('face b'); f.append(front, h('shade')); b.append(back, h('shade')); leaf.append(f, b); host.append(leaf);
  const end = dir > 0 ? -180 : 180, o = { duration: ms, delay, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' };
  leaf.querySelectorAll('.shade').forEach((s, i) => s.animate([{ opacity: i ? .65 : 0 }, { opacity: .5, offset: .5 }, { opacity: i ? 0 : .65 }], o));
  await leaf.animate([{ transform: 'rotateY(0deg) skewY(0deg)' }, { transform: `rotateY(${end * .5}deg) skewY(${dir * -2.2}deg)`, offset: .5 }, { transform: `rotateY(${end}deg) skewY(0deg)` }], o).finished; leaf.remove();
}
