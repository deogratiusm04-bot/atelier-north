import { CanvasTexture, RepeatWrapping, NoColorSpace } from 'three';
import type { FabricKind } from './forms';

const cache = new Map<FabricKind, CanvasTexture>();

/**
 * Paints a small tileable greyscale weave for each fabric family. It is used as a bump map,
 * so the garments pick up texture under light without loading any image files.
 */
function paint(kind: FabricKind) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const seeded = (seed: number) => {
    let value = seed;
    return () => {
      value = (value * 16807) % 2147483647;
      return (value - 1) / 2147483646;
    };
  };
  const random = seeded(kind.length * 977 + 13);

  if (kind === 'knit') {
    // Interlocking V stitches in columns.
    for (let x = 0; x < size; x += 8) {
      for (let y = 0; y < size; y += 8) {
        ctx.strokeStyle = `rgb(${200 + random() * 40},${200 + random() * 40},${200 + random() * 40})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 7);
        ctx.lineTo(x + 8, y);
        ctx.stroke();
      }
    }
  } else if (kind === 'denim' || kind === 'cotton') {
    // Diagonal twill.
    ctx.lineWidth = kind === 'denim' ? 2 : 1.4;
    for (let i = -size; i < size * 2; i += 4) {
      ctx.strokeStyle = `rgb(${150 + random() * 80},${150 + random() * 80},${150 + random() * 80})`;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
  } else if (kind === 'wool') {
    // Soft felted noise.
    for (let i = 0; i < 2600; i += 1) {
      const shade = 90 + random() * 110;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
    }
  } else if (kind === 'silk') {
    // Very fine horizontal slub.
    for (let y = 0; y < size; y += 2) {
      const shade = 118 + random() * 24;
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else {
    // Leather grain: scattered pores.
    for (let i = 0; i < 900; i += 1) {
      const shade = 70 + random() * 60;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.5)`;
      ctx.beginPath();
      ctx.arc(random() * size, random() * size, 0.6 + random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

export function fabricBump(kind: FabricKind, repeat: number) {
  let texture = cache.get(kind);
  if (!texture) {
    texture = new CanvasTexture(paint(kind));
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.colorSpace = NoColorSpace;
    texture.anisotropy = 4;
    cache.set(kind, texture);
  }
  texture.repeat.set(repeat, repeat);
  return texture;
}
