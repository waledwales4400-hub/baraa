import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider, useCart } from '@/context/CartContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
import { SideDrawer } from '@/components/SideDrawer';
import { AuthModal } from '@/components/AuthModal';
import { DepositModal } from '@/components/DepositModal';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { CartDrawer } from '@/components/CartDrawer';
import { NotificationsModal } from '@/components/NotificationsModal';
import { ContactModal } from '@/components/ContactModal';
import { HomeView } from '@/views/HomeView';
import { ProfileView } from '@/views/ProfileView';
import { AdminView } from '@/views/AdminView';
import { supabase } from '@/lib/supabase';
import type { Product, Notification } from '@/lib/types';

type View = 'home' | 'profile' | 'admin';

function Shell() {
  const { profile, loading } = useAuth();
  const { count } = useCart();
  const [view, setView] = useState<View>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [unread, setUnread] = useState(0);

  // Load unread notifications count
  useEffect(() => {
    if (!profile) { setUnread(0); return; }
    (async () => {
      const { count: c } = await supabase.from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id).eq('is_read', false);
      setUnread(c ?? 0);
    })();
  }, [profile, notifOpen]);

  // Guards
  useEffect(() => {
    if (loading) return;
    if (view === 'profile' && !profile) { setView('home'); setAuthOpen(true); }
    if (view === 'admin' && (!profile || !profile.is_admin)) setView('home');
  }, [view, profile, loading]);

  // After auth → open pending product
  useEffect(() => {
    if (pendingProduct && profile && !authOpen) { setProduct(pendingProduct); setPendingProduct(null); }
  }, [pendingProduct, profile, authOpen]);

  const openProduct = (p: Product) => {
    if (!profile) { setPendingProduct(p); setAuthOpen(true); return; }
    setProduct(p);
  };

  return (
    <div className="min-h-screen">
      <Header
        onOpenMenu={() => setMenuOpen(true)}
        onOpenDeposit={() => setDepositOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenNotifs={() => setNotifOpen(true)}
        unread={unread}
      />

      <main className="pt-[60px]">
        {view === 'home' && <HomeView onOpenProduct={openProduct} />}
        {view === 'profile' && profile && <ProfileView onOpenDeposit={() => setDepositOpen(true)} />}
        {view === 'admin' && profile?.is_admin && <AdminView />}
      </main>

      <Footer />

      <BottomNav
        view={view}
        onNavHome={() => setView('home')}
        onNavProfile={() => setView('profile')}
        onOpenCart={() => setCartOpen(true)}
        onOpenContact={() => setContactOpen(true)}
        cartCount={count}
      />

      <SideDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNav={(v) => setView(v)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenDeposit={() => setDepositOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
      <ProductDetailModal
        product={product}
        onClose={() => setProduct(null)}
        onRequireAuth={() => { setProduct(null); setAuthOpen(true); }}
        onOpenCart={() => setCartOpen(true)}
      />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onRequireAuth={() => { setCartOpen(false); setAuthOpen(true); }}
        onOpenDeposit={() => setDepositOpen(true)}
      />
      <NotificationsModal open={notifOpen} onClose={() => setNotifOpen(false)} />
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Shell />
      </CartProvider>
    </AuthProvider>
  );
}
