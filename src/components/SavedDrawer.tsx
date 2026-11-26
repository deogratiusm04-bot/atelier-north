import { useEffect } from 'react';
import { ArrowUpRight, Heart, X } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useStudio } from '../context/StudioContext';
import { products } from '../data/products';
import type { Product } from '../types';

type SavedDrawerProps = {
  onClose: () => void;
  onInspect: (product: Product) => void;
};

export function SavedDrawer({ onClose, onInspect }: SavedDrawerProps) {
  const { wishlist, toggleWishlist, colorways } = useStudio();
  const saved = wishlist.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product));

  useEscapeKey(onClose);
  useEffect(() => {
    document.body.classList.add('overlay-open');
    return () => document.body.classList.remove('overlay-open');
  }, []);

  return (
    <div className="overlay-backdrop drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="saved-title">
        <div className="drawer-header">
          <div><span className="eyebrow">Kept for later</span><h2 id="saved-title">Saved <span>({saved.length})</span></h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close saved pieces"><X size={20} /></button>
        </div>
        {saved.length === 0 ? (
          <div className="empty-bag">
            <span className="eyebrow">Nothing saved yet</span>
            <p>Tap the <Heart size={13} style={{ verticalAlign: '-2px' }} /> on any piece to keep it here.</p>
          </div>
        ) : (
          <div className="cart-items">
            {saved.map((product) => {
              const color = product.colors[colorways[product.id] ?? 0] ?? product.colors[0];
              return (
                <article className="cart-item" key={product.id}>
                  <img src={product.image} alt={product.name} />
                  <div className="cart-item-copy">
                    <span className="product-category">{product.category}</span>
                    <h3>{product.name}</h3>
                    <p>{color.name} · ${product.price}</p>
                    <button className="text-link" onClick={() => onInspect(product)}>Inspect in 3D <ArrowUpRight size={13} /></button>
                  </div>
                  <div className="cart-item-end">
                    <button className="remove-item save-toggle saved" onClick={() => toggleWishlist(product.id)} aria-label={`Remove ${product.name} from saved`}><Heart size={16} /></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
