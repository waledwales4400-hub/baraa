import type { Product } from '@/lib/types';
import { ProductIcon } from './ProductIcon';

interface ProductCardProps {
  product: Product;
  onClick: (p: Product) => void;
  index?: number;
}

export function ProductCard({ product, onClick, index = 0 }: ProductCardProps) {
  return (
    <button
      onClick={() => onClick(product)}
      className="group flex flex-col items-center gap-2 animate-fadeUp"
      style={{ animationDelay: `${index * 40}ms` }}
      aria-label={product.name}
    >
      <div className="relative w-full aspect-square overflow-hidden rounded-[18px] border border-white/8 bg-ink-800 transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-card group-active:scale-95">
        <div className={`absolute inset-0 bg-gradient-to-br ${product.gradient} opacity-90`} />
        <div className="absolute inset-0 grid-overlay opacity-20" />
        <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/20 blur-2xl" />
        <div className="absolute -left-4 -bottom-4 h-16 w-16 rounded-full bg-black/30 blur-2xl" />
        <div className="absolute inset-0 flex items-center justify-center">
          <ProductIcon icon={product.icon} className="h-12 w-12 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.6)]" />
        </div>
        {product.popular && (
          <div className="absolute top-2 right-2 rounded-md bg-neon-orange/90 px-1.5 py-0.5 text-[9px] font-bold text-ink-950 leading-tight">★ مميز</div>
        )}
        <div className="absolute bottom-2 left-0 right-0 flex justify-center">
          <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
            من {Math.min(...product.packages.map((p) => p.price)).toFixed(2)} ر.س
          </span>
        </div>
      </div>
      <span className="text-center text-xs font-semibold leading-tight text-slate-200 group-hover:text-white line-clamp-2 w-full">
        {product.name}
      </span>
    </button>
  );
}
