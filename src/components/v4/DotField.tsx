"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Radial phase-field dot lattice (inspired by ThreeUI's "Tideform", rebuilt for a light theme).
 * - navy dots on white; an amber crest travels outward from the focus point
 * - the pointer "warms" nearby dots (they swell and turn amber)
 * - clicks send out ignition rings
 * Pauses offscreen / in hidden tabs; renders a single still frame for prefers-reduced-motion.
 */
const vert = /* glsl */ `
  uniform float uTime, uDpr;
  uniform vec2 uFocus, uPointer;
  uniform float uPointerOn;
  uniform vec3 uClicks[4];        // xy = origin (px), z = start time (s, <0 = unused)
  attribute float aSeed;
  varying float vHeat, vBase;
  void main() {
    vec2 p = position.xy;
    float r = distance(p, uFocus);
    // travelling crest: a narrow band that moves outward and repeats
    float phase = fract(r / 520.0 - uTime * 0.11);
    float crest = smoothstep(0.86, 1.0, phase) * (1.0 - smoothstep(0.98, 1.0, phase)) * 2.2;
    crest *= smoothstep(1500.0, 200.0, r);
    // gentle standing ripple
    float swell = 0.5 + 0.5 * sin(r * 0.022 - uTime * 1.4 + aSeed * 0.6);
    // pointer warmth
    float d = distance(p, uPointer);
    float warm = uPointerOn * exp(-d * d / (2.0 * 130.0 * 130.0));
    // click rings
    float ring = 0.0;
    for (int i = 0; i < 4; i++) {
      float t = uTime - uClicks[i].z;
      if (uClicks[i].z >= 0.0 && t < 3.5) {
        float rr = distance(p, uClicks[i].xy);
        float front = t * 420.0;
        ring += exp(-pow((rr - front) / 26.0, 2.0)) * (1.0 - t / 3.5);
      }
    }
    float heat = clamp(crest + warm * 1.1 + ring, 0.0, 1.0);
    // push dots slightly away from the pointer
    vec2 away = normalize(p - uPointer + 0.0001) * warm * 10.0;
    vec4 mv = modelViewMatrix * vec4(p + away, 0.0, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.6 + swell * 0.9 + heat * 4.2) * uDpr;
    vHeat = heat;
    vBase = 0.28 + swell * 0.22;
  }`;

const frag = /* glsl */ `
  uniform vec3 uInk, uAmber;
  varying float vHeat, vBase;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.32, d);
    vec3 c = mix(uInk, uAmber, smoothstep(0.08, 0.7, vHeat));
    gl_FragColor = vec4(c, edge * (vBase + vHeat * 0.75));
  }`;

export default function DotField({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
    const clicks = Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, -1));
    const uniforms = {
      uTime: { value: 0 },
      uDpr: { value: dpr },
      uFocus: { value: new THREE.Vector2() },
      uPointer: { value: new THREE.Vector2(-9999, -9999) },
      uPointerOn: { value: 0 },
      uClicks: { value: clicks },
      uInk: { value: new THREE.Color("#0f1b2d") },
      uAmber: { value: new THREE.Color("#c2620a") },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false });
    let points: THREE.Points | null = null;
    let w = 0, h = 0;

    const build = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.left = 0; camera.right = w; camera.top = 0; camera.bottom = h;
      camera.updateProjectionMatrix();
      const gap = w < 700 ? 20 : 17;
      const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
      const pos = new Float32Array(cols * rows * 3);
      const seed = new Float32Array(cols * rows);
      let k = 0;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          pos[k * 3] = x * gap + (y % 2 ? gap / 2 : 0);
          pos[k * 3 + 1] = y * gap;
          seed[k] = Math.random();
          k++;
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      if (points) {
        points.geometry.dispose();
        scene.remove(points);
      }
      points = new THREE.Points(geo, material);
      points.frustumCulled = false;
      scene.add(points);
      // focus: right of centre on desktop (headline sits left), centred on mobile
      uniforms.uFocus.value.set(w < 900 ? w * 0.5 : w * 0.68, h * 0.48);
    };
    build();

    let clickIdx = 0;
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e);
      const inside = x >= 0 && y >= 0 && x <= w && y <= h;
      uniforms.uPointer.value.set(x, y);
      targetOn = inside ? 1 : 0;
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (x < 0 || y < 0 || x > w || y > h) return;
      clicks[clickIdx % 4].set(x, y, uniforms.uTime.value);
      clickIdx++;
    };
    let targetOn = 0;
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    const ro = new ResizeObserver(() => build());
    ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
    io.observe(el);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      uniforms.uTime.value += dt;
      uniforms.uPointerOn.value += (targetOn - uniforms.uPointerOn.value) * Math.min(1, dt * 6);
      renderer.render(scene, camera);
    };
    if (reduced) {
      uniforms.uTime.value = 3.2;
      renderer.render(scene, camera);
    } else raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      ro.disconnect();
      io.disconnect();
      points?.geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} aria-hidden />;
}
