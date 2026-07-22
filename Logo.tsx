import { Zap } from 'lucide-react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="relative">
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-neon-orange to-amber-500 blur-md opacity-60 animate-pulseGlow" />
        <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-neon-orange to-amber-500 shadow-neon-orange">
          <Zap className="h-5 w-5 text-ink-950" strokeWidth={2.5} fill="currentColor" />
        </div>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-base font-extrabold tracking-tight text-white">
            Baraa <span className="text-neon-orange neon-text-orange">Msa</span>
          </div>
          <div className="mt-0.5 text-[8px] font-medium tracking-[0.16em] text-slate-400">شحن الألعاب والبطاقات</div>
        </div>
      )}
    </div>
  );
}
