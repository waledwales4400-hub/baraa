import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Loader2, Clock, CheckCircle2, XCircle, Trash2, RefreshCw, Search,
  Package, Users, TrendingUp, AlertCircle, Inbox, Wallet, Upload,
  Image as ImageIcon, Edit2, Save, X, Plus, Eye, Tag,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Order, OrderStatus, DepositRequest, DepositStatus } from '@/lib/types';

type AdminTab = 'orders' | 'deposits' | 'products';

const ORDER_LABELS: Record<OrderStatus, string> = { pending: 'قيد التنفيذ', completed: 'تم الشحن', rejected: 'مرفوض' };

export function AdminView() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('orders');

  if (profile && !profile.is_admin) {
    return (
      <div className="mx-auto max-w-md px-4 pt-32 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h1 className="mt-4 font-display text-xl font-bold text-white">لا تملك صلاحية</h1>
        <p className="mt-2 text-sm text-slate-400">صفحة مخصصة للمشرفين.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-3 pt-20 pb-28 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-slate-400">إدارة الطلبات والإيداعات والمنتجات</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex rounded-2xl border border-white/10 bg-ink-850/60 p-1 gap-1">
        <AdminTabBtn active={tab === 'orders'} onClick={() => setTab('orders')} icon={<Package className="h-3.5 w-3.5" />}>طلبات الشحن</AdminTabBtn>
        <AdminTabBtn active={tab === 'deposits'} onClick={() => setTab('deposits')} icon={<Upload className="h-3.5 w-3.5" />}>الإيداعات</AdminTabBtn>
        <AdminTabBtn active={tab === 'products'} onClick={() => setTab('products')} icon={<Tag className="h-3.5 w-3.5" />}>المنتجات</AdminTabBtn>
      </div>

      {tab === 'orders' && <OrdersPanel />}
      {tab === 'deposits' && <DepositsPanel />}
      {tab === 'products' && <ProductsPanel />}
    </div>
  );
}

