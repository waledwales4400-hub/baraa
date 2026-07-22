import { Menu, ShoppingBag, Wallet, Plus, Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Logo } from './Logo';

interface HeaderProps {
  onOpenMenu: () => void;
  onOpenDeposit: () => void;
  onOpenAuth: () => void;
  onOpenCart: () => void;
  onOpenNotifs: () => void;
  unread: number;
}

export function Header({ onOpenMenu, onOpenDeposit, onOpenAuth, onOpenCart, onOpenNotifs, unread }: HeaderProps) {
  const { profile } = useAuth();
  const { count } = useCart();

  return (
    <header className="fixed top-0 inset-x-0 z-40 glass border-b border-white/8">
      <div className="mx-auto flex h-[60px] max-w-3xl items-center justify-between px-3">
        {/* Right — Menu + Logo */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenMenu}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-ink-800 text-slate-200 transition-colors hover:bg-white/10"
            aria-label="القائمة"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo />
        </div>

        {/* Center — Balance / Login */}
        {profile ? (
          <button
            onClick={onOpenDeposit}
            className="flex items-center gap-1.5 rounded-full border border-neon-orange/40 bg-ink-800 px-3 py-2 text-sm font-bold text-white shadow-neon-orange transition-all hover:bg-ink-700"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neon-orange text-ink-950">
              <Plus className="h-3 w-3" strokeWidth={3} />
            </span>
            <Wallet className="h-4 w-4 text-neon-orange" />
            <span className="tabular-nums text-neon-amber">{profile.balance.toFixed(3)}</span>
            <span className="text-xs text-slate-400">ر.س</span>
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 rounded-full border border-neon-orange/40 bg-ink-800 px-4 py-2 text-sm font-bold text-neon-orange shadow-neon-orange transition-all hover:bg-ink-700"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            دخول / تسجيل
          </button>
        )}

        {/* Left — Notifications + Cart */}
        <div className="flex items-center gap-1.5">
          {profile && (
            <button
              onClick={onOpenNotifs}
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-ink-800 text-slate-200 hover:bg-white/10"
              aria-label="الإشعارات"
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute -top-1 -left-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
          )}
          <button
            onClick={onOpenCart}
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-ink-800 text-slate-200 hover:bg-white/10"
            aria-label="السلة"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -top-1 -left-1 grid h-4 min-w-4 place-items-center rounded-full bg-neon-orange px-1 text-[9px] font-bold text-ink-950">
                {count > 9 ? '9+' : count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
