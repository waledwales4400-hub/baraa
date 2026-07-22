import { supabase } from './supabase';
import type { Product, ProductPackage, IconKey } from './types';

interface DBProduct {
  id: string;
  name: string;
  tagline: string;
  category: 'games' | 'cards';
  icon: string;
  gradient: string;
  glow: 'orange' | 'green' | 'cyan';
  player_label: string;
  player_placeholder: string;
  is_active: boolean;
  sort_order: number;
}

interface DBPackage {
  id: string;
  product_id: string;
  label: string;
  price: number;
  popular: boolean;
  is_active: boolean;
  sort_order: number;
}

const FALLBACK: Product[] = [
  {
    id: 'pubg', name: 'ببجي موبايل', tagline: 'شدات UC - منطقة عالمية',
    category: 'games', icon: 'flame', gradient: 'from-amber-500 to-orange-600', glow: 'orange',
    playerLabel: 'آيدي اللاعب (Player ID)', playerPlaceholder: 'مثال: 5123456789',
    popular: true, packages: [
      { id: 'pubg-60', label: '60 شدة UC', price: 4.99 },
      { id: 'pubg-325', label: '325 شدة UC', price: 24.99, popular: true },
      { id: 'pubg-660', label: '660 شدة UC', price: 49.99 },
      { id: 'pubg-1800', label: '1800 شدة UC', price: 119.99 },
    ],
  },
  {
    id: 'freefire', name: 'فري فاير', tagline: 'جواهر فري فاير فورية',
    category: 'games', icon: 'gem', gradient: 'from-emerald-400 to-green-600', glow: 'green',
    playerLabel: 'آيدي اللاعب (Player ID)', playerPlaceholder: 'مثال: 123456789',
    popular: true, packages: [
      { id: 'ff-100', label: '100 جوهرة', price: 0.99 },
      { id: 'ff-520', label: '520 جوهرة', price: 4.99, popular: true },
      { id: 'ff-1080', label: '1080 جوهرة', price: 9.99 },
      { id: 'ff-2180', label: '2180 جوهرة', price: 19.99 },
    ],
  },
  {
    id: 'cod', name: 'كول أوف ديوتي', tagline: 'نقاط CP موبايل',
    category: 'games', icon: 'crosshair', gradient: 'from-rose-500 to-red-700', glow: 'orange',
    playerLabel: 'آيدي اللاعب (Open ID)', playerPlaceholder: 'مثال: 9876543210',
    packages: [
      { id: 'cod-400', label: '400 CP', price: 4.99 },
      { id: 'cod-880', label: '880 CP', price: 9.99, popular: true },
      { id: 'cod-2400', label: '2400 CP', price: 24.99 },
    ],
  },
  {
    id: 'fortnite', name: 'فورتنايت', tagline: 'V-Bucks فورية',
    category: 'games', icon: 'crown', gradient: 'from-sky-400 to-blue-600', glow: 'cyan',
    playerLabel: 'حساب Epic Games ID', playerPlaceholder: 'مثال: abc123def456',
    packages: [
      { id: 'fn-1000', label: '1000 V-Bucks', price: 7.99 },
      { id: 'fn-2800', label: '2800 V-Bucks', price: 19.99, popular: true },
      { id: 'fn-5000', label: '5000 V-Bucks', price: 31.99 },
    ],
  },
  {
    id: 'valorant', name: 'فالورانت', tagline: 'نقاط Valorant Points',
    category: 'games', icon: 'zap', gradient: 'from-cyan-400 to-teal-600', glow: 'cyan',
    playerLabel: 'آيدي ريوت (Riot ID)', playerPlaceholder: 'مثال: Player#TAG',
    packages: [
      { id: 'val-1000', label: '1000 VP', price: 9.99 },
      { id: 'val-2050', label: '2050 VP', price: 19.99, popular: true },
      { id: 'val-3650', label: '3650 VP', price: 31.99 },
    ],
  },
  {
    id: 'googleplay', name: 'بطاقة جوجل بلاي', tagline: 'كود فوري على الإيميل',
    category: 'cards', icon: 'play', gradient: 'from-green-400 to-emerald-600', glow: 'green',
    playerLabel: 'البريد الإلكتروني (لاستلام الكود)', playerPlaceholder: 'example@gmail.com',
    popular: true, packages: [
      { id: 'gp-10', label: 'بطاقة 10$', price: 38 },
      { id: 'gp-25', label: 'بطاقة 25$', price: 95, popular: true },
      { id: 'gp-50', label: 'بطاقة 50$', price: 189 },
    ],
  },
  {
    id: 'steam', name: 'بطاقة ستيم', tagline: 'Steam Wallet فورية',
    category: 'cards', icon: 'gamepad', gradient: 'from-slate-400 to-slate-700', glow: 'orange',
    playerLabel: 'البريد الإلكتروني (لاستلام الكود)', playerPlaceholder: 'example@mail.com',
    packages: [
      { id: 'st-10', label: 'بطاقة 10$', price: 42 },
      { id: 'st-20', label: 'بطاقة 20$', price: 84, popular: true },
      { id: 'st-50', label: 'بطاقة 50$', price: 209 },
    ],
  },
  {
    id: 'itunes', name: 'بطاقة آيتونز', tagline: 'Apple Gift Card - متجر أمريكي',
    category: 'cards', icon: 'music', gradient: 'from-rose-400 to-pink-600', glow: 'orange',
    playerLabel: 'البريد الإلكتروني (لاستلام الكود)', playerPlaceholder: 'example@icloud.com',
    packages: [
      { id: 'it-10', label: 'بطاقة 10$', price: 40 },
      { id: 'it-25', label: 'بطاقة 25$', price: 99, popular: true },
      { id: 'it-50', label: 'بطاقة 50$', price: 195 },
    ],
  },
  {
    id: 'psn', name: 'بطاقة بلايستيشن', tagline: 'PSN Wallet - شبكة بلايستيشن',
    category: 'cards', icon: 'trophy', gradient: 'from-blue-400 to-indigo-600', glow: 'cyan',
    playerLabel: 'البريد الإلكتروني (لاستلام الكود)', playerPlaceholder: 'example@mail.com',
    packages: [
      { id: 'ps-10', label: 'بطاقة 10$', price: 41 },
      { id: 'ps-25', label: 'بطاقة 25$', price: 102, popular: true },
      { id: 'ps-50', label: 'بطاقة 50$', price: 202 },
    ],
  },
  {
    id: 'netflix', name: 'بطاقة نتفليكس', tagline: 'اشتراك نتفليكس VIP',
    category: 'cards', icon: 'monitor', gradient: 'from-red-500 to-rose-700', glow: 'orange',
    playerLabel: 'البريد الإلكتروني (لاستلام الكود)', playerPlaceholder: 'example@mail.com',
    packages: [
      { id: 'nf-1m', label: 'شهر VIP', price: 45 },
      { id: 'nf-3m', label: '3 أشهر VIP', price: 130, popular: true },
      { id: 'nf-1y', label: 'سنة كاملة', price: 480 },
    ],
  },
];

export async function fetchProducts(): Promise<Product[]> {
  try {
    const [prodRes, pkgRes] = await Promise.all([
      supabase.from('products').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('product_packages').select('*').eq('is_active', true).order('sort_order'),
    ]);

    if (prodRes.error || !prodRes.data || prodRes.data.length === 0) return FALLBACK;

    const packagesByProduct = new Map<string, ProductPackage[]>();
    for (const pkg of (pkgRes.data as DBPackage[]) ?? []) {
      const arr = packagesByProduct.get(pkg.product_id) ?? [];
      arr.push({ id: pkg.id, label: pkg.label, price: Number(pkg.price), popular: pkg.popular });
      packagesByProduct.set(pkg.product_id, arr);
    }

    return (prodRes.data as DBProduct[]).map((p): Product => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      category: p.category,
      icon: p.icon as IconKey,
      gradient: p.gradient,
      glow: p.glow,
      playerLabel: p.player_label,
      playerPlaceholder: p.player_placeholder,
      packages: packagesByProduct.get(p.id) ?? [],
      is_active: p.is_active,
    }));
  } catch {
    return FALLBACK;
  }
}

export const PRODUCTS = FALLBACK;

export function findProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
