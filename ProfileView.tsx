import { useCallback, useEffect, useState } from 'react';
import { Wallet, Plus, Receipt, Clock, CheckCircle2, XCircle, History, Loader2, Trophy, ShieldCheck, TrendingUp, TrendingDown, Upload, ArrowDownLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { findProduct } from '@/lib/products';
import { ProductIcon } from '@/components/ProductIcon';
import type { Order, Transaction, DepositRequest } from '@/lib/types';

interface ProfileViewProps {
  onOpenDeposit: () => void;
}

const LEVELS = [
  { id: 'bronze', label: 'برونزي', icon: '🥉', color: 'text-amber-700' },
  { id: 'silver', label: 'فضي', icon: '🥈', color: 'text-slate-300' },
  { id: 'gold', label: 'ذهبي', icon: '🥇', color: 'text-amber-400' },
  { id: 'diamond', label: 'ماسي', icon: '💎', color: 'text-cyan-300' },
];

export function ProfileView({ onOpenDeposit }: ProfileViewProps) {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'orders' | 'balance' | 'deposits'>('orders');

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const [oRes, tRes, dRes] = await Promise.all([
      supabase.from('orders').select('id, product_id, product_name, player_id, amount, status, created_at')
        .eq('user_id', profile.id).order('created_at', { ascending: false }),
      supabase.rpc('get_balance_log', { p_limit: 30 }),
      supabase.from('deposit_requests').select('id, amount, method, proof_url, ref_note, status, admin_note, created_at, reviewed_at')
        .eq('user_id', profile.id).order('created_at', { ascending: false }),
    ]);
    setOrders((oRes.data as Order[]) ?? []);
    setTxns((tRes.data as Transaction[]) ?? []);
    setDeposits((dRes.data as DepositRequest[]) ?? []);
    setLoading(false);
  }, [profile]);

  useEffect(() => { load(); }, [load]);
  if (!profile) return null;

  const completed = orders.filter((o) => o.status === 'completed').length;
  const totalSpent = orders.reduce((s, o) => s + Number(o.amount), 0);
  const level = LEVELS.find((l) => l.id === profile.level) ?? LEVELS[0];

  return (
    <div className="mx-auto max-w-3xl px-3 pb-28 pt-4 sm:px-4">
      {/* Profile header */}
      <div className="rounded-2xl border border-white/8 bg-gradient-to-br from-ink-850 to-ink-900 p-5">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-neon-orange to-amber-500 text-2xl font-extrabold text-ink-950">
            {profile.display_name.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-xl font-bold text-white">{profile.display_name}</span>
              {profile.is_admin && <ShieldCheck className="h-5 w-5 shrink-0 text-neon-green" />}
            </div>
            <div className={`mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-0.5 text-xs font-bold ${level.color}`}>
              <span>{level.icon}</span> عضو {level.label}
            </div>
          </div>
        </div>
      </div>

      {/* Balance card */}
      <div className="mt-3 rounded-2xl border border-neon-orange/20 bg-gradient-to-br from-neon-orange/10 to-ink-850 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-neon-orange">
            <Wallet className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">رصيدك الحالي</span>
          </div>
          <button onClick={onOpenDeposit} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 px-3 py-1.5 text-xs font-bold text-ink-950 transition-transform hover:scale-105">
            <Plus className="h-3.5 w-3.5" strokeWidth={3} /> إيداع
          </button>
        </div>
        <div className="mt-3 font-display text-3xl font-extrabold text-white">
          {profile.balance.toFixed(3)} <span className="text-base text-slate-400">ر.س</span>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat icon={Receipt} label="الطلبات" value={orders.length} />
        <Stat icon={CheckCircle2} label="مكتمل" value={completed} />
        <Stat icon={Trophy} label="أنفقت" value={totalSpent.toFixed(0)} />
      </div>

      {/* Tabs */}
      <div className="mt-4 flex rounded-2xl border border-white/10 bg-ink-800/60 p-1 gap-1">
        <TabBtn active={tab === 'orders'} onClick={() => setTab('orders')}>الطلبات</TabBtn>
        <TabBtn active={tab === 'balance'} onClick={() => setTab('balance')}>سجل الرصيد</TabBtn>
        <TabBtn active={tab === 'deposits'} onClick={() => setTab('deposits')}>الإيداعات</TabBtn>
      </div>

      {/* Orders tab */}
      {tab === 'orders' && (
        <div className="mt-3 rounded-2xl border border-white/8 bg-ink-850/60 p-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-neon-orange" />
            <h2 className="font-display text-lg font-bold text-white">سجل الطلبات</h2>
          </div>
          {loading ? (
            <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">لا توجد طلبات بعد.</div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {orders.map((o) => {
                const product = findProduct(o.product_id);
                return (
                  <div key={o.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/40 p-3">
                    <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${product?.gradient ?? 'from-slate-500 to-slate-700'} text-white`}>
                      <ProductIcon icon={product?.icon ?? 'gift'} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{o.product_name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                        <span className="truncate" dir="ltr">{o.player_id}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(o.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="font-display text-sm font-bold text-neon-orange">{Number(o.amount).toFixed(2)} ر.س</div>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Balance tab */}
      {tab === 'balance' && (
        <div className="mt-3 rounded-2xl border border-white/8 bg-ink-850/60 p-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-neon-orange" />
            <h2 className="font-display text-lg font-bold text-white">سجل حركات الرصيد</h2>
          </div>
          {loading ? (
            <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
          ) : txns.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">لا توجد حركات بعد.</div>
          ) : (
            <div className="mt-3 space-y-2">
              {txns.map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/40 p-3">
                  <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${t.type === 'deposit' ? 'bg-neon-green/15 text-neon-green' : 'bg-neon-orange/15 text-neon-orange'}`}>
                    {t.type === 'deposit' ? <ArrowDownLeft className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-white">{t.description}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{new Date(t.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                  <div className="text-left">
                    <div className={`font-display text-sm font-bold ${Number(t.amount) >= 0 ? 'text-neon-green' : 'text-neon-orange'}`}>
                      {Number(t.amount) >= 0 ? '+' : ''}{Number(t.amount).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">الرصيد: {Number(t.balance_after).toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Deposits tab */}
      {tab === 'deposits' && (
        <div className="mt-3 rounded-2xl border border-white/8 bg-ink-850/60 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-neon-orange" />
              <h2 className="font-display text-lg font-bold text-white">طلبات الإيداع</h2>
            </div>
            <button onClick={onOpenDeposit} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 px-3 py-1.5 text-xs font-bold text-ink-950 transition-transform hover:scale-105">
              <Plus className="h-3.5 w-3.5" strokeWidth={3} /> إيداع جديد
            </button>
          </div>
          {loading ? (
            <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
          ) : deposits.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">لا توجد طلبات إيداع بعد.</div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {deposits.map((d) => (
                <div key={d.id} className="rounded-xl border border-white/5 bg-ink-900/40 p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {d.proof_url && <img src={d.proof_url} alt="إثبات" className="h-12 w-12 rounded-lg object-cover border border-white/10" />}
                      <div>
                        <div className="font-display text-sm font-bold text-neon-orange">{Number(d.amount).toFixed(2)} ر.س</div>
                        <div className="text-[10px] text-slate-400">{methodLabel(d.method)} • {new Date(d.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short' })}</div>
                      </div>
                    </div>
                    <DepositBadge status={d.status} />
                  </div>
                  {d.ref_note && <div className="mt-2 text-xs text-slate-400">مرجع: {d.ref_note}</div>}
                  {d.admin_note && d.status !== 'pending' && <div className="mt-1 text-xs text-slate-500">ملاحظة الإدارة: {d.admin_note}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-ink-850/60 p-3 text-center">
      <Icon className="mx-auto h-5 w-5 text-neon-orange" />
      <div className="mt-1.5 font-display text-lg font-extrabold text-white">{value}</div>
      <div className="text-[10px] text-slate-400">{label}</div>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`flex flex-1 items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${active ? 'bg-neon-orange text-ink-950 shadow-neon-orange' : 'text-slate-300 hover:text-white'}`}>
      {children}
    </button>
  );
}

function DepositBadge({ status }: { status: string }) {
  if (status === 'approved') return <span className="inline-flex items-center gap-1 rounded-full bg-neon-green/10 px-2 py-0.5 text-[10px] font-bold text-neon-green"><CheckCircle2 className="h-3 w-3" /> مقبول</span>;
  if (status === 'rejected') return <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-400"><XCircle className="h-3 w-3" /> مرفوض</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-400"><Clock className="h-3 w-3" /> قيد المراجعة</span>;
}

function methodLabel(m: string): string {
  return { card: 'بطاقة بنكية', bank: 'تحويل بنكي', crypto: 'عملات رقمية', wallet: 'محفظة رقمية' }[m] ?? m;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'completed') return <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-neon-green/10 px-2 py-0.5 text-[10px] font-bold text-neon-green"><CheckCircle2 className="h-3 w-3" /> تم الشحن</span>;
  if (status === 'rejected') return <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-400"><XCircle className="h-3 w-3" /> مرفوض</span>;
  return <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-400"><Clock className="h-3 w-3" /> قيد التنفيذ</span>;
}
