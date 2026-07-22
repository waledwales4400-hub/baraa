import { X, Home, ShieldCheck, ShoppingBag, Wallet, Phone, Info, LogOut, ChevronLeft, User, LayoutDashboard, MessageCircle, HelpCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Logo } from './Logo';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  onNav: (view: 'home' | 'profile' | 'admin') => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
  onOpenContact: () => void;
}

export function SideDrawer({ open, onClose, onNav, onOpenAuth, onOpenDeposit, onOpenContact }: SideDrawerProps) {
  const { profile, signOut } = useAuth();
  const { count } = useCart();

  const go = (v: 'home' | 'profile' | 'admin') => { onNav(v); onClose(); };

  return (
    <>
      {/* overlay */}
      <div
        className={`fixed inset-0 z-50 bg-ink-950/70 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      {/* drawer — slides from right (RTL) */}
      <aside
        className={`fixed top-0 bottom-0 right-0 z-50 w-[280px] glass border-l border-white/10 shadow-drawer transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-4">
            <Logo />
            <button
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* User card */}
          {profile ? (
            <div className="m-3 rounded-2xl border border-neon-orange/20 bg-gradient-to-br from-neon-orange/10 to-ink-850 p-4">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-neon-orange to-amber-500 text-lg font-bold text-ink-950">
                  {profile.display_name.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-bold text-white">{profile.display_name}</span>
                    {profile.is_admin && <ShieldCheck className="h-4 w-4 shrink-0 text-neon-green" />}
                  </div>
                  <div className="text-xs text-neon-amber font-bold">{profile.balance.toFixed(3)} ر.س</div>
                </div>
              </div>
              <button
                onClick={() => { onOpenDeposit(); onClose(); }}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-2 text-xs font-bold text-ink-950 transition-transform hover:scale-[1.02]"
              >
                <Wallet className="h-3.5 w-3.5" />
                إيداع الرصيد
              </button>
            </div>
          ) : (
            <div className="m-3">
              <button
                onClick={() => { onOpenAuth(); onClose(); }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-neon-orange to-amber-500 py-3 text-sm font-bold text-ink-950 transition-transform hover:scale-[1.02]"
              >
                <User className="h-4 w-4" />
                تسجيل الدخول / إنشاء حساب
              </button>
            </div>
          )}

          {/* Menu links */}
          <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-3">
            <DrawerLink icon={Home} label="الرئيسية" onClick={() => go('home')} />
            {profile && <DrawerLink icon={ShoppingBag} label="السلة" badge={count} onClick={onClose} />}
            {profile && <DrawerLink icon={Wallet} label="محفظتي" onClick={() => go('profile')} />}
            {profile?.is_admin && <DrawerLink icon={LayoutDashboard} label="لوحة التحكم" onClick={() => go('admin')} />}
            <Divider />
            <DrawerLink icon={Phone} label="تواصل معنا" onClick={() => { onOpenContact(); onClose(); }} />
            <DrawerLink icon={MessageCircle} label="الدعم الفني" onClick={() => { onOpenContact(); onClose(); }} />
            <DrawerLink icon={HelpCircle} label="الأسئلة الشائعة" onClick={() => { onOpenContact(); onClose(); }} />
            <DrawerLink icon={Info} label="من نحن" onClick={() => { onOpenContact(); onClose(); }} />
            {profile && (
              <>
                <Divider />
                <button
                  onClick={() => { signOut(); onClose(); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/10"
                >
                  <LogOut className="h-5 w-5" />
                  تسجيل الخروج
                </button>
              </>
            )}
          </nav>

          {/* Footer */}
          <div className="border-t border-white/8 px-4 py-3">
            <p className="text-center text-[10px] text-slate-500">
              Baraa Msa v2.0 — © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

function DrawerLink({
  icon: Icon, label, onClick, badge,
}: { icon: React.ElementType; label: string; onClick: () => void; badge?: number }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
    >
      <Icon className="h-5 w-5 text-slate-400" />
      <span className="flex-1 text-right">{label}</span>
      {badge != null && badge > 0 && (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-neon-orange px-1.5 text-[10px] font-bold text-ink-950">
          {badge}
        </span>
      )}
      <ChevronLeft className="h-4 w-4 text-slate-600" />
    </button>
  );
}

function Divider() {
  return <div className="my-2 h-px bg-white/8" />;
}
