import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';
import type { CartItem } from '@/lib/types';

interface CartState {
  items: CartItem[];
  count: number;
  total: number;
  loading: boolean;
  add: (item: { product_id: string; product_name: string; package_id: string; package_label: string; price: number }) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
}

const CartContext = createContext<CartState | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) { setItems([]); return; }
    setLoading(true);
    const { data } = await supabase
      .from('cart_items')
      .select('id, user_id, product_id, product_name, package_id, package_label, price, qty, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setItems((data as CartItem[]) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const add: CartState['add'] = useCallback(async (item) => {
    if (!user) return;
    // Check if same package already in cart → bump qty
    const existing = items.find((i) => i.package_id === item.package_id);
    if (existing) {
      await supabase.from('cart_items').update({ qty: existing.qty + 1 }).eq('id', existing.id);
    } else {
      await supabase.from('cart_items').insert({ user_id: user.id, ...item, qty: 1 });
    }
    await load();
  }, [user, items, load]);

  const remove = useCallback(async (id: string) => {
    await supabase.from('cart_items').delete().eq('id', id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(async () => {
    if (!user) return;
    await supabase.from('cart_items').delete().eq('user_id', user.id);
    setItems([]);
  }, [user]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <CartContext.Provider value={{ items, count, total, loading, add, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
