import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Megaphone, ChevronLeft, ChevronRight, Flame, Gift, Loader2 } from 'lucide-react';
import { fetchProducts } from '@/lib/products';
import type { Product } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';

interface HomeViewProps {
  onOpenProduct: (p: Product) => void;
}

const SLIDES = [
  { id: 1, title: 'منصة Baraa Msa', sub: 'شحن فوري لجميع الألعاب', badges: ['⚡ تفعيل فوري للخدمات', '⭐ أفضل الخصومات والعروض', '🎧 دعم فني 24/7'], from: 'from-blue-900', to: 'to-ink-800', emoji: '🎮' },
  { id: 2, title: 'بطاقات رقمية', sub: 'Google Play • Steam • iTunes', badges: ['🔥 أسعار منافسة', '✅ تسليم فوري بالكود', '🌐 دعم جميع الدول'], from: 'from-emerald-900', to: 'to-ink-800', emoji: '💳' },
  { id: 3, title: 'شحن الألعاب', sub: 'ببجي • فري فاير • كول أوف ديوتي', badges: ['🎮 جميع الألعاب الشهيرة', '💎 أقل الأسعار مضمونة', '🔒 دفع آمن 100%'], from: 'from-orange-900', to: 'to-ink-800', emoji: '🏆' },
];

export function HomeView({ onOpenProduct }: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'all' | 'games' | 'cards'>('all');
  const [slide, setSlide] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchProducts().then((p) => { setProducts(p); setLoading(false); });
  }, []);

  const reset = () => { if (timer.current) clearInterval(timer.current); timer.current = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 4500); };
  useEffect(() => { reset(); return () => { if (timer.current) clearInterval(timer.current); }; }, []);

  const filtered = useMemo(() => products.filter((p) => {
    if (cat !== 'all' && p.category !== cat) return false;
    if (query.trim()) { const q = query.trim().toLowerCase(); return p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q); }
    return true;
  }), [products, query, cat]);

  const go = (n: number) => { setSlide((n + SLIDES.length) % SLIDES.length); reset(); };

  return (
    <div className="mx-auto max-w-3xl px-3 pb-28 pt-4 sm:px-4">
      {/* Slider */}
      <div className="relative overflow-hidden rounded-2xl shadow-card mb-3">
        {SLIDES.map((s, i) => (
          <div key={s.id} className={`absolute inset-0 transition-opacity duration-700 bg-gradient-to-l ${s.from} ${s.to} ${i === slide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
            <div className="absolute inset-0 grid-overlay opacity-20" />
            <div className="absolute left-0 top-0 h-full w-1/3 flex items-center justify-center opacity-20"><div className="h-32 w-32 rounded-full bg-white/10 blur-2xl" /></div>
          </div>
        ))}
        <div className="relative z-20 flex items-center gap-4 px-5 py-5 min-h-[150px]">
          <div className="flex-1 space-y-1.5">
            <div className="font-display text-xl font-extrabold text-white">{SLIDES[slide].title}</div>
            <div className="text-xs text-slate-300">{SLIDES[slide].sub}</div>
            <div className="mt-2 space-y-1">{SLIDES[slide].badges.map((b) => <div key={b} className="text-[11px] text-slate-200">{b}</div>)}</div>
          </div>
          <div className="shrink-0 opacity-40"><div className="h-20 w-20 rounded-2xl bg-white/10 flex items-center justify-center text-4xl">{SLIDES[slide].emoji}</div></div>
        </div>
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
          {SLIDES.map((_, i) => <button key={i} onClick={() => go(i)} className={`h-1.5 rounded-full transition-all ${i === slide ? 'w-5 bg-neon-orange' : 'w-1.5 bg-white/30'}`} />)}
        </div>
        <button onClick={() => go(slide - 1)} className="absolute right-2 top-1/2 -translate-y-1/2 z-20 grid h-7 w-7 place-items-center rounded-full bg-black/30 text-white backdrop-blur hover:bg-black/50"><ChevronRight className="h-4 w-4" /></button>
        <button onClick={() => go(slide + 1)} className="absolute left-2 top-1/2 -translate-y-1/2 z-20 grid h-7 w-7 place-items-center rounded-full bg-black/30 text-white backdrop-blur hover:bg-black/50"><ChevronLeft className="h-4 w-4" /></button>
      </div>

      {/* Marquee */}
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/8 bg-ink-800/70 px-3 py-2.5 overflow-hidden">
        <Megaphone className="h-4 w-4 shrink-0 text-neon-orange" />
        <div className="overflow-hidden flex-1"><div className="whitespace-nowrap text-xs text-slate-300 font-medium animate-marquee">⭐ شكراً لاستخدامك Baraa Msa &nbsp;|&nbsp; شحن فوري خلال دقائق &nbsp;|&nbsp; أفضل الأسعار &nbsp;|&nbsp; دعم 24/7 &nbsp;|&nbsp; ⭐ شكراً لاستخدامك Baraa Msa &nbsp;|&nbsp; شحن فوري خلال دقائق &nbsp;|&nbsp; أفضل الأسعار &nbsp;|&nbsp; دعم 24/7 &nbsp;|&nbsp; </div></div>
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-800/70 px-4 py-3 focus-within:border-neon-orange/50 transition-colors shadow-card">
        <Search className="h-5 w-5 shrink-0 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن قسم..."
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
      </div>

      {/* Categories */}
      <div className="mb-4 flex rounded-2xl border border-white/10 bg-ink-800/60 p-1 gap-1">
        <CatBtn active={cat === 'all'} onClick={() => setCat('all')}>الكل</CatBtn>
        <CatBtn active={cat === 'games'} onClick={() => setCat('games')}><Flame className="h-3.5 w-3.5 ml-1" /> ألعاب</CatBtn>
        <CatBtn active={cat === 'cards'} onClick={() => setCat('cards')}><Gift className="h-3.5 w-3.5 ml-1" /> بطاقات</CatBtn>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-neon-orange" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-ink-850/60 py-16 text-center"><p className="text-sm text-slate-400">لا توجد نتائج.</p></div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {filtered.map((p, i) => <ProductCard key={p.id} product={p} onClick={onOpenProduct} index={i} />)}
        </div>
      )}
    </div>
  );
}

function CatBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`flex flex-1 items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${active ? 'bg-neon-orange text-ink-950 shadow-neon-orange' : 'text-slate-300 hover:text-white'}`}>
      {children}
    </button>
  );
}
