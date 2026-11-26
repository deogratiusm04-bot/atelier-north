import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Object3D, Quaternion, Vector3, type AmbientLight, type DirectionalLight, type Group, type SpotLight } from 'three';
import type { Product } from '../types';
import { Garment } from './Garment';
import { isStanding, specFor } from './forms';

export const SPACING = 1.32;
const FOV_TAN = Math.tan((32 / 2) * Math.PI / 180);
const LOOK_Y = 0.42;

/** Camera distance that fits roughly two pieces on a phone and more on wide screens. */
export function cameraDistance(aspect: number) {
  return Math.max(9.2, 3.4 / (2 * FOV_TAN * aspect));
}
const RAIL_Y = 1.15;
const FLOOR = -1.72;
const PLINTH_H = 0.52;
const CALM = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type DragState = {
  active: boolean;
  moved: boolean;
  startX: number;
  startOffset: number;
  lastX: number;
  lastT: number;
  velocity: number;
};

export type AtelierRailProps = {
  items: Product[];
  active: number;
  spotlight: boolean;
  running: boolean;
  colorOf: (product: Product) => string;
  onActive: (index: number) => void;
  onInspect: (index: number) => void;
};

const metal = { color: '#2b2a27', metalness: 0.75, roughness: 0.35 };

function Bar({ from, to, radius = 0.02 }: { from: [number, number, number]; to: [number, number, number]; radius?: number }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const direction = b.clone().sub(a);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
    return { position: a.add(b).multiplyScalar(0.5), quaternion: q, length: direction.length() };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 14]} />
      <meshStandardMaterial {...metal} />
    </mesh>
  );
}

