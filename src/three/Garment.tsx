import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import { fabricBump } from './fabric';
import { fabricFinish, type FabricKind, type GarmentForm } from './forms';
import { mirror, pillow, roundedRect, type V2 } from './geometry';

type Part = {
  geometry: BufferGeometry;
  material: 'fabric' | 'trim' | 'hardware' | 'wood' | 'stitch' | 'sole';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
};

const shared = new Map<string, BufferGeometry>();
function once<T extends BufferGeometry>(key: string, make: () => T): T {
  let geometry = shared.get(key) as T | undefined;
  if (!geometry) {
    geometry = make();
    shared.set(key, geometry);
  }
  return geometry;
}

const button = () => once('button', () => new CylinderGeometry(0.022, 0.022, 0.012, 16).rotateX(Math.PI / 2));
const rivet = () => once('rivet', () => new SphereGeometry(0.012, 10, 8));

function sleeve(key: string, length: number, top: number, cuff: number, thickness = 0.045) {
  const right: V2[] = [[0, 0.02], [top, 0], [(top + cuff) / 2 + 0.004, -length * 0.55], [cuff, -length], [0, -length - 0.01]];
  return pillow(`sleeve-${key}`, mirror(right), { thickness, edge: 0.06, drape: 0.008, drapeFrequency: 30 });
}

function strip(key: string, width: number, height: number, thickness: number) {
  return pillow(`strip-${key}`, roundedRect(width, height, Math.min(height / 2, 0.02), 3), { thickness, edge: 0.02, resolution: 0.018 });
}

/* ---------- Hangers ---------- */

