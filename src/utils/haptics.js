// Haptics for the whole proto: every button gives a light tick. Call initHaptics() once (main.jsx).
//
// Android: the Vibration API. One listener on the document ticks on any button's click.
// iPhone: Safari has no Vibration API. It does play one light tick when a switch checkbox is toggled, and since iOS 26.5
// only when a finger toggles it (a scripted click is silent). So an invisible switch is laid inside every button: the
// tap lands on it, Safari ticks, and the click still bubbles to the button's own handler. iOS 17.4 on.
//
// Opt out with data-haptic="off" (a control that plays its own haptics, or a submit button: a click on the switch
// does not submit a form). Opt a non-button in with data-haptic.
// ponytail: the iPhone side cannot be felt from a desktop; ?feel (dev only) lays the switches in so taps can be checked.
// A control that captures the pointer (setPointerCapture) takes the click off the switch and stays silent on iPhone.

export const IPHONE = typeof window !== 'undefined' && ((import.meta.env.DEV && window.location.search.includes('feel'))
  || (!navigator.vibrate && window.matchMedia('(pointer: coarse)').matches));

// Android only. ms: a duration, or a pattern [buzz, pause, buzz, ...]. A new call replaces one still playing.
export function tick(ms = 10) { try { navigator.vibrate?.(ms); } catch { /* no haptics here */ } }

const OFF = ':not([data-haptic="off"]):not([type="submit"])';
const TARGETS = `button${OFF}, [role="button"]${OFF}, [data-haptic]${OFF}`;

function feel(el) {
  if (el.querySelector(':scope > input[data-haptic-switch]')) return;
  const box = document.createElement('input');
  box.type = 'checkbox'; box.setAttribute('switch', ''); box.setAttribute('data-haptic-switch', '');
  box.setAttribute('aria-hidden', 'true'); box.tabIndex = -1;
  box.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;-webkit-tap-highlight-color:transparent;';
  for (const t of ['change', 'input']) box.addEventListener(t, (e) => e.stopPropagation()); // its toggling is nobody's business
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(box);
}

export function initHaptics() {
  if (typeof window === 'undefined') return;
  if (!IPHONE) {
    // capture: it runs before the button's own handler, so a handler that plays its own pattern has the last word
    document.addEventListener('click', (e) => { if (e.target.closest?.(TARGETS)) tick(); }, true);
    return;
  }
  const sweep = (root) => { if (root.matches?.(TARGETS)) feel(root); root.querySelectorAll?.(TARGETS).forEach(feel); };
  new MutationObserver((list) => {
    for (const m of list) {
      m.addedNodes.forEach((n) => { if (n.nodeType === 1) sweep(n); });
      const host = m.target.nodeType === 1 && m.target.closest(TARGETS); // React rewrote a button's text and took the switch with it
      if (host) feel(host);
    }
  }).observe(document.body, { childList: true, subtree: true });
  sweep(document.body);
}
