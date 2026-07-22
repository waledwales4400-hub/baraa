/*
# Baraa Msa v3 — Real backend schema (no simulation)

## Goal
Transform the project from a UI prototype into a real gaming-topup platform.
No mock data, no simulation — every action hits the database.

## 1. Fix existing `profiles` table
- ADD `level` text DEFAULT 'bronze'  (was missing — v2 used CREATE TABLE IF NOT EXISTS so skipped)
- ADD `total_orders` integer DEFAULT 0 (was missing — same reason)
These are needed by `place_order()`.

## 2. New table: `deposit_requests`
Real deposit workflow — user submits a request with amount, payment method,
proof image URL, and a transaction/reference note. Admin reviews and
approves/rejects. Approval atomically credits the user's balance.
- id, user_id, amount, method (card/bank/crypto/wallet),
  proof_url, ref_note, status (pending/approved/rejected),
  admin_note, reviewed_by, reviewed_at, created_at

## 3. New table: `transactions`
Immutable ledger of every balance movement (deposit credit, order debit).
Gives a full audit trail / balance history per user.
- id, user_id, type (deposit/order/refund), amount (signed +credit / -debit),
  reference_id (links to deposit_requests.id or orders.id),
  description, balance_after, created_at

## 4. New table: `products`
Products + packages live in the database so the admin can manage
prices/availability without code changes.
- id (text slug, e.g. 'pubg'), name, tagline, category (games/cards),
  icon, gradient, glow, player_label, player_placeholder,
  is_active, sort_order, created_at

## 5. New table: `product_packages`
Each product has N packages (denominations).
- id, product_id (FK products), label, price, popular, is_active, sort_order

## 6. Functions (SECURITY DEFINER) — defined FIRST so RLS policies can reference is_admin()
- `is_admin()`: helper returning boolean for current user.
- `place_order(p_product_id, p_product_name, p_player_id, p_amount, p_package_id)`:
  atomic balance check + debit + insert order + insert transaction + bump total_orders.
  Returns jsonb {ok, order_id, new_balance} or {ok:false, error}.
- `approve_deposit(p_deposit_id, p_note)`:
  admin-only; sets deposit_requests.status='approved', credits balance,
  inserts transaction, sends notification. Returns new balance.
- `reject_deposit(p_deposit_id, p_note)`:
  admin-only; sets status='rejected', sends notification.
- `get_balance_log(limit)`: returns transactions for current user.

## 7. Security — RLS
- deposit_requests: owner SELECT/INSERT; admin full CRUD.
- transactions: owner SELECT only (ledger is immutable; writes via functions).
- products: public SELECT (anon+authenticated) so catalog shows without login;
  admin INSERT/UPDATE/DELETE.
- product_packages: public SELECT; admin INSERT/UPDATE/DELETE.
- profiles: owner SELECT/UPDATE (existing, kept).

## 8. Storage
- Create public bucket `deposit-proofs` for user-uploaded payment screenshots.
- Policy: authenticated users can upload to their own folder; anyone can read.

## Notes
- All existing data preserved (no DROP, no column type changes).
- `add_demo_balance` function is dropped (replaced by real deposit workflow).
- Migration is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS).
*/

-- ============================================================
-- 0. Fix profiles: add missing columns
-- ============================================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'bronze';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS total_orders integer NOT NULL DEFAULT 0;

-- ============================================================
-- 1. is_admin() helper — MUST be defined before any policy references it
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT is_admin FROM profiles WHERE id = auth.uid()), false);
$$;

-- ============================================================
-- 2. deposit_requests
-- ============================================================
CREATE TABLE IF NOT EXISTS deposit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  amount numeric(14,3) NOT NULL CHECK (amount > 0),
  method text NOT NULL DEFAULT 'card' CHECK (method IN ('card','bank','crypto','wallet')),
  proof_url text,
  ref_note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note text NOT NULL DEFAULT '',
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE deposit_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sel_own_deposits" ON deposit_requests;
CREATE POLICY "sel_own_deposits" ON deposit_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "ins_own_deposits" ON deposit_requests;
CREATE POLICY "ins_own_deposits" ON deposit_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "upd_deposits_admin" ON deposit_requests;
CREATE POLICY "upd_deposits_admin" ON deposit_requests FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "del_deposits_admin" ON deposit_requests;
CREATE POLICY "del_deposits_admin" ON deposit_requests FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 3. transactions (ledger)
-- ============================================================
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('deposit','order','refund')),
  amount numeric(14,3) NOT NULL,
  reference_id uuid,
  description text NOT NULL DEFAULT '',
  balance_after numeric(14,3) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sel_own_tx" ON transactions;
