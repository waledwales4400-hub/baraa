import { useState } from 'react';
import { X, Check, Loader2, Wallet, AlertCircle, ShoppingBag, ShieldCheck, Clock, Zap } from 'lucide-react';
import type { Product, ProductPackage } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { ProductIcon } from './ProductIcon';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenCart: () => void;
}

type Action = 'buy' | 'cart';

export function ProductDetailModal({ product, onClose, onRequireAuth, onOpenCart }: ProductDetailModalProps) {
  const { profile, refreshProfile } = useAuth();
  const { add } = useCart();
  const [pkg, setPkg] = useState<ProductPackage | null>(null);
  const [playerId, setPlayerId] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; balance: number } | null>(null);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const pidValid = validatePlayerId(product.id, playerId);
  const showPidErr = touched && !pidValid;

  const close = () => {
    setPkg(null); setPlayerId(''); setTouched(false);
    setError(null); setDone(null); setBusy(false); setAdded(false);
    onClose();
  };

  const handleAddToCart = async () => {
    if (!profile) { onRequireAuth(); return; }
    if (!pkg) return;
    setTouched(true);
    if (!pidValid) return;
    await add({
      product_id: product.id,
      product_name: product.name,
      package_id: pkg.id,
      package_label: pkg.label,
      price: pkg.price,
    });
    setAdded(true);
    setTimeout(() => { setAdded(false); }, 1800);
  };

  const handleBuyNow = async () => {
    if (!profile) { onRequireAuth(); return; }
    if (!pkg) return;
    setTouched(true);
    if (!pidValid) return;
    if (profile.balance < pkg.price) {
      setError('رصيدك غير كافٍ. يرجى الإيداع أولاً.');
      return;
    }
    setBusy(true); setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('place_order', {
        p_product_id: product.id,
        p_product_name: `${product.name} — ${pkg.label}`,
        p_player_id: playerId.trim(),
        p_amount: pkg.price,
        p_package_id: pkg.id,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      const res = data as { ok: boolean; order_id?: string; new_balance?: number; error?: string };
      if (!res.ok) {
        throw new Error(res.error === 'insufficient_balance' ? 'رصيدك غير كافٍ.' : 'فشل إنشاء الطلب.');
      }
      await refreshProfile();
      setDone({ id: res.order_id!, balance: res.new_balance! });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ.');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={close} />
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto scrollbar-thin rounded-2xl border border-white/10 bg-ink-850 shadow-card animate-fadeUp">
        {/* Banner */}
        <div className="relative h-28 overflow-hidden">
          <div className={`absolute inset-0 bg-gradient-to-br ${product.gradient} opacity-90`} />
          <div className="absolute inset-0 grid-overlay opacity-30" />
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
          <button onClick={close} className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-black/30 text-white hover:bg-black/50" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 right-4 flex items-center gap-2">
            <ProductIcon icon={product.icon} className="h-9 w-9 text-white drop-shadow" />
            <div>
              <div className="font-display text-lg font-bold text-white drop-shadow">{product.name}</div>
              <div className="text-[11px] text-white/80">{product.tagline}</div>
            </div>
          </div>
        </div>

        {done ? (
          <div className="px-6 py-10 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-neon-green/15 text-neon-green shadow-neon-green animate-fadeUp">
              <Check className="h-8 w-8" strokeWidth={3} />
            </div>
            <h3 className="mt-5 font-display text-lg font-bold text-white">تم استلام طلبك!</h3>
            <p className="mt-2 text-sm text-slate-400">رقم الطلب: <span className="font-mono text-neon-green">{done.id.slice(0, 8)}</span></p>
            <p className="mt-1 text-sm text-slate-400">رصيدك: <span className="font-semibold text-white">{done.balance.toFixed(3)} ر.س</span></p>
            <p className="mt-3 text-xs text-slate-500 flex items-center justify-center gap-1">
              <Clock className="h-3.5 w-3.5" /> سيتم الشحن خلال دقائق
            </p>
            <button onClick={close} className="mt-6 rounded-xl bg-white/10 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15">حسناً</button>
          </div>
        ) : (
          <div className="space-y-4 p-5">
            {/* Packages */}
            <div>
              <SectionTitle>اختر الباقة</SectionTitle>
              <div className="grid grid-cols-2 gap-2">
                {product.packages.map((p) => {
                  const active = pkg?.id === p.id;
                  return (
                    <button key={p.id} onClick={() => setPkg(p)}
                      className={`relative overflow-hidden rounded-xl border p-3 text-right transition-all ${
                        active ? 'border-neon-orange bg-neon-orange/5 shadow-neon-orange' : 'border-white/10 bg-ink-900/40 hover:border-white/20'
                      }`}>
                      {active && <span className="absolute top-2 left-2 grid h-5 w-5 place-items-center rounded-full bg-neon-orange text-ink-950"><Check className="h-3 w-3" strokeWidth={3} /></span>}
                      {p.popular && <span className="absolute top-1.5 right-2 rounded bg-neon-amber/90 px-1 py-0.5 text-[8px] font-bold text-ink-950">الأكثر مبيعاً</span>}
                      <div className="text-xs font-semibold text-white mt-1">{p.label}</div>
                      <div className="mt-1 font-display text-base font-bold text-neon-orange">{p.price.toFixed(2)} <span className="text-[10px] text-slate-400">ر.س</span></div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Player ID */}
            <div>
              <SectionTitle>{product.playerLabel}</SectionTitle>
              <div className={`flex items-center gap-2 rounded-xl border bg-ink-900/60 px-3 py-3 transition-colors ${
                showPidErr ? 'border-red-500/50' : pidValid ? 'border-neon-green/50 shadow-neon-green' : 'border-white/10 focus-within:border-neon-orange/50'
              }`}>
                <input type="text" dir="ltr" value={playerId} onChange={(e) => setPlayerId(e.target.value)} onBlur={() => setTouched(true)}
                  placeholder={product.playerPlaceholder} className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
                {pidValid && <Check className="h-4 w-4 text-neon-green" />}
                {showPidErr && <AlertCircle className="h-4 w-4 text-red-400" />}
              </div>
              {showPidErr && <p className="mt-1.5 text-xs text-red-400">{pidErrorText(product.id)}</p>}
              {pidValid && <p className="mt-1.5 text-xs text-neon-green/80">الإدخال صالح ✓</p>}
            </div>

            {/* Balance display */}
            <div>
              <SectionTitle>الدفع من الرصيد</SectionTitle>
              <div className={`flex items-center gap-3 rounded-xl border p-3 ${profile && profile.balance >= (pkg?.price ?? 0) ? 'border-neon-green/40 bg-neon-green/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <Wallet className={`h-5 w-5 ${profile && profile.balance >= (pkg?.price ?? 0) ? 'text-neon-green' : 'text-red-400'}`} />
                <div className="flex-1">
                  <div className="text-xs font-semibold text-white">رصيدك المتاح</div>
                  <div className="text-[10px] text-slate-400">{profile ? `${profile.balance.toFixed(2)} ر.س` : 'سجّل الدخول'}</div>
                </div>
                {pkg && profile && profile.balance < pkg.price && (
                  <span className="text-[10px] font-bold text-red-400">ناقص {(pkg.price - profile.balance).toFixed(2)} ر.س</span>
                )}
              </div>
            </div>

            {/* Summary */}
            {pkg && (
              <div className="flex items-center justify-between rounded-xl border border-white/5 bg-ink-900/50 px-4 py-3">
                <span className="text-sm text-slate-400">الإجمالي</span>
                <span className="font-display text-lg font-bold text-neon-orange">{pkg.price.toFixed(2)} ر.س</span>
              </div>
            )}

            {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={handleAddToCart} disabled={!pkg || added}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white transition-all hover:bg-white/10 disabled:opacity-50">
                {added ? <><Check className="h-4 w-4 text-neon-green" /> أُضيفت</> : <><ShoppingBag className="h-4 w-4" /> أضف للسلة</>}
              </button>
              <button onClick={handleBuyNow} disabled={!pkg || busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-3 text-sm font-bold text-ink-950 shadow-neon-orange transition-all hover:scale-[1.02] disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" fill="currentColor" />}
                شراء الآن
              </button>
            </div>

            {added && (
              <button onClick={() => { close(); onOpenCart(); }} className="w-full rounded-xl border border-neon-green/30 bg-neon-green/5 py-2.5 text-xs font-bold text-neon-green hover:bg-neon-green/10">
                عرض السلة ←
              </button>
            )}

            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-neon-green" /> دفع آمن</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-neon-amber" /> تسليم فوري</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{children}</h4>;
}



function validatePlayerId(id: string, v: string): boolean {
  const val = v.trim();
  if (!val) return false;
  if (['googleplay', 'steam', 'itunes', 'psn', 'netflix', 'shield'].includes(id)) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  if (id === 'valorant') return /^[A-Za-z0-9]{3,16}#[A-Za-z0-9]{2,5}$/.test(val);
  if (id === 'fortnite') return val.length >= 4 && /^[A-Za-z0-9_-]+$/.test(val);
  return /^\d{6,}$/.test(val);
}

function pidErrorText(id: string): string {
  if (['googleplay', 'steam', 'itunes', 'psn', 'netflix', 'shield'].includes(id)) return 'أدخل بريداً إلكترونياً صحيحاً.';
  if (id === 'valorant') return 'الصيغة: اسم#TAG.';
  if (id === 'fortnite') return 'أدخل Epic ID صحيح.';
  return 'آيدي اللاعب رقم لا يقل عن 6 خانات.';
}
