import { useState } from 'react';
import { X, Wallet, Upload, Loader2, CheckCircle2, ShieldCheck, CreditCard, Landmark, Bitcoin, Smartphone, FileText, ImageIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { DepositMethod } from '@/lib/types';

interface DepositModalProps {
  open: boolean;
  onClose: () => void;
}

const METHODS = [
  { id: 'card' as const, label: 'بطاقة بنكية', sub: 'Visa / Mastercard / Mada', icon: CreditCard, color: 'text-neon-orange' },
  { id: 'bank' as const, label: 'تحويل بنكي', sub: 'حوالة محلية / دولية', icon: Landmark, color: 'text-neon-cyan' },
  { id: 'crypto' as const, label: 'عملات رقمية', sub: 'USDT / BTC / ETH', icon: Bitcoin, color: 'text-neon-amber' },
  { id: 'wallet' as const, label: 'محفظة رقمية', sub: 'STC Pay / Apple Pay', icon: Smartphone, color: 'text-neon-green' },
];

const PRESETS = [10, 25, 50, 100, 200, 500];

export function DepositModal({ open, onClose }: DepositModalProps) {
  const { profile } = useAuth();
  const [amount, setAmount] = useState<number | null>(25);
  const [custom, setCustom] = useState('');
  const [method, setMethod] = useState<DepositMethod>('card');
  const [refNote, setRefNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!open) return null;

  const finalAmount = custom ? Number(custom) : amount ?? 0;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('حجم الصورة يجب أن يكون أقل من 5 ميجابايت.'); return; }
    setError(null);
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const submit = async () => {
    if (!profile) return;
    if (finalAmount <= 0) { setError('أدخل مبلغاً صحيحاً.'); return; }
    if (!proofFile) { setError('يرجى رفع صورة إثبات الدفع.'); return; }
    setError(null);
    setSubmitting(true);

    try {
      const ext = proofFile.name.split('.').pop() || 'jpg';
      const fileName = `${profile.id}/${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('deposit-proofs')
        .upload(fileName, proofFile, { cacheControl: '3600', upsert: false });

      if (uploadErr) throw new Error('فشل رفع الصورة: ' + uploadErr.message);

      const { data: urlData } = supabase.storage.from('deposit-proofs').getPublicUrl(fileName);

      const { error: insertErr } = await supabase.from('deposit_requests').insert({
        user_id: profile.id,
        amount: finalAmount,
        method,
        proof_url: urlData.publicUrl,
        ref_note: refNote.trim(),
        status: 'pending',
      });

      if (insertErr) throw new Error('فشل حفظ الطلب: ' + insertErr.message);

      setDone(true);
      setTimeout(() => {
        setDone(false); setAmount(25); setCustom(''); setRefNote('');
        setProofFile(null); setProofPreview(null); onClose();
      }, 2200);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ غير متوقع.');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={submitting ? undefined : onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-ink-850 shadow-card animate-fadeUp max-h-[92vh] overflow-y-auto scrollbar-thin">
        {/* Header */}
        <div className="relative h-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-l from-neon-orange/40 to-amber-500/20" />
          <div className="absolute inset-0 grid-overlay opacity-30" />
          {!submitting && !done && (
            <button onClick={onClose} className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20" aria-label="إغلاق">
              <X className="h-4 w-4" />
            </button>
          )}
          <div className="absolute bottom-3 right-4 flex items-center gap-2 text-white">
            <Wallet className="h-5 w-5 text-neon-orange" />
            <span className="font-display text-lg font-bold">إيداع الرصيد</span>
          </div>
        </div>

        {done ? (
          <div className="px-6 py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-neon-green animate-fadeUp" strokeWidth={2.5} />
            <h3 className="mt-4 font-display text-lg font-bold text-white">تم إرسال طلب الإيداع!</h3>
            <p className="mt-2 text-sm text-slate-400">
              طلبك قيد المراجعة من قبل الإدارة. سيتم إضافة الرصيد تلقائياً عند الموافقة.
            </p>
            <p className="mt-2 text-xs text-neon-amber">المبلغ: {finalAmount} ر.س — {METHODS.find((m) => m.id === method)?.label}</p>
          </div>
        ) : (
          <div className="space-y-4 p-5">
            {/* current balance */}
            <div className="flex items-center justify-between rounded-xl border border-white/8 bg-ink-900/50 px-4 py-3">
              <span className="text-xs text-slate-400">الرصيد الحالي</span>
              <span className="font-display text-base font-bold text-neon-amber">{profile?.balance.toFixed(3)} ر.س</span>
            </div>

            {/* payment method */}
            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">طريقة الدفع</div>
              <div className="grid grid-cols-2 gap-2">
                {METHODS.map((m) => {
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-right transition-all ${
                        active ? 'border-neon-orange/60 bg-neon-orange/5 shadow-neon-orange' : 'border-white/10 bg-ink-900/40 hover:border-white/20'
                      }`}
                    >
                      <m.icon className={`h-5 w-5 ${active ? m.color : 'text-slate-400'}`} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs font-semibold text-white truncate">{m.label}</span>
                        <span className="block text-[10px] text-slate-400 truncate">{m.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* amount presets */}
            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">اختر مبلغ الإيداع</div>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((amt) => (
                  <button
                    key={amt}
                    onClick={() => { setAmount(amt); setCustom(''); }}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition-all ${
                      !custom && amount === amt ? 'border-neon-orange bg-neon-orange/10 text-neon-orange shadow-neon-orange'
                      : 'border-white/10 text-slate-200 hover:border-white/20'
                    }`}
                  >
                    {amt}
                  </button>
                ))}
              </div>
            </div>

            {/* custom amount */}
            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">أو أدخل مبلغاً مخصصاً</div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 focus-within:border-neon-orange/50 transition-colors">
                <input
                  type="number"
                  min="1"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="مبلغ مخصص"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                />
                <span className="text-xs text-slate-400">ر.س</span>
              </div>
            </div>

            {/* reference note */}
            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">رقم العملية / ملاحظة (اختياري)</div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 focus-within:border-neon-orange/50 transition-colors">
                <FileText className="h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={refNote}
                  onChange={(e) => setRefNote(e.target.value)}
                  placeholder="رقم حوالة / مرجع الدفع"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* proof upload */}
            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">إثبات الدفع (صورة) — مطلوب</div>
              <label className="block cursor-pointer">
                <div className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 transition-colors ${
                  proofFile ? 'border-neon-green/50 bg-neon-green/5' : 'border-white/15 bg-ink-900/40 hover:border-neon-orange/40'
                }`}>
                  {proofPreview ? (
                    <div className="relative w-full">
                      <img src={proofPreview} alt="إثبات الدفع" className="mx-auto max-h-32 rounded-lg" />
                      <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-neon-green">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {proofFile?.name}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid h-12 w-12 place-items-center rounded-full bg-white/5">
                        <Upload className="h-6 w-6 text-slate-400" />
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-medium text-white">اضغط لرفع صورة الإثبات</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">JPG / PNG / PDF — حتى 5 ميجابايت</div>
                      </div>
                    </>
                  )}
                </div>
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* summary */}
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-ink-900/50 px-4 py-3">
              <span className="text-xs text-slate-400">المبلغ الإجمالي</span>
              <span className="font-display text-lg font-bold text-neon-orange">{finalAmount.toFixed(2)} ر.س</span>
            </div>

            <button
              onClick={submit}
              disabled={finalAmount <= 0 || submitting || !proofFile}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-3 text-sm font-bold text-ink-950 shadow-neon-orange transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> جاري الإرسال...</>
              ) : (
                <><ImageIcon className="h-4 w-4" /> إرسال طلب الإيداع</>
              )}
            </button>

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2.5 text-[11px] text-sky-300">
              سيتم مراجعة طلبك من قبل الإدارة. عند الموافقة يُضاف الرصيد تلقائياً لحسابك.
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-neon-green" />
              بياناتك محمية ومشفّرة
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
