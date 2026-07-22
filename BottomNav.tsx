import { Home, ShoppingBag, Wallet, Headphones } from 'lucide-react';

interface BottomNavProps {
  view: string;
  onNavHome: () => void;
  onNavProfile: () => void;
  onOpenCart: () => void;
  onOpenContact: () => void;
  cartCount: number;
}

export function BottomNav({
  view, onNavHome, onNavProfile, onOpenCart, onOpenContact, cartCount,
}: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 glass border-t border-white/8 safe-bottom">
      <div className="mx-auto flex h-[60px] max-w-3xl items-center justify-around px-2">
        <NavItem icon={Home} label="الرئيسية" active={view === 'home'} onClick={onNavHome} />
        <NavItem icon={ShoppingBag} label="السلة" active={false} onClick={onOpenCart} badge={cartCount} />
        <NavItem icon={Wallet} label="المحفظة" active={view === 'profile'} onClick={onNavProfile} />
        <NavItem icon={Headphones} label="تواصل" active={false} onClick={onOpenContact} />
      </div>
    </nav>
  );
}

function NavItem({
  icon: Icon, label, active, onClick, badge,
}: { icon: React.ElementType; label: string; active?: boolean; onClick: () => void; badge?: number }) {
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-center gap-1 px-3 transition-transform active:scale-95"
      aria-label={label}
    >
      <div className="relative">
        <Icon className={`h-5 w-5 transition-colors ${active ? 'text-neon-orange' : 'text-slate-400'}`} />
        {badge != null && badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-neon-orange px-0.5 text-[9px] font-bold text-ink-950">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </div>
      <span className={`text-[10px] font-medium ${active ? 'text-neon-orange' : 'text-slate-400'}`}>
        {label}
      </span>
      {active && <span className="absolute -bottom-1 h-0.5 w-6 rounded-full bg-neon-orange" />}
    </button>
  );
}
