// Asking the phone for its tilt. iOS only hands out motion data after the page asks from inside a real tap, over https,
// and shows its own dialog once. Call askMotion() from a tap handler; it is a no-op once granted and on other platforms.
let granted = false;
export function askMotion() {
  if (granted) return;
  const ask = typeof window !== 'undefined' && window.DeviceOrientationEvent?.requestPermission;
  if (!ask) { granted = true; return; } // not iOS: nothing to ask
  try { ask.call(window.DeviceOrientationEvent).then((v) => { granted = v === 'granted'; }, () => {}); } catch { /* asked outside a tap: the next one will do */ }
}