// ============================================================
// ORDERS PANEL
// ============================================================
function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('orders')
      .select('id, product_id, product_name, player_id, amount, status, created_at, user_id, profiles:user_id(display_name)')
      .order('created_at', { ascending: false });
    const mapped = (data as any[])?.map((r) => ({ ...r, user_display_name: r.profiles?.display_name ?? 'مستخدم' })) as Order[];
    setOrders(mapped ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => orders.filter((o) => {
    if (filter !== 'all' && o.status !== filter) return false;
    if (query.trim()) { const q = query.trim().toLowerCase(); return o.product_name.toLowerCase().includes(q) || o.player_id.toLowerCase().includes(q) || (o.user_display_name ?? '').toLowerCase().includes(q); }
    return true;
  }), [orders, filter, query]);

  const stats = useMemo(() => ({
    pending: orders.filter((o) => o.status === 'pending').length,
    completed: orders.filter((o) => o.status === 'completed').length,
    revenue: orders.filter((o) => o.status === 'completed').reduce((s, o) => s + Number(o.amount), 0),
    total: orders.length,
  }), [orders]);

  const update = async (id: string, status: OrderStatus) => {
    setUpdating(id);
    await supabase.from('orders').update({ status }).eq('id', id);
    setOrders((p) => p.map((o) => (o.id === id ? { ...o, status } : o)));
    setUpdating(null);
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذا الطلب نهائياً؟')) return;
    setDeleting(id);
    await supabase.from('orders').delete().eq('id', id);
    setOrders((p) => p.filter((o) => o.id !== id));
    setDeleting(null);
  };

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Package} label="إجمالي الطلبات" value={stats.total} color="text-neon-orange" />
        <StatCard icon={Clock} label="قيد التنفيذ" value={stats.pending} color="text-amber-400" />
        <StatCard icon={CheckCircle2} label="مكتمل" value={stats.completed} color="text-neon-green" />
        <StatCard icon={TrendingUp} label="الإيرادات" value={`${stats.revenue.toFixed(0)}`} color="text-neon-cyan" />
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex rounded-xl border border-white/10 bg-ink-850/60 p-1">
          {(['all', 'pending', 'completed', 'rejected'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${filter === f ? 'bg-neon-orange text-ink-950' : 'text-slate-300 hover:text-white'}`}>
              {f === 'all' ? 'الكل' : ORDER_LABELS[f]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-850/60 px-3 py-2 focus-within:border-neon-orange/50">
          <Search className="h-4 w-4 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="بحث..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500 sm:w-64" />
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-white/8 bg-ink-850/60">
        {loading ? (
          <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center"><Inbox className="mx-auto h-10 w-10 text-slate-600" /><p className="mt-2 text-sm text-slate-400">لا توجد طلبات.</p></div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-white/8 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3 font-medium">العميل</th><th className="px-4 py-3 font-medium">المنتج</th><th className="px-4 py-3 font-medium">آيدي</th><th className="px-4 py-3 font-medium">المبلغ</th><th className="px-4 py-3 font-medium">الوقت</th><th className="px-4 py-3 font-medium">الحالة</th><th className="px-4 py-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-neon-orange to-amber-500 text-xs font-bold text-ink-950">{(o.user_display_name ?? 'U').charAt(0).toUpperCase()}</div>
                        <span className="font-medium text-white">{o.user_display_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{o.product_name}</td>
                    <td className="px-4 py-3"><span dir="ltr" className="font-mono text-xs text-slate-300">{o.player_id}</span></td>
                    <td className="px-4 py-3"><span className="font-display font-bold text-neon-orange">{Number(o.amount).toFixed(2)}</span><span className="text-xs text-slate-500"> ر.س</span></td>
                    <td className="px-4 py-3 text-xs text-slate-400">{new Date(o.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short' })}<br />{new Date(o.created_at).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="px-4 py-3"><OrderBadge status={o.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {o.status !== 'completed' && <Btn onClick={() => update(o.id, 'completed')} disabled={updating === o.id} title="إكمال" cls="hover:border-neon-green/50 hover:text-neon-green">{updating === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}</Btn>}
                        {o.status !== 'rejected' && <Btn onClick={() => update(o.id, 'rejected')} disabled={updating === o.id} title="رفض" cls="hover:border-amber-500/50 hover:text-amber-400"><XCircle className="h-3.5 w-3.5" /></Btn>}
                        {o.status !== 'pending' && <Btn onClick={() => update(o.id, 'pending')} disabled={updating === o.id} title="إعادة" cls="hover:border-sky-500/50 hover:text-sky-400"><Clock className="h-3.5 w-3.5" /></Btn>}
                        <Btn onClick={() => remove(o.id)} disabled={deleting === o.id} title="حذف" cls="hover:border-red-500/50 hover:text-red-400">{deleting === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// DEPOSITS PANEL
// ============================================================
function DepositsPanel() {
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | DepositStatus>('all');
  const [updating, setUpdating] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [proofView, setProofView] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('deposit_requests')
      .select('id, user_id, amount, method, proof_url, ref_note, status, admin_note, reviewed_at, created_at, profiles:user_id(display_name)')
      .order('created_at', { ascending: false });
    const mapped = (data as any[])?.map((r) => ({ ...r, user_display_name: r.profiles?.display_name ?? 'مستخدم' })) as DepositRequest[];
    setDeposits(mapped ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => deposits.filter((d) => filter === 'all' || d.status === filter), [deposits, filter]);

  const stats = useMemo(() => ({
    pending: deposits.filter((d) => d.status === 'pending').length,
    approved: deposits.filter((d) => d.status === 'approved').length,
    totalAmount: deposits.filter((d) => d.status === 'pending').reduce((s, d) => s + Number(d.amount), 0),
    total: deposits.length,
  }), [deposits]);

  const approve = async (id: string) => {
    setUpdating(id);
    const { error } = await supabase.rpc('approve_deposit', { p_deposit_id: id, p_note: note.trim() || 'تم' });
    if (error) { alert('فشل: ' + error.message); setUpdating(null); return; }
    setDeposits((p) => p.map((d) => (d.id === id ? { ...d, status: 'approved', admin_note: note.trim() } : d)));
    setNote(''); setUpdating(null);
  };

  const reject = async (id: string) => {
    setUpdating(id);
    const { error } = await supabase.rpc('reject_deposit', { p_deposit_id: id, p_note: note.trim() || 'مرفوض' });
    if (error) { alert('فشل: ' + error.message); setUpdating(null); return; }
    setDeposits((p) => p.map((d) => (d.id === id ? { ...d, status: 'rejected', admin_note: note.trim() } : d)));
    setNote(''); setUpdating(null);
  };

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Upload} label="إجمالي الإيداعات" value={stats.total} color="text-neon-orange" />
        <StatCard icon={Clock} label="قيد المراجعة" value={stats.pending} color="text-amber-400" />
        <StatCard icon={CheckCircle2} label="مقبول" value={stats.approved} color="text-neon-green" />
        <StatCard icon={Wallet} label="قيد الانتظار" value={`${stats.totalAmount.toFixed(0)} ر.س`} color="text-neon-cyan" />
      </div>

      <div className="mt-4 flex rounded-xl border border-white/10 bg-ink-850/60 p-1 w-fit">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${filter === f ? 'bg-neon-orange text-ink-950' : 'text-slate-300 hover:text-white'}`}>
            {f === 'all' ? 'الكل' : f === 'pending' ? 'قيد المراجعة' : f === 'approved' ? 'مقبول' : 'مرفوض'}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-3">
        {loading ? (
          <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center"><Inbox className="mx-auto h-10 w-10 text-slate-600" /><p className="mt-2 text-sm text-slate-400">لا توجد طلبات إيداع.</p></div>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className="rounded-2xl border border-white/8 bg-ink-850/60 p-4">
              <div className="flex items-start gap-3">
                {/* proof thumbnail */}
                {d.proof_url ? (
                  <button onClick={() => setProofView(d.proof_url!)} className="shrink-0">
                    <img src={d.proof_url} alt="إثبات الدفع" className="h-16 w-16 rounded-xl object-cover border border-white/10 hover:border-neon-orange/50" />
                  </button>
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-white/5 text-slate-500"><ImageIcon className="h-6 w-6" /></div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-neon-orange">{Number(d.amount).toFixed(2)} ر.س</span>
                    <DepositBadge status={d.status} />
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {d.user_display_name} • {methodLabel(d.method)} • {new Date(d.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  {d.ref_note && <div className="mt-1 text-xs text-slate-500">مرجع: {d.ref_note}</div>}
                  {d.admin_note && d.status !== 'pending' && <div className="mt-1 text-xs text-slate-500">ملاحظة: {d.admin_note}</div>}
                </div>
              </div>

              {/* Actions */}
              {d.status === 'pending' && (
                <div className="mt-3 border-t border-white/5 pt-3">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="ملاحظة (اختياري)"
                    className="mb-2 w-full rounded-lg border border-white/10 bg-ink-900/60 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-500 focus:border-neon-orange/50"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => approve(d.id)} disabled={updating === d.id}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-neon-green/15 py-2 text-xs font-bold text-neon-green transition-colors hover:bg-neon-green/25 disabled:opacity-50">
                      {updating === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      قبول وإضافة الرصيد
                    </button>
                    <button onClick={() => reject(d.id)} disabled={updating === d.id}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-500/15 py-2 text-xs font-bold text-red-400 transition-colors hover:bg-red-500/25 disabled:opacity-50">
                      <XCircle className="h-3.5 w-3.5" /> رفض
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Proof viewer modal */}
      {proofView && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={() => setProofView(null)}>
          <div className="absolute inset-0 bg-ink-950/90" />
          <div className="relative max-w-2xl">
            <button onClick={() => setProofView(null)} className="absolute -top-10 left-0 grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20"><X className="h-4 w-4" /></button>
            <img src={proofView} alt="إثبات الدفع" className="max-h-[80vh] rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// PRODUCTS PANEL
// ============================================================
interface DBProduct {
  id: string; name: string; tagline: string; category: string;
  icon: string; gradient: string; glow: string; player_label: string;
  player_placeholder: string; is_active: boolean; sort_order: number;
}
interface DBPackage {
  id: string; product_id: string; label: string; price: number;
  popular: boolean; is_active: boolean;
}

function ProductsPanel() {
  const [products, setProducts] = useState<DBProduct[]>([]);
  const [packages, setPackages] = useState<DBPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editPkg, setEditPkg] = useState<DBPackage | null>(null);
  const [editProd, setEditProd] = useState<DBProduct | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, kRes] = await Promise.all([
      supabase.from('products').select('*').order('sort_order'),
      supabase.from('product_packages').select('*').order('sort_order'),
    ]);
    setProducts((pRes.data as DBProduct[]) ?? []);
    setPackages((kRes.data as DBPackage[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleProduct = async (p: DBProduct) => {
    await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_active: !x.is_active } : x)));
  };

  const togglePackage = async (k: DBPackage) => {
    await supabase.from('product_packages').update({ is_active: !k.is_active }).eq('id', k.id);
    setPackages((prev) => prev.map((x) => (x.id === k.id ? { ...x, is_active: !x.is_active } : x)));
  };

  const savePackage = async () => {
    if (!editPkg) return;
    await supabase.from('product_packages').update({ label: editPkg.label, price: editPkg.price, popular: editPkg.popular }).eq('id', editPkg.id);
    setPackages((prev) => prev.map((x) => (x.id === editPkg.id ? editPkg : x)));
    setEditPkg(null);
  };

  const saveProduct = async () => {
    if (!editProd) return;
    await supabase.from('products').update({ name: editProd.name, tagline: editProd.tagline, player_label: editProd.player_label, player_placeholder: editProd.player_placeholder }).eq('id', editProd.id);
    setProducts((prev) => prev.map((x) => (x.id === editProd.id ? editProd : x)));
    setEditProd(null);
  };

  if (loading) return <div className="mt-8 py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>;

  return (
    <div className="mt-4 space-y-4">
      {products.map((p) => {
        const pkgs = packages.filter((k) => k.product_id === p.id);
        return (
          <div key={p.id} className="rounded-2xl border border-white/8 bg-ink-850/60 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${p.gradient} text-white text-xs font-bold`}>{p.name.charAt(0)}</div>
                <div>
                  <div className="text-sm font-bold text-white">{p.name}</div>
                  <div className="text-[11px] text-slate-400">{p.tagline} • {p.category === 'games' ? 'ألعاب' : 'بطاقات'}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setEditProd(p)} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-400 hover:text-neon-orange" title="تعديل"><Edit2 className="h-3.5 w-3.5" /></button>
                <button onClick={() => toggleProduct(p)} className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${p.is_active ? 'bg-neon-green/15 text-neon-green' : 'bg-red-500/15 text-red-400'}`}>
                  {p.is_active ? 'مفعّل' : 'معطّل'}
                </button>
              </div>
            </div>

            {/* Packages */}
            <div className="mt-3 space-y-1.5">
              {pkgs.map((k) => (
                <div key={k.id} className="flex items-center gap-2 rounded-lg border border-white/5 bg-ink-900/40 px-3 py-2">
                  <span className="flex-1 text-xs text-white">{k.label}</span>
                  <span className="font-display text-xs font-bold text-neon-orange">{Number(k.price).toFixed(2)} ر.س</span>
                  {k.popular && <span className="rounded bg-neon-amber/20 px-1.5 py-0.5 text-[9px] font-bold text-neon-amber">مميز</span>}
                  <button onClick={() => setEditPkg(k)} className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 text-slate-400 hover:text-neon-orange" title="تعديل"><Edit2 className="h-3 w-3" /></button>
                  <button onClick={() => togglePackage(k)} className={`rounded px-2 py-0.5 text-[9px] font-bold ${k.is_active ? 'bg-neon-green/15 text-neon-green' : 'bg-red-500/15 text-red-400'}`}>
                    {k.is_active ? '✓' : '✕'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Edit package modal */}
      {editPkg && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/80" onClick={() => setEditPkg(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-card animate-fadeUp">
            <h3 className="font-display text-lg font-bold text-white">تعديل الباقة</h3>
            <div className="mt-4 space-y-3">
              <label className="block"><span className="text-xs text-slate-400">الاسم</span>
                <input value={editPkg.label} onChange={(e) => setEditPkg({ ...editPkg, label: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
              <label className="block"><span className="text-xs text-slate-400">السعر (ر.س)</span>
                <input type="number" value={editPkg.price} onChange={(e) => setEditPkg({ ...editPkg, price: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={editPkg.popular} onChange={(e) => setEditPkg({ ...editPkg, popular: e.target.checked })} className="accent-neon-orange" /><span className="text-xs text-slate-300">باقة مميزة</span></label>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={savePackage} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-2.5 text-sm font-bold text-ink-950"><Save className="h-4 w-4" /> حفظ</button>
              <button onClick={() => setEditPkg(null)} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit product modal */}
      {editProd && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/80" onClick={() => setEditProd(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-ink-850 p-5 shadow-card animate-fadeUp">
            <h3 className="font-display text-lg font-bold text-white">تعديل المنتج</h3>
            <div className="mt-4 space-y-3">
              <label className="block"><span className="text-xs text-slate-400">الاسم</span>
                <input value={editProd.name} onChange={(e) => setEditProd({ ...editProd, name: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
              <label className="block"><span className="text-xs text-slate-400">الوصف</span>
                <input value={editProd.tagline} onChange={(e) => setEditProd({ ...editProd, tagline: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
              <label className="block"><span className="text-xs text-slate-400">حقل اللاعب (تسمية)</span>
                <input value={editProd.player_label} onChange={(e) => setEditProd({ ...editProd, player_label: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
              <label className="block"><span className="text-xs text-slate-400">حقل اللاعب (نص تجريبي)</span>
                <input value={editProd.player_placeholder} onChange={(e) => setEditProd({ ...editProd, player_placeholder: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-sm text-white outline-none focus:border-neon-orange/50" />
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={saveProduct} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-2.5 text-sm font-bold text-ink-950"><Save className="h-4 w-4" /> حفظ</button>
              <button onClick={() => setEditProd(null)} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Shared helpers
// ============================================================
function AdminTabBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${active ? 'bg-neon-orange text-ink-950 shadow-neon-orange' : 'text-slate-300 hover:text-white'}`}>
      {icon} {children}
    </button>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number | string; color: string }) {
  return <div className="rounded-2xl border border-white/8 bg-ink-850/60 p-4"><Icon className={`h-5 w-5 ${color}`} /><div className="mt-2 font-display text-2xl font-extrabold text-white">{value}</div><div className="text-xs text-slate-400">{label}</div></div>;
}

function OrderBadge({ status }: { status: OrderStatus }) {
  const m = { pending: { c: 'bg-amber-500/10 text-amber-400', l: ORDER_LABELS.pending, i: Clock }, completed: { c: 'bg-neon-green/10 text-neon-green', l: ORDER_LABELS.completed, i: CheckCircle2 }, rejected: { c: 'bg-red-500/10 text-red-400', l: ORDER_LABELS.rejected, i: XCircle } }[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${m.c}`}><m.i className="h-3 w-3" />{m.l}</span>;
}

function DepositBadge({ status }: { status: DepositStatus }) {
  if (status === 'approved') return <span className="inline-flex items-center gap-1 rounded-full bg-neon-green/10 px-2.5 py-1 text-[11px] font-bold text-neon-green"><CheckCircle2 className="h-3 w-3" /> مقبول</span>;
  if (status === 'rejected') return <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-bold text-red-400"><XCircle className="h-3 w-3" /> مرفوض</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-400"><Clock className="h-3 w-3" /> قيد المراجعة</span>;
}

function methodLabel(m: string): string {
  return { card: 'بطاقة بنكية', bank: 'تحويل بنكي', crypto: 'عملات رقمية', wallet: 'محفظة رقمية' }[m] ?? m;
}

function Btn({ onClick, disabled, title, children, cls }: { onClick: () => void; disabled?: boolean; title: string; children: React.ReactNode; cls?: string }) {
  return <button onClick={onClick} disabled={disabled} title={title} className={`grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-400 transition-colors disabled:opacity-50 ${cls ?? ''}`}>{children}</button>;
}
