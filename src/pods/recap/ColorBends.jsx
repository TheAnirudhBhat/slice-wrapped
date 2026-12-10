'use client';

// React Bits ColorBends (reactbits.dev), as he pasted it on 10 Dec; needs `three`. Three additions for the card pack, all
// optional props: drive (a motion value, -1 to 1) leads the bends the way the pointer would, turn (a motion value, degrees) adds to their angle, push (a motion value, 0 up) runs
// time faster without a jump (time is added up, not multiplied), and a new set of colours is eased in over about half a second
// instead of cut to. His note, 10 Dec: "the colours of the background should be reactive to the card".

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './ColorBends.css';
import { isLow } from './tier.js';

const MAX_COLORS = 8;
// One step of easing a colour (a Vector3, 0 to 1) towards another round the colour wheel, the short way, so purple to gold goes
// through rose and orange, not through grey (a straight mix of two strong colours goes muddy in the middle).
const hsA = new THREE.Color(); const hsB = new THREE.Color(); const hA = {}; const hB = {};
const easeHue = (vec, to, k) => {
  hsA.setRGB(vec.x, vec.y, vec.z).getHSL(hA); hsB.setRGB(to.x, to.y, to.z).getHSL(hB);
  if (Math.abs(vec.x - to.x) + Math.abs(vec.y - to.y) + Math.abs(vec.z - to.z) < 0.002) { vec.copy(to); return; }
  let dh = hB.h - hA.h; if (dh > 0.5) dh -= 1; if (dh < -0.5) dh += 1;
  hsA.setHSL((hA.h + dh * k + 1) % 1, hA.s + (hB.s - hA.s) * k, hA.l + (hB.l - hA.l) * k); vec.set(hsA.r, hsA.g, hsA.b);
};

const frag = `
#define MAX_COLORS ${MAX_COLORS}
uniform vec2 uCanvas;
uniform float uTime;
uniform float uSpeed;
uniform vec2 uRot;
uniform int uColorCount;
uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent;
uniform float uScale;
uniform float uFrequency;
uniform float uWarpStrength;
uniform vec2 uPointer; // in NDC [-1,1]
uniform float uMouseInfluence;
uniform float uParallax;
uniform float uNoise;
uniform int uIterations;
uniform float uIntensity;
uniform float uBandWidth;
varying vec2 vUv;

void main() {
  float t = uTime * uSpeed;
  vec2 p = vUv * 2.0 - 1.0;
  p += uPointer * uParallax * 0.1;
  vec2 rp = vec2(p.x * uRot.x - p.y * uRot.y, p.x * uRot.y + p.y * uRot.x);
  vec2 q = vec2(rp.x * (uCanvas.x / uCanvas.y), rp.y);
  q /= max(uScale, 0.0001);
  q /= 0.5 + 0.2 * dot(q, q);
  q += 0.2 * cos(t) - 7.56;
  vec2 shift = vec2(0.2 * cos(t) - 7.56);
  vec2 toward = (uPointer - rp);
  q += toward * uMouseInfluence * 0.2;

    for (int j = 0; j < 5; j++) {
      if (j >= uIterations - 1) break;
      vec2 rr = sin(1.5 * (q.yx * uFrequency) + 2.0 * cos(q * uFrequency));
      q += (rr - q) * 0.15;
      shift *= 0.85;
    }

    vec3 col = vec3(0.0);
    float a = 1.0;

    if (uColorCount > 0) {
      vec2 s = q;
      vec3 sumCol = vec3(0.0);
      float cover = 0.0;
      for (int i = 0; i < MAX_COLORS; ++i) {
            if (i >= uColorCount) break;
            s -= 0.01;
            vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
            float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(i)) / 4.0);
            float kBelow = clamp(uWarpStrength, 0.0, 1.0);
            float kMix = pow(kBelow, 0.3); // strong response across 0..1
            float gain = 1.0 + max(uWarpStrength - 1.0, 0.0); // allow >1 to amplify displacement
            vec2 disp = (r - s) * kBelow;
            vec2 warped = s + disp * gain;
            float spare = 1.0 - kBelow * gain;
            if (spare != 0.0) warped -= shift * spare;
            float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(i)) / 4.0);
            float m = mix(m0, m1, kMix);
            float w = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
            sumCol += uColors[i] * w;
            cover = max(cover, w);
      }
      col = clamp(sumCol, 0.0, 1.0);
      a = uTransparent > 0 ? cover : 1.0;
    } else {
        vec2 s = q;
        for (int k = 0; k < 3; ++k) {
            s -= 0.01;
            vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
            float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(k)) / 4.0);
            float kBelow = clamp(uWarpStrength, 0.0, 1.0);
            float kMix = pow(kBelow, 0.3);
            float gain = 1.0 + max(uWarpStrength - 1.0, 0.0);
            vec2 disp = (r - s) * kBelow;
            vec2 warped = s + disp * gain;
            float spare = 1.0 - kBelow * gain;
            if (spare != 0.0) warped -= shift * spare;
            float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(k)) / 4.0);
            float m = mix(m0, m1, kMix);
            col[k] = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
        }
        a = uTransparent > 0 ? max(max(col.r, col.g), col.b) : 1.0;
    }

    col *= uIntensity;

    if (uNoise > 0.0001) {
      float n = fract(sin(dot(gl_FragCoord.xy + vec2(uTime), vec2(12.9898, 78.233))) * 43758.5453123);
      col += (n - 0.5) * uNoise;
      col = clamp(col, 0.0, 1.0);
    }

    vec3 rgb = (uTransparent > 0) ? col * a : col;
    gl_FragColor = vec4(rgb, a);
}
`;