function hangerParts(kind: 'wide' | 'narrow' | 'clip'): Part[] {
  const hook = once('hook', () => new TorusGeometry(0.055, 0.008, 8, 28, Math.PI * 1.35).rotateZ(-Math.PI * 0.18));
  const neck = once('hanger-neck', () => new CylinderGeometry(0.008, 0.008, 0.08, 8));
  const parts: Part[] = [
    { geometry: hook, material: 'hardware', position: [0, -0.02, 0] },
    { geometry: neck, material: 'hardware', position: [0, -0.11, 0] },
  ];
  if (kind === 'clip') {
    const bar = once('clip-bar', () => new CylinderGeometry(0.018, 0.018, 0.7, 12).rotateZ(Math.PI / 2));
    const clip = once('clip', () => new ExtrudeGeometry(new Shape(roundedRect(0.07, 0.09, 0.01).map(([x, y]) => new Vector2(x, y))), { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025));
    parts.push({ geometry: bar, material: 'wood', position: [0, -0.16, 0] });
    parts.push({ geometry: clip, material: 'hardware', position: [-0.25, -0.2, 0.01] });
    parts.push({ geometry: clip, material: 'hardware', position: [0.25, -0.2, 0.01] });
    return parts;
  }
  const half = kind === 'wide' ? 0.43 : 0.3;
  const bar = once(`hanger-bar-${kind}`, () =>
    new TubeGeometry(new QuadraticBezierCurve3(new Vector3(-half, -0.3, 0), new Vector3(0, -0.1, 0), new Vector3(half, -0.3, 0)), 32, 0.02, 10, false),
  );
  parts.push({ geometry: bar, material: 'wood' });
  return parts;
}

/* ---------- Apparel ---------- */

function topParts(form: GarmentForm): Part[] {
  if (form === 'tank') {
    const body = pillow('tank', mirror([[0, -0.14], [0.08, 0], [0.15, 0], [0.18, -0.15], [0.31, -0.3], [0.33, -0.84], [0.31, -0.88], [0, -0.88]]), { thickness: 0.05, drape: 0.01, drapeFrequency: 26 });
    const rib = strip('tank-hem', 0.64, 0.06, 0.054);
    return [
      ...hangerParts('narrow'),
      { geometry: body, material: 'fabric', position: [0, -0.2, 0] },
      { geometry: rib, material: 'trim', position: [0, -1.04, 0] },
    ];
  }

  const isShirt = form === 'shirt';
  const isPolo = form === 'polo';
  const length = isShirt ? 1.04 : isPolo ? 0.9 : 0.96;
  const hem: V2[] = isShirt
    ? [[0.4, -0.98], [0.26, -1.06], [0, -length - 0.06]]
    : [[0.39, -length], [0, -length]];
  const body = pillow(`top-${form}`, mirror([[0, -0.08], [0.12, 0], [0.4, -0.07], [0.42, -0.3], [0.41, -length + 0.06], ...hem]), {
    thickness: isShirt ? 0.05 : 0.07,
    drape: isShirt ? 0.018 : 0.012,
    drapeFrequency: isShirt ? 14 : 20,
    seed: length,
  });
  const sleeveLength = isPolo ? 0.32 : 0.86;
  const sl = sleeve(form, sleeveLength, 0.12, isPolo ? 0.1 : 0.075, isShirt ? 0.035 : 0.045);
  const angle = isPolo ? 0.75 : 0.11;
  const parts: Part[] = [
    ...hangerParts('wide'),
    { geometry: body, material: 'fabric', position: [0, -0.2, 0] },
    { geometry: sl, material: 'fabric', position: [0.39, -0.27, 0.005], rotation: [0, 0, angle] },
    { geometry: sl, material: 'fabric', position: [-0.39, -0.27, 0.005], rotation: [0, 0, -angle] },
  ];

  if (form === 'sweater') {
    parts.push({ geometry: strip('sweater-hem', 0.78, 0.08, 0.075), material: 'trim', position: [0, -0.2 - length + 0.04, 0] });
    parts.push({ geometry: strip('sweater-neck', 0.26, 0.04, 0.075), material: 'trim', position: [0, -0.22, 0.004] });
  }

  if (isShirt || isPolo) {
    const collar = pillow(`collar-${form}`, [[0.02, 0.01], [0.15, 0.01], [0.16, -0.05], [0.07, -0.15], [0.02, -0.07]], { thickness: 0.02, edge: 0.03, resolution: 0.012 });
    parts.push({ geometry: collar, material: 'trim', position: [0, -0.2, 0.055] });
    parts.push({ geometry: collar, material: 'trim', position: [0, -0.2, 0.055], scale: [-1, 1, 1] });
    const buttonCount = isShirt ? 7 : 3;
    for (let i = 0; i < buttonCount; i += 1) {
      parts.push({ geometry: button(), material: 'hardware', position: [0, -0.42 - i * 0.11, 0.06] });
    }
    parts.push({ geometry: strip(`placket-${form}`, 0.06, isShirt ? 0.9 : 0.34, 0.056), material: 'trim', position: [0, isShirt ? -0.78 : -0.48, 0] });
  }
  return parts;
}

function outerwearParts(form: GarmentForm): Part[] {
  const length = form === 'coat' ? 1.72 : form === 'trench' ? 1.62 : 1.2;
  const body = pillow(`outer-${form}`, mirror([[0, -0.02], [0.14, 0], [0.43, -0.08], [0.44, -0.34], [0.42 + length * 0.04, -length + 0.06], [0.4 + length * 0.04, -length], [0, -length]]), {
    thickness: 0.085,
    drape: 0.02,
    drapeFrequency: 11,
    seed: length * 3,
  });
  const sl = sleeve(form, form === 'blazer' ? 0.9 : 0.96, 0.125, 0.09, 0.05);
  const lapelRight: V2[] = [[0.01, -0.02], [0.13, 0], [0.22, -0.24], [0.16, -0.3], [0.04, -0.62], [0, -0.58]];
  const lapel = pillow(`lapel-${form}`, lapelRight, { thickness: 0.022, edge: 0.04, resolution: 0.014 });
  const parts: Part[] = [
    ...hangerParts('wide'),
    { geometry: body, material: 'fabric', position: [0, -0.2, 0] },
    { geometry: sl, material: 'fabric', position: [0.42, -0.28, 0.01], rotation: [0, 0, 0.08] },
    { geometry: sl, material: 'fabric', position: [-0.42, -0.28, 0.01], rotation: [0, 0, -0.08] },
    { geometry: lapel, material: 'trim', position: [0, -0.2, 0.085] },
    { geometry: lapel, material: 'trim', position: [0, -0.2, 0.085], scale: [-1, 1, 1] },
  ];

  const flap = strip(`pocket-${form}`, 0.2, 0.05, 0.02);
  const pocketY = -0.2 - length * 0.6;
  parts.push({ geometry: flap, material: 'trim', position: [0.26, pocketY, 0.085] });
  parts.push({ geometry: flap, material: 'trim', position: [-0.26, pocketY, 0.085] });

  if (form === 'trench') {
    parts.push({ geometry: strip('trench-belt', 1.02, 0.07, 0.1), material: 'trim', position: [0, -0.2 - length * 0.44, 0] });
    parts.push({ geometry: once('buckle', () => new TorusGeometry(0.04, 0.008, 8, 4).rotateZ(Math.PI / 4)), material: 'hardware', position: [0.12, -0.2 - length * 0.44, 0.11] });
    for (let i = 0; i < 3; i += 1) {
      for (const x of [-0.13, 0.13]) parts.push({ geometry: button(), material: 'hardware', position: [x, -0.95 - i * 0.14, 0.09] });
    }
    parts.push({ geometry: strip('epaulette', 0.18, 0.04, 0.02), material: 'trim', position: [0.32, -0.25, 0.08], rotation: [0, 0, -0.25] });
    parts.push({ geometry: strip('epaulette', 0.18, 0.04, 0.02), material: 'trim', position: [-0.32, -0.25, 0.08], rotation: [0, 0, 0.25] });
  } else {
    const buttons = form === 'coat' ? 3 : 1;
    for (let i = 0; i < buttons; i += 1) parts.push({ geometry: button(), material: 'hardware', position: [0.06, -0.92 - i * 0.2, 0.09] });
  }
  return parts;
}

function bottomParts(form: GarmentForm): Part[] {
  if (form === 'skirt') {
    const body = pillow('skirt', mirror([[0, 0], [0.26, 0], [0.28, -0.1], [0.38, -0.96], [0.36, -1], [0, -1]]), { thickness: 0.06, drape: 0.02, drapeFrequency: 16 });
    return [
      ...hangerParts('clip'),
      { geometry: body, material: 'fabric', position: [0, -0.2, 0] },
      { geometry: strip('skirt-band', 0.54, 0.06, 0.064), material: 'trim', position: [0, -0.23, 0] },
    ];
  }

  const denim = form === 'jeans';
  const hem = denim ? 0.33 : 0.42;
  const right: V2[] = [[0, 0], [0.33, 0], [0.35, -0.2], [hem, -1.38], [hem - 0.02, -1.42], [0.07, -1.42], [0.02, -0.42], [0, -0.42]];
  const body = pillow(`bottom-${form}`, mirror(right), { thickness: 0.06, drape: denim ? 0.006 : 0.016, drapeFrequency: 18 });
  const parts: Part[] = [
    ...hangerParts('clip'),
    { geometry: body, material: 'fabric', position: [0, -0.2, 0] },
    { geometry: strip(`band-${form}`, 0.68, 0.07, 0.064), material: 'trim', position: [0, -0.235, 0] },
    { geometry: button(), material: 'hardware', position: [0, -0.235, 0.07] },
  ];
  if (denim) {
    const pocket = pillow('jean-pocket', [[0.08, -0.05], [0.28, -0.05], [0.3, -0.24], [0.2, -0.3], [0.1, -0.24]], { thickness: 0.062, edge: 0.02, resolution: 0.014 });
    parts.push({ geometry: pocket, material: 'trim', position: [0, -0.2, 0.001] });
    parts.push({ geometry: pocket, material: 'trim', position: [0, -0.2, 0.001], scale: [-1, 1, 1] });
    for (const x of [-0.26, 0.26]) parts.push({ geometry: rivet(), material: 'hardware', position: [x, -0.3, 0.065] });
  } else {
    const crease = strip('crease', 0.008, 1.0, 0.062);
    parts.push({ geometry: crease, material: 'trim', position: [0.22, -1.05, 0.001], rotation: [0, 0, -0.02] });
    parts.push({ geometry: crease, material: 'trim', position: [-0.22, -1.05, 0.001], rotation: [0, 0, 0.02] });
  }
  return parts;
}

/* ---------- Standing pieces (they sit at y = 0 on a plinth) ---------- */

function shoeProfile(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.02, 0.0);
  shape.lineTo(0.62, 0.0);
  shape.quadraticCurveTo(0.74, 0.01, 0.73, 0.08);
  shape.quadraticCurveTo(0.7, 0.15, 0.5, 0.17);
  shape.lineTo(0.3, 0.2);
  shape.quadraticCurveTo(0.18, 0.15, 0.05, 0.2);
  shape.lineTo(-0.04, 0.2);
  shape.quadraticCurveTo(-0.06, 0.08, -0.02, 0);
  return shape;
}