function Rack({ count }: { count: number }) {
  const left = -0.95;
  const right = (count - 1) * SPACING + 0.95;
  const ends = [left, right];
  return (
    <group>
      <Bar from={[left - 0.12, RAIL_Y, 0]} to={[right + 0.12, RAIL_Y, 0]} radius={0.022} />
      {ends.map((x) => {
        const outward = x === left ? -1 : 1;
        const footX = x + outward * 0.18;
        return (
          <group key={x}>
            <Bar from={[x, RAIL_Y + 0.02, 0]} to={[footX, FLOOR, 0.34]} radius={0.017} />
            <Bar from={[x, RAIL_Y + 0.02, 0]} to={[footX, FLOOR, -0.34]} radius={0.017} />
            <Bar from={[footX, FLOOR + 0.01, 0.4]} to={[footX, FLOOR + 0.01, -0.4]} radius={0.017} />
            <mesh position={[x + outward * 0.14, RAIL_Y, 0]}>
              <sphereGeometry args={[0.04, 18, 12]} />
              <meshStandardMaterial color="#b59a6b" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

type PieceProps = {
  product: Product;
  index: number;
  color: string;
  offset: MutableRefObject<number>;
  railVelocity: MutableRefObject<number>;
  onSelect: (index: number, event: ThreeEvent<MouseEvent>) => void;
};

function Piece({ product, index, color, offset, railVelocity, onSelect }: PieceProps) {
  const { form, fabric } = specFor(product);
  const standing = isStanding(form);
  const group = useRef<Group>(null);
  const swing = useRef({ angle: 0, velocity: 0 });
  const hover = useRef(0);
  const hovered = useRef(false);
  const glow = useRef(0);

  useFrame((state, delta) => {
    const node = group.current;
    if (!node) return;
    const dt = Math.min(delta, 0.25);
    const d = index - offset.current;
    const distance = Math.abs(d);
    const focus = Math.max(0, 1 - distance);
    hover.current += ((hovered.current ? 1 : 0) - hover.current) * (1 - Math.exp(-dt * 10));
    glow.current = Math.max(focus, hover.current);

    // Garments trail the rail: a damped spring driven by how fast the rail is moving.
    const s = swing.current;
    const drive = CALM ? 0 : Math.max(-0.16, Math.min(0.16, railVelocity.current * 0.035));
    const stiffness = standing ? 160 : 30 + (index % 3) * 4;
    // Fixed sub-steps keep the spring stable on slow frames.
    const steps = Math.min(Math.ceil(dt / (1 / 120)), 30);
    const h = dt / steps;
    for (let i = 0; i < steps; i += 1) {
      s.velocity += (-(s.angle - drive) * stiffness - s.velocity * (standing ? 22 : 3.6)) * h;
      s.angle += s.velocity * h;
    }

    const t = state.clock.elapsedTime;
    const idle = standing || CALM ? 0 : Math.sin(t * 0.7 + index * 1.3) * 0.012;
    const sway = CALM ? 0 : Math.sin(t * 0.55) * 0.22;
    node.rotation.z = standing ? 0 : s.angle + idle;
    node.rotation.y = -Math.max(-3, Math.min(3, d)) * (standing ? 0.2 : 0.3) + focus * sway + (standing ? 0.35 : 0);
    node.position.z = -Math.min(distance, 3) * 0.2 + focus * 0.55;
    const baseY = standing ? FLOOR + PLINTH_H : RAIL_Y - 0.02;
    node.position.y = baseY + hover.current * (standing ? 0.05 : 0.035) * (1 - focus * 0.5);
    const scale = 1 + focus * 0.05;
    node.scale.setScalar(scale);
  });

  return (
    <group position={[index * SPACING, 0, 0]}>
      {standing && (
        <mesh position={[0, FLOOR + PLINTH_H / 2, 0]} receiveShadow>
          <cylinderGeometry args={[0.42, 0.45, PLINTH_H, 48]} />
          <meshStandardMaterial color="#e7e1d6" roughness={0.9} />
        </mesh>
      )}
      <group
        ref={group}
        onClick={(event) => onSelect(index, event)}
        onPointerOver={(event) => {
          event.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = '';
        }}
      >
        <Garment form={form} fabric={fabric} color={color} glow={glow} />
      </group>
    </group>
  );
}

function Lights({ spotlight }: { spotlight: boolean }) {
  const ambient = useRef<AmbientLight>(null);
  const key = useRef<DirectionalLight>(null);
  const spot = useRef<SpotLight>(null);
  const scene = useThree((state) => state.scene);
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(0, -0.3, 0.55);
    return object;
  }, []);

  useEffect(() => {
    scene.add(target);
    return () => {
      scene.remove(target);
    };
  }, [scene, target]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * 4);
    if (ambient.current) ambient.current.intensity += ((spotlight ? 0.08 : 0.55) - ambient.current.intensity) * k;
    if (key.current) key.current.intensity += ((spotlight ? 0.15 : 1.6) - key.current.intensity) * k;
    if (spot.current) spot.current.intensity += ((spotlight ? 7 : 0) - spot.current.intensity) * k;
    scene.environmentIntensity += ((spotlight ? 0.18 : 0.9) - scene.environmentIntensity) * k;
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={0.55} />
      <directionalLight ref={key} position={[-3, 5, 5]} intensity={1.6} />
      <spotLight ref={spot} position={[0, 4.6, 3.4]} angle={0.3} penumbra={0.75} decay={0} intensity={0} target={target} />
    </>
  );
}

function Scene({ items, active, spotlight, colorOf, onActive, onInspect, drag, offset }: AtelierRailProps & { drag: MutableRefObject<DragState>; offset: MutableRefObject<number> }) {
  const rail = useRef<Group>(null);
  const railVelocity = useRef(0);
  const last = useRef(offset.current);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const aspect = size.width / size.height;
    camera.position.set(0, LOOK_Y + 0.08, cameraDistance(aspect));
    camera.lookAt(0, LOOK_Y, 0);
  }, [camera, size]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.25);
    if (!drag.current.active) {
      offset.current += (active - offset.current) * (1 - Math.exp(-dt * 5.5));
    }
    railVelocity.current = (offset.current - last.current) / Math.max(dt, 1e-3);
    last.current = offset.current;
    if (rail.current) rail.current.position.x = -offset.current * SPACING;
  });

  const select = (index: number, event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > 6 || drag.current.moved) return;
    if (index === active) onInspect(index);
    else onActive(index);
  };

  return (
    <>
      <Lights spotlight={spotlight} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[8, 3, 1]} color="#fff7ea" />
        <Lightformer form="rect" intensity={1.1} position={[-5, 1, 2]} rotation-y={Math.PI / 2.5} scale={[4, 4, 1]} color="#f1ebe2" />
        <Lightformer form="rect" intensity={0.8} position={[5, 1, -2]} rotation-y={-Math.PI / 2.5} scale={[4, 4, 1]} color="#dcd6cc" />
      </Environment>
      <group ref={rail}>
        <Rack count={items.length} />
        {items.map((product, index) => (
          <Piece
            key={product.id}
            product={product}
            index={index}
            color={colorOf(product)}
            offset={offset}
            railVelocity={railVelocity}
            onSelect={select}
          />
        ))}
      </group>
      <ContactShadows position={[0, FLOOR, 0]} opacity={spotlight ? 0.55 : 0.32} scale={24} blur={2.8} far={3.4} resolution={512} color="#3d342b" />
    </>
  );
}

