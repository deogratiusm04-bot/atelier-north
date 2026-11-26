import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Heart, Plus, RotateCw, Ruler, X } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { recommendSize, useStudio } from '../context/StudioContext';
import { fabricLabel, isStanding, specFor } from '../three/forms';
import type { Hotspot, InspectView } from '../three/InspectScene';
import type { Product } from '../types';

const InspectScene = lazy(() => import('../three/InspectScene'));

type InspectStudioProps = {
  product: Product;
  catalog: Product[];
  onNavigate: (product: Product) => void;
  onClose: () => void;
  onAdd: (product: Product, size: string) => void;
  onOpenFit: () => void;
};

const SIZE_SCALE: Record<string, number> = { XS: 0.94, S: 0.97, M: 1, L: 1.03, XL: 1.06 };

function fitNote(size: string, recommended: string | null) {
  if (!recommended) return 'Tell us your measurements and we’ll suggest a size.';
  if (size === recommended) return `${size} is your Atelier size for this piece.`;
  const order = ['XS', 'S', 'M', 'L', 'XL'];
  return order.indexOf(size) > order.indexOf(recommended)
    ? `${size} will sit roomier than your usual ${recommended}.`
    : `${size} will sit closer than your usual ${recommended}.`;
}

export function InspectStudio({ product, catalog, onNavigate, onClose, onAdd, onOpenFit }: InspectStudioProps) {
  const { colorways, setColorway, isSaved, toggleWishlist, fitProfile } = useStudio();
  const { form, fabric } = specFor(product);
  const recommended = recommendSize(fitProfile, product.sizes);
  const [size, setSize] = useState(() => recommended ?? (product.sizes.includes('M') ? 'M' : product.sizes[0]));
  const [view, setView] = useState<InspectView>('front');
  const [viewNonce, setViewNonce] = useState(0);
  const [turntable, setTurntable] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [added, setAdded] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const colorIndex = colorways[product.id] ?? 0;
  const color = product.colors[colorIndex] ?? product.colors[0];
  const index = catalog.findIndex((item) => item.id === product.id);

  useEscapeKey(onClose);

  useEffect(() => {
    document.body.classList.add('overlay-open');
    closeButton.current?.focus();
    return () => document.body.classList.remove('overlay-open');
  }, []);

  // A different piece resets the size choice and the camera.
  useEffect(() => {
    setSize(recommended ?? (product.sizes.includes('M') ? 'M' : product.sizes[0]));
    setView('front');
    setViewNonce((value) => value + 1);
    setAdded(false);
    // `recommended` is derived from product + profile, so the product id is the real trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const hotspots = useMemo<Hotspot[]>(() => [
    { id: 'fabric', title: fabricLabel[fabric], body: product.fabric },
    { id: 'make', title: isStanding(form) ? 'Construction' : 'Cut & construction', body: product.description },
    { id: 'care', title: 'Care', body: product.care },
  ], [fabric, form, product]);

  const pick = (next: InspectView) => {
    setView(next);
    setViewNonce((value) => value + 1);
    if (next !== 'front') setTurntable(false);
  };

  const step = (direction: 1 | -1) => {
    const next = catalog[(index + direction + catalog.length) % catalog.length];
    if (next) onNavigate(next);
  };

  return (
    <div className="overlay-backdrop inspect-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.section
        className="inspect"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspect-title"
        initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="inspect-stage">
          <div className="inspect-stage-top">
            <span className="eyebrow">Inspecting · {String(index + 1).padStart(2, '0')} / {String(catalog.length).padStart(2, '0')}</span>
            <div className="inspect-nav">
              <button className="icon-button" onClick={() => step(-1)} aria-label="Previous piece"><ArrowLeft size={17} /></button>
              <button className="icon-button" onClick={() => step(1)} aria-label="Next piece"><ArrowRight size={17} /></button>
            </div>
          </div>
          <Suspense fallback={<div className="rail-loading"><span /> Preparing the studio…</div>}>
            <InspectScene
              form={form}
              fabric={fabric}
              color={color.value}
              view={view}
              viewNonce={viewNonce}
              turntable={turntable}
              sizeScale={isStanding(form) ? 1 : SIZE_SCALE[size] ?? 1}
              hotspots={hotspots}
              showHotspots={showHotspots}
              onInteract={() => setTurntable(false)}
            />
          </Suspense>
          <div className="inspect-toolbar" role="toolbar" aria-label="Viewing controls">
            {(['front', 'back', 'detail'] as const).map((item) => (
              <button key={item} className={view === item ? 'active' : ''} onClick={() => pick(item)} aria-pressed={view === item}>{item}</button>
            ))}
            <span className="toolbar-divider" />
            <button className={turntable ? 'active' : ''} onClick={() => setTurntable(!turntable)} aria-pressed={turntable}><RotateCw size={12} /> Turntable</button>
            <button className={showHotspots ? 'active' : ''} onClick={() => setShowHotspots(!showHotspots)} aria-pressed={showHotspots}>
              {showHotspots ? <Eye size={12} /> : <EyeOff size={12} />} Details
            </button>
          </div>
          <p className="inspect-hint">Drag to turn · scroll or pinch to zoom</p>
        </div>

        <aside className="inspect-panel">
          <button ref={closeButton} className="modal-close icon-button" onClick={onClose} aria-label="Close the studio"><X size={20} /></button>
          <span className="eyebrow">{product.category} · Autumn / Winter 2026</span>
          <h2 id="inspect-title">{product.name}</h2>
          <p className="modal-price">${product.price}</p>
          <p className="modal-description">{product.description}</p>

          <div className="inspect-field">
            <div className="size-heading"><span>Colour — {color.name}</span></div>
            <div className="inspect-swatches">
              {product.colors.map((option, optionIndex) => (
                <button
                  key={option.name}
                  className={`color-swatch large${colorIndex === optionIndex ? ' selected' : ''}`}
                  style={{ '--swatch-color': option.value } as CSSProperties}
                  onClick={() => setColorway(product.id, optionIndex)}
                  aria-label={option.name}
                  aria-pressed={colorIndex === optionIndex}
                  title={option.name}
                />
              ))}
            </div>
          </div>

          <div className="inspect-field">
            <div className="size-heading">
              <span>Size</span>
              <button className="text-link" onClick={onOpenFit}><Ruler size={13} /> {fitProfile ? 'Edit my fit' : 'Find my size'}</button>
            </div>
            <div className="size-picker">
              {product.sizes.map((option) => (
                <button key={option} className={`${size === option ? 'selected' : ''}${recommended === option ? ' recommended' : ''}`} onClick={() => setSize(option)} aria-pressed={size === option}>
                  {option}
                </button>
              ))}
            </div>
            {!isStanding(form) && <p className="size-guide-note">{fitNote(size, recommended)}</p>}
          </div>

          <div className="inspect-actions">
            <button
              className="button button-dark"
              onClick={() => { onAdd(product, size); setAdded(true); }}
            >
              {added ? 'Added — add another' : `Add to bag · ${size}`} <Plus size={16} />
            </button>
            <button
              className={`icon-button save-toggle bordered${isSaved(product.id) ? ' saved' : ''}`}
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={isSaved(product.id)}
              aria-label={isSaved(product.id) ? 'Remove from saved' : 'Save for later'}
            >
              <Heart size={18} />
            </button>
          </div>

          <div className="product-details">
            <div><span>{fabricLabel[fabric]}</span><p>{product.fabric}</p></div>
            <div><span>Care</span><p>{product.care}</p></div>
          </div>

          <div className="inspect-worn">
            <span className="eyebrow">Seen on</span>
            <div>
              <img src={product.image} alt={`${product.name}, worn`} loading="lazy" />
              <img src={product.alternateImage} alt={`${product.name}, styled`} loading="lazy" />
            </div>
          </div>
          <div className="modal-note">Complimentary shipping over $150 · Free fittings at the Atelier</div>
        </aside>
      </motion.section>
    </div>
  );
}
