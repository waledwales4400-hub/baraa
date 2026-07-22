export interface Profile {
  id: string;
  display_name: string;
  balance: number;
  is_admin: boolean;
  level: string;
  total_orders: number;
  created_at: string;
}

export type OrderStatus = 'pending' | 'completed' | 'rejected';

export interface Order {
  id: string;
  user_id: string;
  product_id: string;
  product_name: string;
  player_id: string;
  amount: number;
  status: OrderStatus;
  created_at: string;
  user_display_name?: string;
}

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  product_name: string;
  package_id: string;
  package_label: string;
  price: number;
  qty: number;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export type DepositStatus = 'pending' | 'approved' | 'rejected';
export type DepositMethod = 'card' | 'bank' | 'crypto' | 'wallet';

export interface DepositRequest {
  id: string;
  user_id: string;
  amount: number;
  method: DepositMethod;
  proof_url: string | null;
  ref_note: string;
  status: DepositStatus;
  admin_note: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  user_display_name?: string;
}

export type TxType = 'deposit' | 'order' | 'refund';

export interface Transaction {
  id: string;
  user_id: string;
  type: TxType;
  amount: number;
  reference_id: string | null;
  description: string;
  balance_after: number;
  created_at: string;
}

export interface ProductPackage {
  id: string;
  label: string;
  price: number;
  popular?: boolean;
}

export type IconKey = 'flame' | 'gem' | 'crown' | 'crosshair' | 'play' | 'gamepad' | 'music' | 'zap' | 'trophy' | 'gift' | 'monitor' | 'shield';

export interface Product {
  id: string;
  name: string;
  tagline: string;
  category: 'games' | 'cards';
  icon: IconKey;
  gradient: string;
  glow: 'orange' | 'green' | 'cyan';
  playerLabel: string;
  playerPlaceholder: string;
  packages: ProductPackage[];
  popular?: boolean;
  is_active?: boolean;
}
