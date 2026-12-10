// The phone's tier, for the card pack (his note, 10 Dec: "super optimized for any phone.. Everything should be smooth"). Low: 4 GB of
// memory or less, 4 cores or less, or the pack's first 1.5s on screen ran at a median frame over 20ms. A low phone draws the bends
// ground at half resolution and 30fps (it is soft anyway), and leaves out the ground's grain blend and the ring's depth blur. A good
// phone looks exactly as before. Safari reports neither memory nor cores, so an iPhone is only ever low by the measure.
let low = typeof navigator !== 'undefined' && (navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4);
export const isLow = () => low;

// Times the frames for 1.5s (the first 8, the mount's own work, left out; a hidden page's gap too) and marks the phone low if their
// median is over 20ms. Returns a stop, for an unmount before it is done.
export function measureTier() {
  if (low || typeof requestAnimationFrame === 'undefined') return () => {};
  const t = []; let last = 0; let n = 0; let from = 0;
  let raf = requestAnimationFrame(function f(now) {
    if (document.hidden) last = 0;
    else { if (last && ++n > 8) t.push(now - last); if (n === 8) from = now; last = now; }
    if (!from || now - from < 1500) { raf = requestAnimationFrame(f); return; }
    const m = t.sort((a, b) => a - b); low = m[m.length >> 1] > 20;
  });
  return () => cancelAnimationFrame(raf);
}
