// How big the screen really is. An iPhone app opened from the Home Screen is often told it is one status bar shorter
// (or a notch narrower) than the glass it covers, which leaves an unused strip along an edge. The glass itself is the better guide there.
{
const View = globalThis.View = {
  w: innerWidth, h: innerHeight,
  // Returns true when the size has changed
  measure() {
    let w = innerWidth, h = innerHeight, short = false; if (navigator.standalone === true) { const a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), W = w > h ? a : b, H = w > h ? b : a, x = W - w, y = H - h; if (x >= 0 && y >= 0 && (b < 500 ? x <= 130 && y <= 130 : !x && y <= 40)) { short = x + y > 0; w = W; h = H; } }
    if (w === this.w && h === this.h && this.set) return false; this.set = true; this.w = w; this.h = h; const s = document.documentElement.style; for (const [k, v] of [['--W', w], ['--H', h]]) short ? s.setProperty(k, v + 'px') : s.removeProperty(k); if (scrollX || scrollY) scrollTo(0, 0); return true;
  }
}; View.measure();
}