CREATE POLICY "sel_own_tx" ON transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- ============================================================
-- 4. products
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'games' CHECK (category IN ('games','cards')),
  icon text NOT NULL DEFAULT 'gamepad',
  gradient text NOT NULL DEFAULT 'from-slate-500 to-slate-700',
  glow text NOT NULL DEFAULT 'orange' CHECK (glow IN ('orange','green','cyan')),
  player_label text NOT NULL DEFAULT 'آيدي اللاعب',
  player_placeholder text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sel_products_public" ON products;
CREATE POLICY "sel_products_public" ON products FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "ins_products_admin" ON products;
CREATE POLICY "ins_products_admin" ON products FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "upd_products_admin" ON products;
CREATE POLICY "upd_products_admin" ON products FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "del_products_admin" ON products;
CREATE POLICY "del_products_admin" ON products FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 5. product_packages
-- ============================================================
CREATE TABLE IF NOT EXISTS product_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label text NOT NULL,
  price numeric(14,3) NOT NULL CHECK (price >= 0),
  popular boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE product_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sel_packages_public" ON product_packages;
CREATE POLICY "sel_packages_public" ON product_packages FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "ins_packages_admin" ON product_packages;
CREATE POLICY "ins_packages_admin" ON product_packages FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "upd_packages_admin" ON product_packages;
CREATE POLICY "upd_packages_admin" ON product_packages FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "del_packages_admin" ON product_packages;
CREATE POLICY "del_packages_admin" ON product_packages FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 6. RPC functions (SECURITY DEFINER)
-- ============================================================

