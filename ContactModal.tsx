import { X, MessageCircle, Mail, Phone, Send, Loader2, CheckCircle2, MessageSquare, HelpCircle, Info } from 'lucide-react';
import { useState } from 'react';

export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    // Simulate send
    await new Promise((r) => setTimeout(r, 1200));
    setBusy(false);
    setDone(true);
    setTimeout(() => { setDone(false); setName(''); setEmail(''); setMsg(''); onClose(); }, 1600);
  };

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto scrollbar-thin rounded-2xl border border-white/10 bg-ink-850 shadow-card animate-fadeUp">
        <div className="relative h-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-l from-neon-green/30 to-emerald-600/20" />
          <div className="absolute inset-0 grid-overlay opacity-30" />
          <button onClick={onClose} className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 right-4 flex items-center gap-2 text-white">
            <MessageCircle className="h-5 w-5 text-neon-green" />
            <span className="font-display text-lg font-bold">تواصل معنا</span>
          </div>
        </div>

        {done ? (
          <div className="px-6 py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-neon-green animate-fadeUp" strokeWidth={2.5} />
            <h3 className="mt-4 font-display text-lg font-bold text-white">تم إرسال رسالتك!</h3>
            <p className="mt-1 text-sm text-slate-400">سنتواصل معك في أقرب وقت.</p>
          </div>
        ) : (
          <div className="space-y-4 p-5">
            {/* Quick contact */}
            <div className="grid grid-cols-3 gap-2">
              <ContactPill icon={<Mail className="h-4 w-4" />} label="البريد" />
              <ContactPill icon={<Phone className="h-4 w-4" />} label="اتصال" />
              <ContactPill icon={<MessageSquare className="h-4 w-4" />} label="واتساب" />
            </div>

            <form onSubmit={submit} className="space-y-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم"
                className="w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-neon-green/50" required />
              <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="البريد الإلكتروني"
                className="w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-neon-green/50" required />
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="رسالتك..." rows={3}
                className="w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-neon-green/50 resize-none" required />
              <button type="submit" disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-neon-green to-emerald-500 py-3 text-sm font-bold text-ink-950 transition-all hover:scale-[1.02] disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                إرسال الرسالة
              </button>
            </form>

            <div className="space-y-2 border-t border-white/8 pt-3">
              <FAQ icon={<HelpCircle className="h-4 w-4" />}>كم يستغرق وصول الشحن؟ — فوري خلال دقائق.</FAQ>
              <FAQ icon={<Info className="h-4 w-4" />}>هل الدفع آمن؟ — نعم، مشفّر بالكامل.</FAQ>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ContactPill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-ink-900/40 py-3 text-slate-300">
      <span className="text-neon-green">{icon}</span>
      <span className="text-[11px] font-medium">{label}</span>
    </div>
  );
}

function FAQ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-xs text-slate-400">
      <span className="mt-0.5 text-neon-green">{icon}</span>
      <span>{children}</span>
    </div>
  );
}