function standingParts(form: GarmentForm): Part[] {
  if (form === 'loafer' || form === 'sandal') {
    const sole = once('sole', () => {
      const shape = new Shape();
      shape.moveTo(-0.03, -0.11);
      shape.quadraticCurveTo(0.35, -0.14, 0.66, -0.09);
      shape.quadraticCurveTo(0.8, 0, 0.66, 0.09);
      shape.quadraticCurveTo(0.35, 0.13, -0.03, 0.1);
      shape.quadraticCurveTo(-0.12, 0, -0.03, -0.11);
      return new ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 18 }).rotateX(-Math.PI / 2);
    });
    const parts: Part[] = [];
    for (const [x, turn] of [[-0.19, 0.38], [0.19, 0.18]] as const) {
      const base: [number, number, number] = [x, 0, 0.05 * (x > 0 ? 1 : -1)];
      parts.push({ geometry: sole, material: 'sole', position: base, rotation: [0, -Math.PI / 2 + turn, 0] });
      if (form === 'loafer') {
        const upper = once('loafer-upper', () =>
          new ExtrudeGeometry(shoeProfile(), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 5, curveSegments: 20 }).translate(0, 0.03, -0.1),
        );
        parts.push({ geometry: upper, material: 'fabric', position: [base[0], 0.035, base[2]], rotation: [0, -Math.PI / 2 + turn, 0] });
        parts.push({ geometry: strip('loafer-strap', 0.16, 0.03, 0.012), material: 'trim', position: [base[0] + Math.sin(turn) * 0.04, 0.21, base[2] + 0.38 * Math.cos(turn)], rotation: [-1.2, turn, 0] });
      } else {
        const strap = once('sandal-strap', () => new TorusGeometry(0.11, 0.018, 8, 24, Math.PI).scale(1, 0.8, 1.6));
        parts.push({ geometry: strap, material: 'fabric', position: [base[0] + Math.sin(turn) * 0.22, 0.05, base[2] + Math.cos(turn) * 0.22], rotation: [0, turn, 0] });
        parts.push({ geometry: strap, material: 'fabric', position: [base[0] + Math.sin(turn) * 0.46, 0.05, base[2] + Math.cos(turn) * 0.46], rotation: [0, turn, 0], scale: [0.85, 0.7, 1] });
      }
    }
    return parts;
  }

  if (form === 'bag') {
    const body = pillow('bag-body', roundedRect(0.62, 0.44, 0.08, 6), { thickness: 0.09, edge: 0.1, drape: 0.004, drapeFrequency: 12 });
    const flap = pillow('bag-flap', [[-0.3, 0.2], [0.3, 0.2], [0.3, 0.02], [0.12, -0.08], [-0.12, -0.08], [-0.3, 0.02]], { thickness: 0.02, edge: 0.04, resolution: 0.015 });
    const strap = once('bag-strap', () =>
      new TubeGeometry(new CatmullRomCurve3([new Vector3(-0.29, 0.15, 0), new Vector3(-0.36, 0.6, -0.02), new Vector3(0, 0.88, -0.04), new Vector3(0.36, 0.6, -0.02), new Vector3(0.29, 0.15, 0)]), 48, 0.018, 8, false).scale(1, 1, 0.5),
    );
    return [
      { geometry: body, material: 'fabric', position: [0, 0.24, 0] },
      { geometry: flap, material: 'trim', position: [0, 0.26, 0.085] },
      { geometry: strap, material: 'fabric', position: [0, 0.24, 0] },
      { geometry: once('clasp', () => new CylinderGeometry(0.03, 0.03, 0.02, 20).rotateX(Math.PI / 2)), material: 'hardware', position: [0, 0.2, 0.11] },
    ];
  }

  if (form === 'beanie') {
    const crown = once('beanie-crown', () => new SphereGeometry(0.3, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 0.92));
    const cuff = once('beanie-cuff', () => new CylinderGeometry(0.31, 0.315, 0.16, 40, 1, true).scale(1, 1, 0.93));
    return [
      { geometry: crown, material: 'fabric', position: [0, 0.16, 0] },
      { geometry: cuff, material: 'trim', position: [0, 0.08, 0] },
    ];
  }

  // Belt, coiled on itself and tilted towards the viewer.
  const band = once('belt-band', () => new CylinderGeometry(0.24, 0.24, 0.07, 48, 1, true));
  const inner = once('belt-inner', () => new CylinderGeometry(0.2, 0.2, 0.07, 48, 1, true));
  const buckle = once('belt-buckle', () => new TorusGeometry(0.06, 0.012, 8, 4).rotateZ(Math.PI / 4).scale(1.3, 1, 1));
  return [
    { geometry: band, material: 'fabric', position: [0, 0.2, 0], rotation: [1.05, 0, 0] },
    { geometry: inner, material: 'fabric', position: [0, 0.2, 0], rotation: [1.05, 0, 0] },
    { geometry: buckle, material: 'hardware', position: [0, 0.38, 0.13], rotation: [0.5, 0, 0] },
  ];
}

