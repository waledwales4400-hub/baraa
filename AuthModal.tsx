import { useEffect, useState } from 'react';
import { X, Mail, Lock, User, Loader2, Eye, EyeOff, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (open) { setError(null); setBusy(false); } }, [open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) { setError(error); return; }
      } else {
        if (displayName.trim().length < 2) { setError('الاسم يجب أن يكون حرفين على الأقل.'); return; }
        if (password.length < 6) { setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.'); return; }
        const { error } = await signUp(email.trim(), password, displayName.trim());
        if (error) { setError(error); return; }
      }
      onClose();
      setEmail(''); setPassword(''); setDisplayName('');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-ink-850 shadow-card animate-fadeUp">
        <div className="relative h-24 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-l from-neon-orange/30 via-amber-500/20 to-neon-green/20" />
          <div className="absolute inset-0 grid-overlay opacity-40" />
          <button onClick={onClose} className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 right-5 flex items-center gap-2 text-white">
            <Zap className="h-5 w-5 text-neon-orange" fill="currentColor" />
            <span className="font-display text-lg font-bold">{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</span>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4 p-5">
          {mode === 'register' && (
            <Field icon={<User className="h-4 w-4" />} label="الاسم المعروض">
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="مثال: براء"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" required />
            </Field>
          )}
          <Field icon={<Mail className="h-4 w-4" />} label="البريد الإلكتروني">
            <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@mail.com"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" required />
          </Field>
          <Field icon={<Lock className="h-4 w-4" />} label="كلمة المرور">
            <input type={showPass ? 'text' : 'password'} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" required minLength={6} />
            <button type="button" onClick={() => setShowPass((v) => !v)} className="text-slate-400 hover:text-white" tabIndex={-1}>
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </Field>

          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}

          <button type="submit" disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-3 text-sm font-bold text-ink-950 shadow-neon-orange transition-all hover:scale-[1.02] disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
          </button>

          <div className="text-center text-sm text-slate-400">
            {mode === 'login' ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}
              className="font-semibold text-neon-orange hover:underline">
              {mode === 'login' ? 'أنشئ حساباً' : 'سجّل الدخول'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-400">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 focus-within:border-neon-orange/50 focus-within:shadow-neon-orange transition-colors">
        <span className="text-slate-500">{icon}</span>
        {children}
      </div>
    </label>
  );
}
