import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { ArrowUpRight, Heart, Menu, Ruler, ShoppingBag, X } from 'lucide-react';

type NavbarProps = {
  itemCount: number;
  savedCount: number;
  /** Increments whenever something is added, to give the bag a small acknowledgement. */
  bagPulse: number;
  onBagOpen: () => void;
  onSavedOpen: () => void;
  onFitOpen: () => void;
};

const links = [
  { label: 'The Atelier', href: '#atelier' },
  { label: 'Collection', href: '#collection' },
  { label: 'Lookbook', href: '#lookbook' },
  { label: 'Our story', href: '#story' },
];

export function Navbar({ itemCount, savedCount, bagPulse, onBagOpen, onSavedOpen, onFitOpen }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 50);
  const { scrollY } = useScroll();
  const shouldReduceMotion = useReducedMotion();
  useMotionValueEvent(scrollY, 'change', (latest) => setScrolled(latest > 50));

  return (
    <>
      <div className="announcement">
        Complimentary shipping over $150 <span>—</span> Free fittings at every Atelier
      </div>
      <motion.header
        className="site-header"
        initial={false}
        animate={{
          backgroundColor: scrolled ? 'rgba(250, 249, 246, 0.88)' : 'rgba(250, 249, 246, 0.98)',
          backdropFilter: scrolled ? 'blur(18px)' : 'blur(0px)',
          borderColor: scrolled ? 'rgba(229, 227, 222, 0.65)' : 'rgba(229, 227, 222, 0)',
        }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <nav className="navbar page-shell" aria-label="Main navigation">
          <a className="wordmark" href="#top" aria-label="Atelier North home">
            ATELIER <span>NORTH</span>
          </a>
          <div className="nav-links">
            {links.map((link) => <a key={link.label} href={link.href}>{link.label}</a>)}
          </div>
          <div className="nav-actions">
            <button className="nav-pill" onClick={onFitOpen} aria-label="Find my size">
              <Ruler size={15} strokeWidth={1.5} /> <span className="bag-label">Fit</span>
            </button>
            <button className="nav-pill" onClick={onSavedOpen} aria-label={`Saved pieces, ${savedCount}`}>
              <Heart size={16} strokeWidth={1.5} />
              {savedCount > 0 && <span className="bag-count">{savedCount}</span>}
            </button>
            <button className="bag-trigger" onClick={onBagOpen} aria-label={`Open shopping bag, ${itemCount} items`}>
              <span className="bag-label">Bag</span>
              <ShoppingBag size={18} strokeWidth={1.5} />
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={bagPulse}
                  className="bag-count"
                  initial={shouldReduceMotion ? false : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                >
                  {itemCount}
                </motion.span>
              </AnimatePresence>
            </button>
            <button
              className="mobile-menu-trigger icon-button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </nav>
        {menuOpen && (
          <div className="mobile-menu">
            {links.map((link) => (
              <a key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label} <ArrowUpRight size={16} />
              </a>
            ))}
          </div>
        )}
      </motion.header>
    </>
  );
}
