// ============================================================
// QUALITÄT — Hoch, Mittel oder TV: Erkennung schwacher Geräte und gespeicherte Wahl. ?tv=1 erzwingt den TV-Modus zum Testen.
// ============================================================
export const NAMES = { auto: 'Auto', high: 'Hoch', mid: 'Mittel', tv: 'TV' };
const KEY = 'holmes-qualitaet';

/** Was das Gerät von sich aus verkraften dürfte */
export function detect() {
  const ua = navigator.userAgent, tv = /Tizen|Web0S|webOS|Smart-?TV|BRAVIA|HbbTV|NetCast|NETTV|GoogleTV|Android TV|\bAFT[A-Z]|CrKey|PlayStation|Xbox|Apple ?TV/i.test(ua);
  if (tv || (/Android/.test(ua) && !/Mobile/.test(ua) && !navigator.maxTouchPoints)) return 'tv';
  let gpu = ''; try { const g = document.createElement('canvas').getContext('webgl'), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
  return /SwiftShader|llvmpipe|VideoCore|Vivante/i.test(gpu) ? 'tv' : /Mali|PowerVR|Adreno/i.test(gpu) ? 'mid' : 'high';
}
export function createQuality() {
  const q = new URLSearchParams(location.search), forced = q.get('tv') === '1' ? 'tv' : NAMES[q.get('q')] && q.get('q'); let pref = 'auto', level;
  try { const s = localStorage.getItem(KEY); if (NAMES[s]) pref = s; } catch {} if (forced) pref = forced; level = pref === 'auto' ? detect() : pref;
  return {
    get pref() { return pref; }, get level() { return level; },
    /** Vom Knopf: Auto → Hoch → Mittel → TV */
    next() { const k = Object.keys(NAMES); pref = k[(k.indexOf(pref) + 1) % k.length]; try { localStorage.setItem(KEY, pref); } catch {} level = pref === 'auto' ? detect() : pref; return level; },
    /** Dauerhaft zu langsam: eine Stufe tiefer, bei sehr langen Bildzeiten gleich in den TV-Modus. Gilt nur bis zum Neuladen. */
    drop(ms) { if (pref !== 'auto' || level === 'tv') return false; level = level === 'high' && ms < 90 ? 'mid' : 'tv'; return true; },
  };
}