export function partsFor(form: GarmentForm): Part[] {
  switch (form) {
    case 'coat':
    case 'trench':
    case 'blazer':
      return outerwearParts(form);
    case 'sweater':
    case 'tank':
    case 'shirt':
    case 'polo':
      return topParts(form);
    case 'trouser':
    case 'jeans':
    case 'skirt':
      return bottomParts(form);
    default:
      return standingParts(form);
  }
}

/** Approximate vertical extent of a hanging piece, used to place inspection hotspots. */
export function lengthOf(form: GarmentForm) {
  switch (form) {
    case 'coat': return 1.92;
    case 'trench': return 1.82;
    case 'blazer': return 1.4;
    case 'shirt': return 1.3;
    case 'tank': return 1.08;
    case 'polo': return 1.1;
    case 'sweater': return 1.16;
    case 'trouser':
    case 'jeans': return 1.62;
    case 'skirt': return 1.2;
    default: return 0.5;
  }
}

/* ---------- Component ---------- */

const hardwareMaterial = new MeshStandardMaterial({ color: '#b59a6b', metalness: 0.85, roughness: 0.32 });
const woodMaterial = new MeshStandardMaterial({ color: '#a27b55', roughness: 0.55, metalness: 0 });
const soleMaterial = new MeshStandardMaterial({ color: '#3a332d', roughness: 0.7 });

