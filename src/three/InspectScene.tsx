import { useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Vector3, type Group } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Garment, lengthOf } from './Garment';
import { isStanding, type FabricKind, type GarmentForm } from './forms';

export type InspectView = 'front' | 'back' | 'detail';

export type Hotspot = { id: string; title: string; body: string };

type InspectSceneProps = {
  form: GarmentForm;
  fabric: FabricKind;
  color: string;
  view: InspectView;
  viewNonce: number;
  turntable: boolean;
  sizeScale: number;
  hotspots: Hotspot[];
  showHotspots: boolean;
  onInteract: () => void;
};

const VIEWS: Record<InspectView, Vector3> = {
  front: new Vector3(0, 0.1, 4.2),
  back: new Vector3(0, 0.1, -4.2),
  detail: new Vector3(0.75, 0.35, 2.6),
};

/** Where each hotspot sits on the model, relative to the garment's centre. */
function anchors(form: GarmentForm): [number, number, number][] {
  if (isStanding(form)) return [[0.18, -0.08, 0.14], [-0.3, 0.12, 0.08], [0.1, -0.25, 0.14]];
  const half = lengthOf(form) / 2;
  return [
    [0.12, half - 0.55, 0.12],
    [0.42, half - 0.3, 0.08],
    [0.2, -half + 0.12, 0.1],
  ];
}

function Rig({ view, viewNonce, controls }: { view: InspectView; viewNonce: number; controls: RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((state) => state.camera);
  const moving = useRef(false);
  const goal = useRef(VIEWS.front.clone());

  useEffect(() => {
    goal.current.copy(VIEWS[view]);
    moving.current = true;
  }, [view, viewNonce]);

  useFrame((_, delta) => {
    if (!moving.current) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 5);
    camera.position.lerp(goal.current, k);
    controls.current?.target.lerp(new Vector3(0, 0, 0), k);
    controls.current?.update();
    if (camera.position.distanceTo(goal.current) < 0.01) moving.current = false;
  });

  return null;
}

function Model({ form, fabric, color, sizeScale }: Pick<InspectSceneProps, 'form' | 'fabric' | 'color' | 'sizeScale'>) {
  const group = useRef<Group>(null);
  const standing = isStanding(form);
  const scaleGoal = (standing ? 1.45 : 1) * sizeScale;

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 6);
    node.scale.setScalar(node.scale.x + (scaleGoal - node.scale.x) * k);
  });

  // Hanging pieces start at their hook (y = 0) and fall downwards; centre them on the origin.
  const y = standing ? -0.32 : lengthOf(form) / 2;
  return (
    <group ref={group} scale={scaleGoal}>
      <group position={[0, y, 0]}>
        <Garment form={form} fabric={fabric} color={color} />
      </group>
    </group>
  );
}

function Hotspots({ form, hotspots, sizeScale }: { form: GarmentForm; hotspots: Hotspot[]; sizeScale: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const points = anchors(form);
  const scale = (isStanding(form) ? 1.45 : 1) * sizeScale;
  return (
    <>
      {hotspots.slice(0, points.length).map((spot, index) => {
        const [x, y, z] = points[index];
        return (
          <Html key={spot.id} position={[x * scale, y * scale, z * scale + 0.08]} center zIndexRange={[20, 0]}>
            <div className={`hotspot${open === spot.id ? ' open' : ''}`}>
              <button
                className="hotspot-dot"
                onClick={() => setOpen(open === spot.id ? null : spot.id)}
                aria-expanded={open === spot.id}
                aria-label={spot.title}
              >
                <span>{index + 1}</span>
              </button>
              {open === spot.id && (
                <div className="hotspot-card" role="note">
                  <strong>{spot.title}</strong>
                  <p>{spot.body}</p>
                </div>
              )}
            </div>
          </Html>
        );
      })}
    </>
  );
}

export default function InspectScene(props: InspectSceneProps) {
  const { form, fabric, color, view, viewNonce, turntable, sizeScale, hotspots, showHotspots, onInteract } = props;
  const controls = useRef<OrbitControlsImpl | null>(null);
  const standing = isStanding(form);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.1, 4.2], fov: 34, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[-3, 4, 5]} intensity={1.5} />
      <directionalLight position={[4, 2, -4]} intensity={0.6} color="#f3e6d2" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 4, 3]} scale={[6, 3, 1]} color="#fff8ec" />
        <Lightformer form="rect" intensity={1.2} position={[-4, 0, 2]} rotation-y={Math.PI / 2.5} scale={[3, 5, 1]} />
        <Lightformer form="ring" intensity={1.5} position={[3, 1, -3]} scale={2} color="#e8dccb" />
      </Environment>
      <Model form={form} fabric={fabric} color={color} sizeScale={sizeScale} />
      {showHotspots && <Hotspots form={form} hotspots={hotspots} sizeScale={sizeScale} />}
      <ContactShadows position={[0, standing ? -0.48 : -(lengthOf(form) / 2) - 0.25, 0]} opacity={0.35} scale={8} blur={2.4} far={2} color="#3d342b" />
      <OrbitControls
        ref={controls}
        enablePan={false}
        minDistance={1.3}
        maxDistance={6}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.78}
        autoRotate={turntable}
        autoRotateSpeed={1.4}
        enableDamping
        dampingFactor={0.08}
        onStart={onInteract}
      />
      <Rig view={view} viewNonce={viewNonce} controls={controls} />
    </Canvas>
  );
}
