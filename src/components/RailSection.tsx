import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, Lightbulb, MoveHorizontal, Plus } from 'lucide-react';
import { products } from '../data/products';
import { recommendSize, useStudio } from '../context/StudioContext';
import type { Category, Product } from '../types';

const AtelierRail = lazy(() => import('../three/AtelierRail'));

type RailSectionProps = {
  onInspect: (product: Product) => void;
  onAdd: (product: Product, size: string) => void;
};

const categories: (Category | 'All')[] = ['All', 'Outerwear', 'Tops', 'Bottoms', 'Footwear', 'Accessories'];

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function RailFallback({ items, active, onPick }: { items: Product[]; active: number; onPick: (index: number) => void }) {
  return (
    <div className="rail-fallback">
      {items.map((product, index) => (
        <button key={product.id} className={index === active ? 'active' : ''} onClick={() => onPick(index)} aria-label={product.name}>
          <img src={product.image} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}

export function RailSection({ onInspect, onAdd }: RailSectionProps) {
  const { colorways, setColorway, isSaved, toggleWishlist, fitProfile } = useStudio();
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [active, setActive] = useState(0);
  const [spotlight, setSpotlight] = useState(false);
  const [visible, setVisible] = useState(true);
  const [covered, setCovered] = useState(false);
  const [webgl] = useState(supportsWebGL);
  const [hinted, setHinted] = useState(false);
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const items = useMemo(() => products.filter((item) => category === 'All' || item.category === category), [category]);
  const current = items[Math.min(active, items.length - 1)];
  const colorIndex = current ? colorways[current.id] ?? 0 : 0;
  const recommended = current ? recommendSize(fitProfile, current.sizes) : null;
  const quickSize = current ? recommended ?? (current.sizes.includes('M') ? 'M' : current.sizes[0]) : '';

  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Stop rendering the rail while a dialog (inspect, bag, fit) covers the page.
  useEffect(() => {
    const body = document.body;
    const update = () => setCovered(body.classList.contains('overlay-open'));
    const observer = new MutationObserver(update);
    observer.observe(body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const go = (index: number) => {
    setHinted(true);
    setActive(Math.max(0, Math.min(items.length - 1, index)));
  };

  const pickCategory = (next: Category | 'All') => {
    setCategory(next);
    setActive(0);
  };

  const colorOf = (product: Product) => product.colors[colorways[product.id] ?? 0]?.value ?? product.colors[0].value;

  return (
    <section
      ref={section}
      id="rail"
      className={`rail-section${spotlight ? ' is-spotlight' : ''}`}
      aria-roledescription="carousel"
      aria-label="The Atelier Rail, an interactive 3D rack of the collection"
      tabIndex={-1}
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).closest('input, select, textarea')) return;
        if (event.key === 'ArrowRight') { event.preventDefault(); go(active + 1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); go(active - 1); }
      }}
    >
      <div className="rail-stage">
        <div className="rail-headline">
          <span className="eyebrow"><span className="eyebrow-line" /> Autumn / Winter 2026 · The Atelier Rail <span className="eyebrow-line" /></span>
          <h1>Made to be <em>handled.</em></h1>
          <p>Drag the rail, lift a piece, turn it in the light.</p>
        </div>

        {webgl ? (
          <Suspense fallback={<div className="rail-loading"><span /> Hanging the collection…</div>}>
            <AtelierRail
              items={items}
              active={Math.min(active, items.length - 1)}
              spotlight={spotlight}
              running={visible && !covered}
              colorOf={colorOf}
              onActive={go}
              onInspect={(index) => onInspect(items[index])}
            />
          </Suspense>
        ) : (
          <RailFallback items={items} active={active} onPick={go} />
        )}

        <AnimatePresence>
          {!hinted && (
            <motion.div className="rail-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: reduceMotion ? 0 : 1.6 }}>
              <MoveHorizontal size={15} /> Drag to browse · click a piece
            </motion.div>
          )}
        </AnimatePresence>

        {current && (
          <div className="rail-label" aria-live="polite">
            <motion.div
              key={current.id}
              className="rail-label-copy"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="rail-label-index">{String(active + 1).padStart(2, '0')}</span>
              <span className="rail-label-name">{current.name}</span>
              <span className="rail-label-price">${current.price}</span>
            </motion.div>
            <div className="rail-swatches" aria-label="Colourway">
              {current.colors.map((color, index) => (
                <button
                  key={color.name}
                  className={`color-swatch${colorIndex === index ? ' selected' : ''}`}
                  style={{ '--swatch-color': color.value } as CSSProperties}
                  onClick={() => setColorway(current.id, index)}
                  aria-label={`${color.name} colourway`}
                  aria-pressed={colorIndex === index}
                  title={color.name}
                />
              ))}
            </div>
            <div className="rail-label-actions">
              <button className="button button-dark" onClick={() => onInspect(current)}>Inspect piece <ArrowRight size={15} /></button>
              <button className="button button-ghost" onClick={() => onAdd(current, quickSize)} aria-label={`Add ${current.name} in size ${quickSize} to bag`}>
                <Plus size={14} /> Add · {quickSize}{recommended ? ' ✓' : ''}
              </button>
              <button
                className={`icon-button save-toggle${isSaved(current.id) ? ' saved' : ''}`}
                onClick={() => toggleWishlist(current.id)}
                aria-pressed={isSaved(current.id)}
                aria-label={isSaved(current.id) ? `Remove ${current.name} from saved` : `Save ${current.name}`}
              >
                <Heart size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="rail-controls page-shell">
        <div className="rail-chips" role="tablist" aria-label="Filter the rail">
          {categories.map((item) => (
            <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'active' : ''} onClick={() => pickCategory(item)}>
              {item}
              <span>{item === 'All' ? products.length : products.filter((product) => product.category === item).length}</span>
            </button>
          ))}
        </div>
        <div className="rail-index" aria-label="Pieces on the rail">
          <button className="rail-arrow" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous piece"><ArrowLeft size={14} /></button>
          {items.map((product, index) => (
            <button key={product.id} className={index === active ? 'active' : ''} onClick={() => go(index)} aria-label={`${index + 1}: ${product.name}`} aria-current={index === active}>
              {String(index + 1).padStart(2, '0')}
            </button>
          ))}
          <button className="rail-arrow" onClick={() => go(active + 1)} disabled={active >= items.length - 1} aria-label="Next piece"><ArrowRight size={14} /></button>
        </div>
        <button className={`spotlight-toggle${spotlight ? ' on' : ''}`} onClick={() => setSpotlight(!spotlight)} aria-pressed={spotlight}>
          <Lightbulb size={14} /> Spotlight <span className="switch" aria-hidden="true"><span /></span>
        </button>
      </div>
    </section>
  );
}
