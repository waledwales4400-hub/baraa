import {
  Flame, Gem, Crown, Crosshair, Play, Gamepad2, Music, Zap, Trophy, Gift, Monitor, Shield,
  type LucideIcon,
} from 'lucide-react';
import type { IconKey } from '@/lib/types';

export const ICONS: Record<IconKey, LucideIcon> = {
  flame: Flame, gem: Gem, crown: Crown, crosshair: Crosshair, play: Play,
  gamepad: Gamepad2, music: Music, zap: Zap, trophy: Trophy, gift: Gift,
  monitor: Monitor, shield: Shield,
};

export function ProductIcon({ icon, className }: { icon: IconKey; className?: string }) {
  const Cmp = ICONS[icon] ?? Gamepad2;
  return <Cmp className={className} />;
}
