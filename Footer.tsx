import { Zap, ShieldCheck, Clock, Headphones } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="relative mt-12 border-t border-white/5 bg-ink-900/60 pb-24">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex flex-col items-center gap-4">
          <Logo />
          <p className="max-w-xs text-center text-xs leading-relaxed text-slate-400">
            منصة Baraa Msa لشحن الألعاب والبطاقات الرقمية فورياً وبأفضل الأسعار وأعلى معايير الأمان.
          </p>
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
            <Feat icon={<Zap className="h-4 w-4" />}>تسليم فوري</Feat>
            <Feat icon={<ShieldCheck className="h-4 w-4" />}>دفع آمن</Feat>
            <Feat icon={<Clock className="h-4 w-4" />}>دعم 24/7</Feat>
            <Feat icon={<Headphones className="h-4 w-4" />}>دعم عربي</Feat>
          </div>
        </div>
        <div className="mt-6 flex flex-col items-center gap-3 border-t border-white/5 pt-5 sm:flex-row sm:justify-between">
          <p className="text-[11px] text-slate-500">© {new Date().getFullYear()} Baraa Msa. جميع الحقوق محفوظة.</p>
          <p className="text-[11px] text-slate-500">صُمّم لتجربة شحن استثنائية.</p>
        </div>
      </div>
    </footer>
  );
}

function Feat({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center justify-center gap-2 rounded-xl border border-white/8 bg-ink-850/60 px-2 py-2 text-[11px] font-medium text-slate-300"><span className="text-neon-green">{icon}</span>{children}</div>;
}