type GarmentProps = {
  form: GarmentForm;
  fabric: FabricKind;
  color: string;
  /** 0..1 (or a ref read every frame), brightens the piece slightly for hover and selection. */
  glow?: number | { current: number };
};

export function Garment({ form, fabric, color, glow = 0 }: GarmentProps) {
  const parts = useMemo(() => partsFor(form), [form]);
  const finish = fabricFinish[fabric];
  const { fabricMaterial, trimMaterial, stitchMaterial } = useMemo(() => {
    const bump = fabricBump(fabric, finish.repeat);
    const base = {
      roughness: finish.roughness,
      sheen: finish.sheen,
      sheenRoughness: finish.sheenRoughness,
      sheenColor: new Color('#ffffff'),
      bumpMap: bump,
      bumpScale: finish.bump,
      side: 2 as const,
    };
    return {
      fabricMaterial: new MeshPhysicalMaterial({ ...base, color }),
      trimMaterial: new MeshPhysicalMaterial({ ...base, color }),
      stitchMaterial: new MeshPhysicalMaterial({ ...base, color: '#c79a5a', roughness: 0.9 }),
    };
    // Colour is animated in useFrame, so it is deliberately not a dependency here.
  }, [fabric, finish]);

  useEffect(() => () => {
    fabricMaterial.dispose();
    trimMaterial.dispose();
    stitchMaterial.dispose();
  }, [fabricMaterial, trimMaterial, stitchMaterial]);

  const target = useRef(new Color(color));
  const trimTarget = useRef(new Color(color));
  useEffect(() => {
    target.current.set(color);
    const trim = new Color(color);
    const hsl = { h: 0, s: 0, l: 0 };
    trim.getHSL(hsl);
    trim.setHSL(hsl.h, hsl.s, hsl.l > 0.5 ? hsl.l * 0.86 : Math.min(hsl.l * 1.25 + 0.03, 1));
    trimTarget.current.copy(trim);
  }, [color]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * 7);
    fabricMaterial.color.lerp(target.current, k);
    trimMaterial.color.lerp(trimTarget.current, k);
    const emissive = (typeof glow === 'number' ? glow : glow.current) * 0.07;
    fabricMaterial.emissive.copy(fabricMaterial.color).multiplyScalar(emissive);
  });

  const materials = { fabric: fabricMaterial, trim: trimMaterial, stitch: stitchMaterial, hardware: hardwareMaterial, wood: woodMaterial, sole: soleMaterial };

  return (
    <group>
      {parts.map((part, index) => (
        <mesh
          key={index}
          geometry={part.geometry}
          material={materials[part.material]}
          position={part.position}
          rotation={part.rotation}
          scale={part.scale}
          castShadow
        />
      ))}
    </group>
  );
}

