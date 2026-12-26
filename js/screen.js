// How big the picture is, and getting all of the glass on an iPhone or iPad.
// Opened from the Home Screen, iOS starts a page one status bar short and leaves a bare strip along the bottom. Nothing drawn past
// the short page shows, but a page whose own height is 100vh makes iOS grow the app to the full screen (style.css, .installed).
{
const root = document.documentElement, view = document.getElementById('view'), installed = navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode:${m})`).matches);
if (installed) root.classList.add('installed');
const tall = unit => { const e = document.createElement('i'); e.style.cssText = `position:absolute;left:0;top:0;width:1px;height:${unit};visibility:hidden`; document.body.append(e); const h = e.getBoundingClientRect().height; e.remove(); return Math.round(h); };
const View = globalThis.View = {
  w: innerWidth, h: innerHeight, tries: 0,
  // Returns true when the size has changed
  measure() {
    const r = view.getBoundingClientRect(), w = Math.round(r.width) || innerWidth, h = Math.round(r.height) || innerHeight; if (scrollX || scrollY) scrollTo(0, 0); if (w === this.w && h === this.h) return false; this.w = w; this.h = h; return true;
  },
  // Still short a moment after opening or turning: change the page's height by a hair, which makes iOS look again
  nudge() { if (!installed || this.tries >= 4 || tall('100vh') <= this.h + 1) return; this.tries++; root.style.height = 'calc(100vh + 1px)'; requestAnimationFrame(() => requestAnimationFrame(() => { root.style.height = ''; })); },
  // Everything the device says about its size, for working out what a screen is doing
  get facts() { const inset = s => tall(`env(safe-area-inset-${s},0px)`); return `Picture ${this.w} x ${this.h}, window ${innerWidth} x ${innerHeight}, outer ${outerWidth} x ${outerHeight}, screen ${screen.width} x ${screen.height}, vh ${tall('100vh')} dvh ${tall('100dvh')} lvh ${tall('100lvh')}, edges ${inset('top')} ${inset('bottom')}, ${navigator.standalone === true ? 'app' : installed ? 'installed' : 'browser'} ${['fullscreen', 'standalone', 'browser'].find(m => matchMedia(`(display-mode:${m})`).matches) || ''}, tries ${this.tries}`; }
}; View.measure();
for (const e of ['pageshow', 'orientationchange']) addEventListener(e, () => { View.tries = 0; }); if (installed) setInterval(() => View.nudge(), 1300);
}
