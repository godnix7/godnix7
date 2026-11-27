"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { stack } from "@/lib/data";
import { GAP, SECTIONS, STOPS, byId, others, cards, sideOf, type Card } from "./stations";

/**
 * One continuous white 3D world. Page scroll (read from `progress`, a float station index) flies the
 * camera from station to station past floating "screens" of each project.
 */
const BG = "#f6f8fb";
const NAVY = "#0f1b2d";
const AMBER = "#c2620a";
const W = 1280;
const H = 860;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Browser-window texture: chrome bar + screenshot (or a drawn card when there is no screenshot). */
function useScreenTexture(card: Card) {
  const gl = useThree((s) => s.gl);
  const { canvas, texture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  useEffect(() => {
    const ctx = canvas.getContext("2d")!;
    const draw = (img?: HTMLImageElement) => {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      roundRect(ctx, 0, 0, W, H, 34);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#eef1f6";
      ctx.fillRect(0, 0, W, 60);
      ["#d5dbe4", "#d5dbe4", "#d5dbe4"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(34 + i * 30, 30, 9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#5a6577";
      ctx.font = "500 24px ui-monospace, Consolas, monospace";
      ctx.fillText(card.host, 140, 38);
      if (img) {
        const s = Math.max(W / img.width, (H - 60) / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2, 60, img.width * s, img.height * s);
      } else if (card.lines) {
        ctx.fillStyle = "#f6f8fb";
        ctx.fillRect(0, 60, W, H - 60);
        ctx.font = "500 44px ui-monospace, Consolas, monospace";
        card.lines.forEach((l, i) => {
          ctx.fillStyle = l.startsWith("$") ? AMBER : NAVY;
          ctx.fillText(l, 70, 170 + i * 80);
        });
      } else {
        const g = ctx.createLinearGradient(0, 60, W, H);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#e8edf5");
        ctx.fillStyle = g;
        ctx.fillRect(0, 60, W, H - 60);
        ctx.fillStyle = NAVY;
        ctx.font = "700 100px system-ui, sans-serif";
        ctx.fillText(card.title, 80, 430);
        ctx.fillStyle = AMBER;
        ctx.font = "600 42px system-ui, sans-serif";
        ctx.fillText(card.kicker, 80, 510);
      }
      ctx.restore();
      ctx.strokeStyle = "#cfd6e2";
      ctx.lineWidth = 3;
      roundRect(ctx, 1.5, 1.5, W - 3, H - 3, 33);
      ctx.stroke();
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      texture.needsUpdate = true;
    };
    draw();
    if (card.shot) {
      const img = new Image();
      img.onload = () => draw(img);
      img.src = card.shot;
    }
  }, [card, canvas, texture, gl]);

  return texture;
}

/** Soft blob shadow, cheaper than real shadows and reads well on white. */
function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, "rgba(15,27,45,0.28)");
    g.addColorStop(1, "rgba(15,27,45,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
}

function Screen({ card, position, width, rotation = 0, phase = 0 }: { card: Card; position: [number, number, number]; width: number; rotation?: number; phase?: number }) {
  const tex = useScreenTexture(card);
  const shadow = useShadowTexture();
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const height = width * (H / W);

  useFrame((state, dt) => {
    const g = group.current!;
    const k = Math.min(1, dt * 6);
    g.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.7 + phase) * 0.07;
    const tiltY = rotation + (hover ? state.pointer.x * 0.12 : 0);
    const tiltX = hover ? -state.pointer.y * 0.1 : 0;
    g.rotation.y += (tiltY - g.rotation.y) * k;
    g.rotation.x += (tiltX - g.rotation.x) * k;
    const s = hover ? 1.05 : 1;
    g.scale.x += (s - g.scale.x) * k;
    g.scale.y = g.scale.x;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    setHover(false);
    document.body.style.cursor = "";
  };

  return (
    <>
      <group ref={group} position={position}>
        <mesh onPointerOver={over} onPointerOut={out} onClick={(e) => { e.stopPropagation(); window.open(card.url, "_blank", "noopener,noreferrer"); }}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[position[0], 0.02, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 1.5, width * 0.8]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

/** Floating word plate for the toolbox station. */
function Word({ text, position, amber }: { text: string; position: [number, number, number]; amber: boolean }) {
  const { tex, ratio } = useMemo(() => {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    const font = "600 56px system-ui, sans-serif";
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(text).width) + 76;
    c.height = 112;
    ctx.font = font;
    ctx.fillStyle = amber ? AMBER : "#ffffff";
    roundRect(ctx, 2, 2, c.width - 4, 108, 54);
    ctx.fill();
    ctx.strokeStyle = amber ? AMBER : "#cfd6e2";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = amber ? "#ffffff" : NAVY;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 38, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, ratio: c.width / c.height };
  }, [text, amber]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame((s) => {
    ref.current!.position.y = position[1] + Math.sin(s.clock.elapsedTime * 0.8 + position[0] * 2) * 0.09;
  });
  return (
    <sprite ref={ref} position={position} scale={[0.34 * ratio, 0.34, 1]}>
      <spriteMaterial map={tex} toneMapped={false} />
    </sprite>
  );
}

function Floor({ length }: { length: number }) {
  const path = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0.03, 8)];
    STOPS.forEach((_, i) => pts.push(new THREE.Vector3(sideOf(i) * 1.5, 0.03, -(i + 1) * GAP)));
    for (let i = STOPS.length + 1; i < SECTIONS.length; i++) pts.push(new THREE.Vector3(0, 0.03, -i * GAP));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.035, 6, false);
  }, []);
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(length * 2, Math.round(length * 2 / 1.5), "#c9d2e0", "#d9e0ea");
    g.position.z = -length / 2;
    return g;
  }, [length]);
  return (
    <>
      <primitive object={grid} />
      <mesh geometry={path}>
        <meshBasicMaterial color={AMBER} toneMapped={false} />
      </mesh>
    </>
  );
}

