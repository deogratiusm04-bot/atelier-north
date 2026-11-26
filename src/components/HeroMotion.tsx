import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { products } from '../data/products';
import type { Product } from '../types';
import { StaggerContainer } from './motion/StaggerContainer';
import { StaggerItem } from './motion/StaggerItem';

type HeroMotionProps = { onProduct: (product: Product) => void };

const photo = (id: string, width: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

/** Each frame drifts in its own direction so the sequence feels filmed rather than looped. */
const frames = [
  { id: 'photo-1539533018447-63fcce2678e3', alt: 'A camel wool coat tied at the waist, worn on stone steps', caption: 'Long lines, soft shoulders', productId: 'forma-wool-coat', focus: 'center 30%', from: { x: '-2%', y: '2%' } },
  { id: 'photo-1485968579580-b6d095142e6e', alt: 'A woman in a checked wool blazer turning on a city street', caption: 'Tailoring for the walk home', productId: 'longline-blazer', focus: 'center 35%', from: { x: '2%', y: '-1%' } },
  { id: 'photo-1483985988355-763728e1935b', alt: 'A burgundy coat with a high collar over a soft knit', caption: 'Collars up, season on', productId: 'studio-trench', focus: 'center 25%', from: { x: '0%', y: '3%' } },
  { id: 'photo-1490481651871-ab68de25d43d', alt: 'Neutral shirts and knits hanging on wooden hangers', caption: 'Hung with care, made to stay', productId: 'everyday-cashmere', focus: 'center 60%', from: { x: '-3%', y: '0%' } },
];

const FRAME_MS = 5200;

export function HeroMotion({ onProduct }: HeroMotionProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(true);
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const running = playing && inView && !reduceMotion;
  const frame = frames[index];
  const product = products.find((item) => item.id === frame.productId);

  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % frames.length), FRAME_MS);
    return () => window.clearTimeout(timer);
  }, [index, running]);

  // Warm the cache for the next frame so the crossfade never shows a blank.
  useEffect(() => {
    const next = new Image();
    next.src = photo(frames[(index + 1) % frames.length].id, 1400);
  }, [index]);

  return (
    <section className="hero section-shell" ref={section}>
      <StaggerContainer className="hero-copy" trigger="mount" staggerChildren={0.12} delayChildren={0.08}>
        <StaggerItem><span className="eyebrow"><span className="eyebrow-line" /> Autumn / Winter 2026</span></StaggerItem>
        <StaggerItem><h1>Ease in<br />every <em>detail.</em></h1></StaggerItem>
        <StaggerItem><p>Thoughtful layers for the way the season unfolds. Designed for now, made to stay.</p></StaggerItem>
        <StaggerItem>
          <div className="hero-actions">
            <a className="button button-dark" href="#collection">Explore the collection <ArrowRight size={16} /></a>
            <a className="hero-secondary" href="#atelier">Step into the Atelier <ArrowDown size={15} /></a>
          </div>
        </StaggerItem>
        <div className="hero-footnote" aria-live="polite">
          <span>{String(index + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}</span>
          <span>{frame.caption}</span>
        </div>
      </StaggerContainer>

      <div className="hero-visual">
        <div className="hero-image-frame hero-reel">
          <AnimatePresence initial={false}>
            <motion.img
              key={frame.id}
              src={photo(frame.id, 1400)}
              srcSet={`${photo(frame.id, 800)} 800w, ${photo(frame.id, 1400)} 1400w, ${photo(frame.id, 2000)} 2000w`}
              sizes="(max-width: 720px) 100vw, 55vw"
              alt={frame.alt}
              style={{ objectPosition: frame.focus }}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.14, x: frame.from.x, y: frame.from.y }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1.02, x: '0%', y: '0%' }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 1.3, ease: [0.4, 0, 0.2, 1] },
                scale: { duration: (FRAME_MS + 1300) / 1000, ease: 'linear' },
                x: { duration: (FRAME_MS + 1300) / 1000, ease: 'linear' },
                y: { duration: (FRAME_MS + 1300) / 1000, ease: 'linear' },
              }}
              draggable={false}
            />
          </AnimatePresence>
          <div className="hero-grain" aria-hidden="true" />
        </div>

        <div className="hero-reel-ui">
          <div className="hero-progress" role="tablist" aria-label="Hero images">
            {frames.map((item, frameIndex) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={frameIndex === index}
                aria-label={`Show image ${frameIndex + 1}: ${item.caption}`}
                onClick={() => setIndex(frameIndex)}
              >
                <span
                  key={`${item.id}-${index}-${running}`}
                  className={frameIndex < index ? 'done' : frameIndex === index ? (running ? 'run' : 'hold') : ''}
                  style={{ '--frame-ms': `${FRAME_MS}ms` } as CSSProperties}
                />
              </button>
            ))}
          </div>
          {!reduceMotion && (
            <button className="hero-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the hero images' : 'Play the hero images'}>
              {playing ? <Pause size={13} /> : <Play size={13} />}
            </button>
          )}
        </div>

        {product && (
          <button className="hero-shop-look" onClick={() => onProduct(product)}>
            <span>Shop the look</span>
            <strong>{product.name}</strong>
            <ArrowUpRight size={14} />
          </button>
        )}
        <span className="hero-caption">The shape of a quieter season</span>
        <span className="hero-vertical-label">A STUDY IN NATURAL FORM</span>
      </div>
      <div className="hero-stamp"><span>DESIGNED<br />TO LAST</span><span className="stamp-star">✳</span></div>
    </section>
  );
}
