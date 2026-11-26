import { useState } from 'react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { FitFinder } from './components/FitFinder.tsx';
import { InspectStudio } from './components/InspectStudio.tsx';
import { SavedDrawer } from './components/SavedDrawer.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Home } from './pages/Home.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { StudioProvider, useStudio } from './context/StudioContext.tsx';
import { useCart } from './hooks/useCart';
import { products } from './data/products';
import type { Product } from './types';

function Storefront() {
  const { itemCount, addToCart } = useCart();
  const { wishlist } = useStudio();
  const [cartOpen, setCartOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [fitOpen, setFitOpen] = useState(false);
  const [inspecting, setInspecting] = useState<Product | null>(null);
  const [cartPulse, setCartPulse] = useState(0);

  const add = (product: Product, size: string) => {
    addToCart(product, size);
    setCartPulse((value) => value + 1);
  };

  return (
    <>
      <Navbar
        itemCount={itemCount}
        savedCount={wishlist.length}
        bagPulse={cartPulse}
        onBagOpen={() => setCartOpen(true)}
        onSavedOpen={() => setSavedOpen(true)}
        onFitOpen={() => setFitOpen(true)}
      />
      <Home onQuickView={setInspecting} onAdd={add} />
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      {savedOpen && (
        <SavedDrawer
          onClose={() => setSavedOpen(false)}
          onInspect={(product) => { setSavedOpen(false); setInspecting(product); }}
        />
      )}
      {inspecting && (
        <InspectStudio
          product={inspecting}
          catalog={products}
          onNavigate={setInspecting}
          onClose={() => setInspecting(null)}
          onAdd={add}
          onOpenFit={() => setFitOpen(true)}
        />
      )}
      {fitOpen && <FitFinder onClose={() => setFitOpen(false)} />}
    </>
  );
}

export default function App() {
  return <CartProvider><StudioProvider><Storefront /></StudioProvider></CartProvider>;
}
