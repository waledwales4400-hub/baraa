import { useEffect, useState } from 'react';
import { X, Trash2, ShoppingBag, Loader2, Wallet, ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { findProduct } from '@/lib/products';
import { ProductIcon } from './ProductIcon';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenDeposit: () => void;
}

type Phase = 'review' | 'processing' | 'done';

export function CartDrawer({ open, onClose, onRequireAuth, onOpenDeposit }: CartDrawerProps) {
  const { items, total, count, remove, clear } = useCart();
  const { profile, refreshProfile } = useAuth();
  const [phase, setPhase] = useState<Phase>('review');
  const [playerIds, setPlayerIds] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<string | null>(null);

  useEffect(() => {
    if (open) { setPhase('review'); setError(null); }
  }, [open]);

  const checkoutSingle = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const pid = (playerIds[item.id] ?? '').trim();
    if (!pid) { setError('أدخل آيدي اللاعب للعنصر المحدد.'); return; }
    if (profile!.balance < item.price) {
      setError('رصيدك غير كافٍ. قم بالإيداع أولاً.');
      return;
    }
    setCheckoutItem(itemId);
    setPhase('processing');
    try {
      const { data, error: rpcErr } = await supabase.rpc('place_order', {
        p_product_id: item.product_id,
        p_product_name: `${item.product_name} — ${item.package_label}`,
        p_player_id: pid,
        p_amount: item.price,
        p_package_id: item.package_id,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      const res = data as { ok: boolean; error?: string };
      if (!res.ok) throw new Error('فشل الطلب.');
      await remove(item.id);
      await refreshProfile();
      setPhase('done');
      setTimeout(() => setPhase('review'), 1600);
    } catch (e) {
      setPhase('review');
      setError(e instanceof Error ? e.message : 'حدث خطأ.');
    } finally { setCheckoutItem(null); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-end">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={onClose} />
      <div className="relative h-full w-full max-w-md glass-card border-l border-white/10 shadow-drawer animate-slideInLeft overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 px-4 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-neon-orange" />
            <span className="font-display text-lg font-bold text-white">سلة المشتريات</span>
            {count > 0 && <span className="rounded-full bg-neon-orange/20 px-2 py-0.5 text-xs font-bold text-neon-orange">{count}</span>}
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10" aria-label="إغلاق">
            <X className="h-5 w-5" />
          </button>
        </div>

        {phase === 'done' ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <CheckCircle2 className="h-16 w-16 text-neon-green animate-fadeUp" strokeWidth={2.5} />
            <h3 className="mt-4 font-display text-lg font-bold text-white">تم تأكيد الطلب!</h3>
            <p className="mt-2 text-sm text-slate-400">سيتم تنفيذ الشحن خلال دقائق.</p>
            <p className="mt-1 text-xs text-slate-500">رصيدك: {profile?.balance.toFixed(3)} ر.س</p>
          </div>
        ) : !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-12 w-12 text-slate-600" />
            <p className="mt-4 text-sm text-slate-400">سجّل الدخول لاستخدام السلة</p>
            <button onClick={onRequireAuth} className="mt-4 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 px-6 py-2.5 text-sm font-bold text-ink-950">تسجيل الدخول</button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-12 w-12 text-slate-600" />
            <p className="mt-4 text-sm text-slate-400">سلتك فارغة</p>
            <button onClick={onClose} className="mt-4 flex items-center gap-1.5 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/5">
              تصفح المتجر <ArrowLeft className="h-4 w-4" />
            </button>
          </div>
        ) : phase === 'processing' ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-neon-orange" />
            <h3 className="mt-5 font-display text-base font-bold text-white">جاري تنفيذ الطلب...</h3>
          </div>
        ) : (
          <>
            {/* Items */}
            <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-2.5">
              {items.map((item) => {
                const product = findProduct(item.product_id);
                return (
                  <div key={item.id} className="rounded-2xl border border-white/8 bg-ink-900/50 p-3">
                    <div className="flex items-start gap-3">
                      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${product?.gradient ?? 'from-slate-500 to-slate-700'} text-white`}>
                        <ProductIcon icon={product?.icon ?? 'gift'} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-white">{item.product_name}</div>
                        <div className="text-xs text-slate-400">{item.package_label}</div>
                        <div className="mt-0.5 font-display text-sm font-bold text-neon-orange">{item.price.toFixed(2)} ر.س</div>
                      </div>
                      <button onClick={() => remove(item.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400" aria-label="حذف">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {/* player id input */}
                    <div className="mt-2.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={playerIds[item.id] ?? ''}
                        onChange={(e) => setPlayerIds((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder={product?.playerPlaceholder ?? 'أدخل الآيدي'}
                        className="w-full rounded-lg border border-white/10 bg-ink-850/60 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-500 focus:border-neon-orange/50"
                      />
                    </div>
                    <button
                      onClick={() => checkoutSingle(item.id)}
                      disabled={checkoutItem === item.id}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-neon-orange to-amber-500 py-2 text-xs font-bold text-ink-950 transition-transform hover:scale-[1.01] disabled:opacity-60"
                    >
                      {checkoutItem === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}
                      شراء الآن
                    </button>
                  </div>
                );
              })}

              {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}

              <button onClick={clear} className="flex w-full items-center justify-center gap-1.5 py-2 text-xs text-slate-400 hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" /> تفريغ السلة
              </button>
            </div>

            {/* Footer */}
            <div className="border-t border-white/8 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">الإجمالي ({count} عنصر)</span>
                <span className="font-display text-xl font-bold text-neon-orange">{total.toFixed(2)} ر.س</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">رصيدك</span>
                <span className="font-bold text-neon-amber">{profile?.balance.toFixed(3)} ر.س</span>
              </div>
              {profile.balance < total && (
                <button onClick={() => { onClose(); onOpenDeposit(); }} className="w-full rounded-xl border border-neon-green/30 bg-neon-green/5 py-2.5 text-xs font-bold text-neon-green hover:bg-neon-green/10">
                  رصيدك غير كافٍ — أودع الآن
                </button>
              )}
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-neon-green" /> جميع المعاملات آمنة ومشفّرة
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