export default function AtelierRail(props: AtelierRailProps) {
  const { items, active, onActive, running } = props;
  const offset = useRef(active - 1.6);
  const drag = useRef<DragState>({ active: false, moved: false, startX: 0, startOffset: 0, lastX: 0, lastT: 0, velocity: 0 });
  const wrapper = useRef<HTMLDivElement>(null);

  // Keep the rail inside the new range when the filter shrinks the list.
  useEffect(() => {
    offset.current = Math.min(offset.current, Math.max(items.length - 1, 0));
  }, [items.length]);

  const unitsToPixels = () => {
    const el = wrapper.current;
    if (!el) return 120;
    // Matches the camera framing in <Scene>: visible width at z = 0.
    const aspect = el.clientWidth / el.clientHeight;
    const visibleWidth = 2 * FOV_TAN * cameraDistance(aspect) * aspect;
    return (el.clientWidth / visibleWidth) * SPACING;
  };

  return (
    <div
      ref={wrapper}
      className="rail-canvas"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        drag.current = { active: true, moved: false, startX: event.clientX, startOffset: offset.current, lastX: event.clientX, lastT: performance.now(), velocity: 0 };
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state.active) return;
        const dx = event.clientX - state.startX;
        if (!state.moved && Math.abs(dx) > 6) {
          state.moved = true;
          (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
        }
        if (!state.moved) return;
        const now = performance.now();
        const step = unitsToPixels();
        const max = items.length - 1;
        let next = state.startOffset - dx / step;
        // Rubber-band past either end.
        if (next < 0) next = next * 0.35;
        if (next > max) next = max + (next - max) * 0.35;
        offset.current = next;
        const dt = Math.max(now - state.lastT, 1);
        state.velocity = state.velocity * 0.6 + (-(event.clientX - state.lastX) / step / dt) * 1000 * 0.4;
        state.lastX = event.clientX;
        state.lastT = now;
      }}
      onPointerUp={() => {
        const state = drag.current;
        if (state.active && state.moved) {
          const projected = offset.current + state.velocity * 0.18;
          const target = Math.max(0, Math.min(items.length - 1, Math.round(projected)));
          onActive(target);
        }
        state.active = false;
        // Let the click handler on the garment see that this was a drag, then reset.
        window.setTimeout(() => { state.moved = false; }, 0);
      }}
      onPointerCancel={() => { drag.current.active = false; drag.current.moved = false; }}
    >
      <Canvas
        dpr={[1, 1.8]}
        camera={{ position: [0, LOOK_Y + 0.08, 9.2], fov: 32, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={running ? 'always' : 'never'}
        aria-hidden="true"
      >
        <Scene {...props} drag={drag} offset={offset} />
      </Canvas>
    </div>
  );
}
