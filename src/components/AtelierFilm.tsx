import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';

const photo = (id: string, width: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`;

/** Full-bleed frames; each drifts its own way so the loop reads like footage, not a slideshow. */
const frames = [
  { id: 'photo-1558769132-cb1aea458c5e', alt: 'Cream and rust knits hanging beside dried pampas grass', note: 'Knits, aired and waiting', focus: 'center 45%', from: { x: '-2.5%', y: '1%' } },
  { id: 'photo-1445205170230-053b83016050', alt: 'A warmly lit rail of coats and shirts in natural tones', note: 'The evening rail', focus: 'center 40%', from: { x: '2%', y: '-1.5%' } },
  { id: 'photo-1441984904996-e0b6ba687e04', alt: 'A quiet boutique with clothing rails, pendant lamps and a long mirror', note: 'Inside the Atelier', focus: 'center 55%', from: { x: '0%', y: '2%' } },
  { id: 'photo-1551232864-3f0890e580d9', alt: 'Leather, suede and denim jackets on a black clothing rail', note: 'Outerwear, hung with care', focus: 'center 35%', from: { x: '-2%', y: '-1%' } },
];

const FRAME_MS = 4800;

export function AtelierFilm() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const running = playing && inView && !reduceMotion;
  const frame = frames[index];

  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % frames.length), FRAME_MS);
    return () => window.clearTimeout(timer);
  }, [index, running]);

  useEffect(() => {
    const next = new Image();
    next.src = photo(frames[(index + 1) % frames.length].id, 1800);
  }, [index]);

  const drift = (FRAME_MS + 1400) / 1000;

  return (
    <section ref={section} id="atelier" className="atelier-film" aria-label="Inside the Atelier">
      <div className="atelier-film-media">
        <AnimatePresence initial={false}>
          <motion.img
            key={frame.id}
            src={photo(frame.id, 1800)}
            srcSet={`${photo(frame.id, 900)} 900w, ${photo(frame.id, 1800)} 1800w, ${photo(frame.id, 2600)} 2600w`}
            sizes="100vw"
            alt={frame.alt}
            style={{ objectPosition: frame.focus }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.16, x: frame.from.x, y: frame.from.y }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1.03, x: '0%', y: '0%' }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.4, ease: [0.4, 0, 0.2, 1] },
              scale: { duration: drift, ease: 'linear' },
              x: { duration: drift, ease: 'linear' },
              y: { duration: drift, ease: 'linear' },
            }}
            draggable={false}
            loading="lazy"
          />
        </AnimatePresence>
        <div className="atelier-film-shade" aria-hidden="true" />
      </div>

      <div className="atelier-film-content page-shell">
        <motion.div
          className="atelier-film-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow"><span className="eyebrow-line" /> The Atelier</span>
          <h2>Made to be <em>handled.</em></h2>
          <p>Every piece is cut to be touched, tried and lived in. Visit a studio, try everything on, keep only what feels right.</p>
          <div className="atelier-film-actions">
            <a className="button button-light" href="#collection">Shop the collection <ArrowRight size={16} /></a>
            <a className="atelier-film-link" href="#lookbook">View the lookbook <ArrowUpRight size={15} /></a>
          </div>
        </motion.div>

        <div className="atelier-film-ui">
          <span className="atelier-film-note" aria-live="polite">
            <strong>{String(index + 1).padStart(2, '0')}</strong> / {String(frames.length).padStart(2, '0')} · {frame.note}
          </span>
          <div className="hero-progress atelier-film-progress" role="tablist" aria-label="Atelier images">
            {frames.map((item, frameIndex) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={frameIndex === index}
                aria-label={`Show image ${frameIndex + 1}: ${item.note}`}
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
            <button className="hero-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the Atelier images' : 'Play the Atelier images'}>
              {playing ? <Pause size={13} /> : <Play size={13} />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