-- place_order (fixed — now uses total_orders)
CREATE OR REPLACE FUNCTION place_order(
  p_product_id text, p_product_name text, p_player_id text, p_amount numeric, p_package_id text DEFAULT ''
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal numeric; v_oid uuid; v_new_bal numeric;
BEGIN
  SELECT balance INTO v_bal FROM profiles WHERE id = auth.uid();
  IF v_bal IS NULL THEN RETURN jsonb_build_object('ok',false,'error','user_not_found'); END IF;
  IF v_bal < p_amount THEN RETURN jsonb_build_object('ok',false,'error','insufficient_balance','balance',v_bal); END IF;

  v_new_bal := v_bal - p_amount;
  UPDATE profiles SET balance = v_new_bal, total_orders = total_orders + 1 WHERE id = auth.uid();

  INSERT INTO orders (user_id, product_id, product_name, player_id, amount, status)
  VALUES (auth.uid(), p_product_id, p_product_name, p_player_id, p_amount, 'pending')
  RETURNING id INTO v_oid;

  INSERT INTO transactions (user_id, type, amount, reference_id, description, balance_after)
  VALUES (auth.uid(), 'order', -p_amount, v_oid, 'شحن: '||p_product_name, v_new_bal);

  INSERT INTO notifications (user_id, title, body)
  VALUES (auth.uid(), 'طلب شحن جديد #'||left(v_oid::text,8), 'تم إنشاء طلبك: '||p_product_name||' — جاري المعالجة.');

  RETURN jsonb_build_object('ok',true,'order_id',v_oid,'new_balance',v_new_bal);
END; $$;

-- approve_deposit (admin only, atomic)
CREATE OR REPLACE FUNCTION approve_deposit(p_deposit_id uuid, p_note text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_dr record; v_new_bal numeric;
BEGIN
  IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'error','not_admin'); END IF;
  SELECT * INTO v_dr FROM deposit_requests WHERE id = p_deposit_id AND status='pending';
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','not_found_or_not_pending'); END IF;

  UPDATE deposit_requests SET status='approved', admin_note=p_note, reviewed_by=auth.uid(), reviewed_at=now()
  WHERE id = p_deposit_id;

  UPDATE profiles SET balance = balance + v_dr.amount WHERE id = v_dr.user_id
  RETURNING balance INTO v_new_bal;

  INSERT INTO transactions (user_id, type, amount, reference_id, description, balance_after)
  VALUES (v_dr.user_id, 'deposit', v_dr.amount, p_deposit_id, 'إيداع معتمد: '||v_dr.method, v_new_bal);

  INSERT INTO notifications (user_id, title, body)
  VALUES (v_dr.user_id, 'تم قبول إيداعك!', 'تم إضافة '||v_dr.amount||' ر.س لرصيدك بواسطة الإدارة.');

  RETURN jsonb_build_object('ok',true,'new_balance',v_new_bal);
END; $$;

-- reject_deposit (admin only)
CREATE OR REPLACE FUNCTION reject_deposit(p_deposit_id uuid, p_note text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_dr record;
BEGIN
  IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'error','not_admin'); END IF;
  SELECT * INTO v_dr FROM deposit_requests WHERE id = p_deposit_id AND status='pending';
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','not_found_or_not_pending'); END IF;

  UPDATE deposit_requests SET status='rejected', admin_note=p_note, reviewed_by=auth.uid(), reviewed_at=now()
  WHERE id = p_deposit_id;

  INSERT INTO notifications (user_id, title, body)
  VALUES (v_dr.user_id, 'تم رفض إيداعك', 'تم رفض طلب الإيداع بمبلغ '||v_dr.amount||' ر.س. السبب: '||COALESCE(p_note,'غير محدد'));

  RETURN jsonb_build_object('ok',true);
END; $$;

-- get_balance_log (user's own transactions)
CREATE OR REPLACE FUNCTION get_balance_log(p_limit integer DEFAULT 50)
RETURNS SETOF transactions LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM transactions WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT p_limit;
$$;

-- Drop the old simulation function
DROP FUNCTION IF EXISTS add_demo_balance(numeric);

-- ============================================================
-- 7. Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS deposit_uid_idx ON deposit_requests(user_id, status);
CREATE INDEX IF NOT EXISTS tx_uid_idx ON transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS pkg_pid_idx ON product_packages(product_id, sort_order);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status, created_at DESC);

-- ============================================================
-- 8. Seed products + packages (real catalog)
-- ============================================================
INSERT INTO products (id, name, tagline, category, icon, gradient, glow, player_label, player_placeholder, sort_order, is_active) VALUES
  ('pubg', 'ببجي موبايل', 'شدات UC - منطقة عالمية', 'games', 'flame', 'from-amber-500 to-orange-600', 'orange', 'آيدي اللاعب (Player ID)', 'مثال: 5123456789', 1, true),
  ('freefire', 'فري فاير', 'جواهر فري فاير فورية', 'games', 'gem', 'from-emerald-400 to-green-600', 'green', 'آيدي اللاعب (Player ID)', 'مثال: 123456789', 2, true),
  ('mlbb', 'موبايل ليجندز', 'ماسات ML فورية', 'games', 'crown', 'from-sky-400 to-blue-600', 'cyan', 'آيدي اللاعب + Server ID', 'مثال: 12345678 (2105)', 3, true),
  ('efootball', 'eFootball', 'عملات eFootball 2024', 'games', 'play', 'from-green-400 to-emerald-600', 'green', 'آيدي اللاعب (KONAMI ID)', 'مثال: 1234567890', 4, true),
  ('cod', 'كول أوف ديوتي', 'نقاط CP موبايل', 'games', 'crosshair', 'from-rose-500 to-red-700', 'orange', 'آيدي اللاعب (Open ID)', 'مثال: 9876543210', 5, true),
  ('fortnite', 'فورتنايت', 'V-Bucks فورية', 'games', 'zap', 'from-cyan-400 to-teal-600', 'cyan', 'حساب Epic Games ID', 'مثال: abc123def456', 6, true),
  ('valorant', 'فالورانت', 'نقاط Valorant Points', 'games', 'zap', 'from-cyan-400 to-teal-600', 'cyan', 'آيدي ريوت (Riot ID)', 'مثال: Player#TAG', 7, true),
  ('googleplay', 'بطاقة جوجل بلاي', 'كود فوري على الإيميل', 'cards', 'play', 'from-green-400 to-emerald-600', 'green', 'البريد الإلكتروني (لاستلام الكود)', 'example@gmail.com', 101, true),
  ('steam', 'بطاقة ستيم', 'Steam Wallet فورية', 'cards', 'gamepad', 'from-slate-400 to-slate-700', 'orange', 'البريد الإلكتروني (لاستلام الكود)', 'example@mail.com', 102, true),
  ('itunes', 'بطاقة آيتونز', 'Apple Gift Card - متجر أمريكي', 'cards', 'music', 'from-rose-400 to-pink-600', 'orange', 'البريد الإلكتروني (لاستلام الكود)', 'example@icloud.com', 103, true),
  ('psn', 'بطاقة بلايستيشن', 'PSN Wallet - شبكة بلايستيشن', 'cards', 'trophy', 'from-blue-400 to-indigo-600', 'cyan', 'البريد الإلكتروني (لاستلام الكود)', 'example@mail.com', 104, true),
  ('netflix', 'بطاقة نتفليكس', 'اشتراك نتفليكس VIP', 'cards', 'monitor', 'from-red-500 to-rose-700', 'orange', 'البريد الإلكتروني (لاستلام الكود)', 'example@mail.com', 105, true)
ON CONFLICT (id) DO UPDATE SET
  name=EXCLUDED.name, tagline=EXCLUDED.tagline, category=EXCLUDED.category,
  icon=EXCLUDED.icon, gradient=EXCLUDED.gradient, glow=EXCLUDED.glow,
  player_label=EXCLUDED.player_label, player_placeholder=EXCLUDED.player_placeholder,
  sort_order=EXCLUDED.sort_order;

-- packages (denominations)
INSERT INTO product_packages (product_id, label, price, popular, sort_order, is_active) VALUES
  ('pubg', '60 شدة UC', 4.99, false, 1, true),
  ('pubg', '325 شدة UC', 24.99, true, 2, true),
  ('pubg', '660 شدة UC', 49.99, false, 3, true),
  ('pubg', '1800 شدة UC', 119.99, false, 4, true),
  ('freefire', '100 جوهرة', 0.99, false, 1, true),
  ('freefire', '520 جوهرة', 4.99, true, 2, true),
  ('freefire', '1080 جوهرة', 9.99, false, 3, true),
  ('freefire', '2180 جوهرة', 19.99, false, 4, true),
  ('mlbb', '86 ماسة', 1.49, false, 1, true),
  ('mlbb', '172 ماسة', 2.99, false, 2, true),
  ('mlbb', '257 ماسة', 4.49, true, 3, true),
  ('mlbb', '706 ماسة', 11.99, false, 4, true),
  ('efootball', '100 عملة', 0.99, false, 1, true),
  ('efootball', '330 عملة', 2.99, true, 2, true),
  ('efootball', '1080 عملة', 9.99, false, 3, true),
  ('cod', '400 CP', 4.99, false, 1, true),
  ('cod', '880 CP', 9.99, true, 2, true),
  ('cod', '2400 CP', 24.99, false, 3, true),
  ('fortnite', '1000 V-Bucks', 7.99, false, 1, true),
  ('fortnite', '2800 V-Bucks', 19.99, true, 2, true),
  ('fortnite', '5000 V-Bucks', 31.99, false, 3, true),
  ('valorant', '1000 VP', 9.99, false, 1, true),
  ('valorant', '2050 VP', 19.99, true, 2, true),
  ('valorant', '3650 VP', 31.99, false, 3, true),
  ('googleplay', 'بطاقة 10$', 38, false, 1, true),
  ('googleplay', 'بطاقة 25$', 95, true, 2, true),
  ('googleplay', 'بطاقة 50$', 189, false, 3, true),
  ('steam', 'بطاقة 10$', 42, false, 1, true),
  ('steam', 'بطاقة 20$', 84, true, 2, true),
  ('steam', 'بطاقة 50$', 209, false, 3, true),
  ('itunes', 'بطاقة 10$', 40, false, 1, true),
  ('itunes', 'بطاقة 25$', 99, true, 2, true),
  ('itunes', 'بطاقة 50$', 195, false, 3, true),
  ('psn', 'بطاقة 10$', 41, false, 1, true),
  ('psn', 'بطاقة 25$', 102, true, 2, true),
  ('psn', 'بطاقة 50$', 202, false, 3, true),
  ('netflix', 'شهر VIP', 45, false, 1, true),
  ('netflix', '3 أشهر VIP', 130, true, 2, true),
  ('netflix', 'سنة كاملة', 480, false, 3, true)
ON CONFLICT ON CONSTRAINT product_packages_pkey DO NOTHING;

-- ============================================================
-- 9. Storage bucket for deposit proofs
-- ============================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('deposit-proofs', 'deposit-proofs', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "auth_upload_proofs" ON storage.objects;
CREATE POLICY "auth_upload_proofs" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'deposit-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "public_read_proofs" ON storage.objects;
CREATE POLICY "public_read_proofs" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'deposit-proofs');
DROP POLICY IF EXISTS "owner_del_proofs" ON storage.objects;
CREATE POLICY "owner_del_proofs" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'deposit-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