const vert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

export default function ColorBends({
  className,
  style,
  rotation = 90,
  speed = 0.2,
  colors = [],
  transparent = true,
  autoRotate = 0,
  scale = 1,
  frequency = 1,
  warpStrength = 1,
  mouseInfluence = 1,
  parallax = 0.5,
  noise = 0.15,
  iterations = 1,
  intensity = 1.5,
  bandWidth = 6,
  drive = null,
  push = null,
  turn = null
}) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const rafRef = useRef(null);
  const materialRef = useRef(null);
  const resizeObserverRef = useRef(null);
  const rotationRef = useRef(rotation); const driveRef = useRef(drive); driveRef.current = drive; const pushRef = useRef(push); pushRef.current = push; const turnRef = useRef(turn); turnRef.current = turn; const colorTo = useRef(null);
  const autoRotateRef = useRef(autoRotate);
  const pointerTargetRef = useRef(new THREE.Vector2(0, 0));
  const pointerCurrentRef = useRef(new THREE.Vector2(0, 0));
  const pointerSmoothRef = useRef(8);
  const settings = {
    speed,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    iterations,
    intensity,
    bandWidth,
    transparent
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const container = containerRef.current;
    const initial = settingsRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const uColorsArray = Array.from({ length: MAX_COLORS }, () => new THREE.Vector3(0, 0, 0));
    const material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uCanvas: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uSpeed: { value: initial.speed },
        uRot: { value: new THREE.Vector2(1, 0) },
        uColorCount: { value: 0 },
        uColors: { value: uColorsArray },
        uTransparent: { value: initial.transparent ? 1 : 0 },
        uScale: { value: initial.scale },
        uFrequency: { value: initial.frequency },
        uWarpStrength: { value: initial.warpStrength },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uMouseInfluence: { value: initial.mouseInfluence },
        uParallax: { value: initial.parallax },
        uNoise: { value: initial.noise },
        uIterations: { value: initial.iterations },
        uIntensity: { value: initial.intensity },
        uBandWidth: { value: initial.bandWidth }
      },
      premultipliedAlpha: true,
      transparent: true
    });
    materialRef.current = material;

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // No WebGL (an old phone, a blocked GPU, too many contexts): draw nothing, and the plain ground under this shows.
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default', alpha: true }); } catch { geometry.dispose(); material.dispose(); return undefined; }
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    let ratio = isLow() ? 0.5 : 1; renderer.setPixelRatio(ratio); // capped at 1 (was the screen's, up to 2): the bends are soft, and a quarter of the pixels keeps slow phones smooth. A low phone (tier.js) draws half that, and every other frame
    renderer.setClearColor(0x000000, initial.transparent ? 0 : 1);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    // It fades in once its first frame is drawn, and out while its context is lost, so it never pops in, and a context that does
    // not come back leaves the plain ground, not a black or frozen canvas (his note, 10 Dec: "Things should not just pop in").
    let shown = null; const show = (on) => { if (shown !== on) renderer.domElement.style.opacity = (shown = on) ? '1' : '0'; };
    renderer.domElement.style.transition = 'opacity 0.6s ease'; show(false);
    container.appendChild(renderer.domElement);

    const clock = new THREE.Clock();

    const handleResize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      renderer.setSize(w, h, false);
      material.uniforms.uCanvas.value.set(w, h);
      renderer.render(scene, camera);
    };

    handleResize();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);
      resizeObserverRef.current = ro;
    } else {
      window.addEventListener('resize', handleResize);
    }

    let elapsed = 0;
    let visible = true;
    let resumed = false;
    let lost = false; // iOS drops a WebGL context under memory pressure or in the background: stop drawing until it is back
    let skip = false; // a low phone draws every other frame
    const onLost = (e) => { e.preventDefault(); lost = true; show(false); if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; } };
    const onRestored = () => { lost = false; handleResize(); wake(); };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const loop = () => {
      rafRef.current = null;
      if (!visible || document.hidden || lost) return;
      if (isLow() && (skip = !skip)) { rafRef.current = requestAnimationFrame(loop); return; }
      if (ratio !== (isLow() ? 0.5 : 1)) { ratio = isLow() ? 0.5 : 1; renderer.setPixelRatio(ratio); handleResize(); } // the tier can turn low a moment in (measured)
      const delta = clock.getDelta();
      const dt = resumed ? 0 : Math.min(delta, 0.1); // a page frozen in the background (no visibilitychange) comes back where it was, not jumped ahead
      resumed = false;
      elapsed += dt * (1 + (pushRef.current ? pushRef.current.get() : 0));
      if (colorTo.current) { const k = Math.min(1, dt * 4); colorTo.current.forEach((to, i) => easeHue(material.uniforms.uColors.value[i], to, k)); } // ease towards the new colours, round the colour wheel
      material.uniforms.uTime.value = elapsed;

      const deg = (rotationRef.current % 360) + autoRotateRef.current * elapsed + (turnRef.current ? turnRef.current.get() : 0); // turn: degrees added by the card pack's row, so the bands' angle follows the swipe
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      material.uniforms.uRot.value.set(c, s);

      const cur = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      if (driveRef.current) tgt.set(Math.max(-1, Math.min(1, driveRef.current.get())), 0);
      const amt = Math.min(1, dt * pointerSmoothRef.current);
      cur.lerp(tgt, amt);
      material.uniforms.uPointer.value.copy(cur);
      renderer.render(scene, camera); show(true);
      rafRef.current = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (rafRef.current !== null || !visible || document.hidden || lost) return;
      resumed = true;
      rafRef.current = requestAnimationFrame(loop);
    };

    const handleVisibility = () => {
      if (document.hidden) return;
      resumed = true;
      wake();
    };

    const visibility = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    visibility.observe(container);
    document.addEventListener('visibilitychange', handleVisibility);
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      visibility.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (resizeObserverRef.current) resizeObserverRef.current.disconnect();
      else window.removeEventListener('resize', handleResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement && renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const material = materialRef.current;
    const renderer = rendererRef.current;
    if (!material) return;

    rotationRef.current = rotation;
    autoRotateRef.current = autoRotate;
    material.uniforms.uSpeed.value = speed;
    material.uniforms.uScale.value = scale;
    material.uniforms.uFrequency.value = frequency;
    material.uniforms.uWarpStrength.value = warpStrength;
    material.uniforms.uMouseInfluence.value = mouseInfluence;
    material.uniforms.uParallax.value = parallax;
    material.uniforms.uNoise.value = noise;
    material.uniforms.uIterations.value = iterations;
    material.uniforms.uIntensity.value = intensity;
    material.uniforms.uBandWidth.value = bandWidth;

    const toVec3 = hex => {
      const h = hex.replace('#', '').trim();
      const v =
        h.length === 3
          ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
          : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      return new THREE.Vector3(v[0] / 255, v[1] / 255, v[2] / 255);
    };

    const arr = (colors || []).filter(Boolean).slice(0, MAX_COLORS).map(toVec3);
    const to = Array.from({ length: MAX_COLORS }, (_, i) => (i < arr.length ? arr[i] : new THREE.Vector3(0, 0, 0)));
    if (!colorTo.current) to.forEach((v, i) => material.uniforms.uColors.value[i].copy(v)); // the first set: at once
    colorTo.current = to; // later sets: eased in by the frame loop
    material.uniforms.uColorCount.value = arr.length;

    material.uniforms.uTransparent.value = transparent ? 1 : 0;
    if (renderer) renderer.setClearColor(0x000000, transparent ? 0 : 1);
  }, [
    rotation,
    autoRotate,
    speed,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    iterations,
    intensity,
    bandWidth,
    colors,
    transparent
  ]);

  useEffect(() => {
    const material = materialRef.current;
    const container = containerRef.current;
    if (!material || !container) return;

    const handlePointerMove = e => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      const y = -(((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1);
      pointerTargetRef.current.set(x, y);
    };

    container.addEventListener('pointermove', handlePointerMove);
    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return <div ref={containerRef} className={`color-bends-container ${className}`} style={style} />;
}