/** Distance markers: slim posts along the way that give a sense of speed. */
function Posts({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const h = 0.4 + ((i * 7) % 5) * 0.28;
      m.compose(new THREE.Vector3(side * (7 + ((i * 13) % 4)), h / 2, 6 - i * 3.1), new THREE.Quaternion(), new THREE.Vector3(0.07, h, 0.07));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry />
      <meshBasicMaterial color="#9aa8bd" />
    </instancedMesh>
  );
}

function Rig({ progress, snap }: { progress: React.MutableRefObject<number>; snap: boolean }) {
  const current = useRef(progress.current);
  const look = useRef(new THREE.Vector3());
  const n = SECTIONS.length;
  const { posCurve, lookCurve } = useMemo(() => {
    const pos: THREE.Vector3[] = [];
    const at: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const z = -i * GAP;
      const stop = i - 1;
      const isStop = stop >= 0 && stop < STOPS.length;
      const sway = isStop ? sideOf(stop) * 0.55 : 0;
      if (i === n - 1) {
        // finale: rise and look back over the whole journey
        pos.push(new THREE.Vector3(0, 9, z - 8));
        at.push(new THREE.Vector3(0, 0, z + 22));
      } else {
        pos.push(new THREE.Vector3(sway, 2.25, z + 7.6));
        at.push(new THREE.Vector3(sway * 0.45, 1.85, z));
      }
    }
    return { posCurve: new THREE.CatmullRomCurve3(pos, false, "centripetal"), lookCurve: new THREE.CatmullRomCurve3(at, false, "centripetal") };
  }, [n]);

  useFrame((state, dt) => {
    current.current = snap ? progress.current : current.current + (progress.current - current.current) * Math.min(1, dt * 4);
    const t = THREE.MathUtils.clamp(current.current / (n - 1), 0, 1);
    const cam = state.camera;
    posCurve.getPoint(t, cam.position);
    cam.position.x += state.pointer.x * 0.25;
    cam.position.y += state.pointer.y * 0.14;
    lookCurve.getPoint(t, look.current);
    cam.lookAt(look.current);
    const fog = state.scene.fog as THREE.Fog;
    const finale = THREE.MathUtils.smoothstep(current.current, n - 2, n - 1);
    fog.far = 20.5 + finale * 50;
    fog.near = 9 + finale * 10;
  });
  return null;
}

function Content() {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const fit = Math.min(1, aspect / 1.6); // keep screens inside narrower windows
  const length = SECTIONS.length * GAP + 20;
  const moreZ = -(STOPS.length + 1) * GAP;
  const toolZ = -(STOPS.length + 2) * GAP;
  const words = stack.flatMap((s) => s.items);
  const hero = cards.filter((c) => c.shot).slice(0, 5);
  const heroSpots: [number, number, number, number][] = [
    [2.25, 2.35, -0.8, 2.9], [3.7, 3.85, -3.2, 2.3], [3.5, 1.0, -1.4, 1.9], [1.1, 4.05, -4.4, 2.2], [4.9, 2.4, -5.6, 2.4],
  ];
  return (
    <>
      <Floor length={length} />
      <Posts count={Math.round(length / 3.1)} />

      {hero.map((c, i) => (
        <Screen key={`h-${c.id}`} card={c} position={[heroSpots[i][0] * fit, heroSpots[i][1], heroSpots[i][2]]} width={heroSpots[i][3] * fit} rotation={-0.32} phase={i * 1.7} />
      ))}

      {STOPS.map((id, i) => (
        <Screen key={id} card={byId(id)} position={[sideOf(i) * 2.35 * fit, 2.05, -(i + 1) * GAP]} width={4.5 * fit} rotation={-sideOf(i) * 0.2} phase={i} />
      ))}

      {others.map((c, i) => (
        <Screen key={c.id} card={c} position={[(1.5 + (i % 2) * 2.45) * fit, 3.5 - Math.floor(i / 2) * 1.55, moreZ - (i % 2) * 0.7]} width={2.2 * fit} rotation={-0.18} phase={i * 1.3} />
      ))}

      {words.map((w, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return <Word key={w} text={w} amber={i % 5 === 0} position={[(0.9 + col * 1.55 + (row % 2) * 0.3) * fit, 4.1 - row * 0.52, toolZ - (col % 2) * 0.8]} />;
      })}
    </>
  );
}

export default function World({ progress, snap = false }: { progress: React.MutableRefObject<number>; snap?: boolean }) {
  return (
    <Canvas flat dpr={[1, 1.5]} camera={{ fov: 42, near: 0.1, far: 200, position: [0, 2.25, 7.6] }}>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 9, 20.5]} />
      <Rig progress={progress} snap={snap} />
      <Content />
    </Canvas>
  );
}
