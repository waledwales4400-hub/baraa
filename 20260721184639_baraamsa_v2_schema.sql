/*
# Baraa Msa v2 — profiles, orders, cart_items, notifications

## New Tables
- profiles: id, display_name, balance, is_admin, level, total_orders, created_at
- orders: id, user_id, product_id, product_name, player_id, amount, status, created_at
- cart_items: id, user_id, product_id, product_name, package_id, package_label, price, qty, created_at
- notifications: id, user_id, title, body, is_read, created_at

## Functions
- handle_new_user(): trigger — creates profile on signup, first user = admin
- place_order(p_product_id, p_product_name, p_player_id, p_amount): atomic balance deduct + insert order
- add_demo_balance(p_amount): add balance to caller

## Security — RLS on all tables, authenticated-only.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  balance numeric(14,3) NOT NULL DEFAULT 0,
  is_admin boolean NOT NULL DEFAULT false,
  level text NOT NULL DEFAULT 'bronze',
  total_orders integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_name text NOT NULL,
  player_id text NOT NULL,
  amount numeric(14,3) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_name text NOT NULL,
  package_id text NOT NULL,
  package_label text NOT NULL,
  price numeric(14,3) NOT NULL,
  qty integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- profiles
DROP POLICY IF EXISTS "sel_profiles" ON profiles;
CREATE POLICY "sel_profiles" ON profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin));
DROP POLICY IF EXISTS "upd_profiles" ON profiles;
CREATE POLICY "upd_profiles" ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- orders
DROP POLICY IF EXISTS "sel_orders" ON orders;
CREATE POLICY "sel_orders" ON orders FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin));
DROP POLICY IF EXISTS "ins_orders" ON orders;
CREATE POLICY "ins_orders" ON orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "upd_orders_admin" ON orders;
CREATE POLICY "upd_orders_admin" ON orders FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin));
DROP POLICY IF EXISTS "del_orders_admin" ON orders;
CREATE POLICY "del_orders_admin" ON orders FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin));

-- cart_items
DROP POLICY IF EXISTS "sel_cart" ON cart_items;
CREATE POLICY "sel_cart" ON cart_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "ins_cart" ON cart_items;
CREATE POLICY "ins_cart" ON cart_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "del_cart" ON cart_items;
CREATE POLICY "del_cart" ON cart_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "upd_cart" ON cart_items;
CREATE POLICY "upd_cart" ON cart_items FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- notifications
DROP POLICY IF EXISTS "sel_notif" ON notifications;
CREATE POLICY "sel_notif" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "upd_notif" ON notifications;
CREATE POLICY "upd_notif" ON notifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Trigger: create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cnt int; v_admin bool;
BEGIN
  SELECT count(*) INTO v_cnt FROM profiles;
  v_admin := (v_cnt = 0);
  INSERT INTO profiles (id, display_name, is_admin)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), v_admin);
  RETURN new;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- place_order: atomic
CREATE OR REPLACE FUNCTION place_order(p_product_id text, p_product_name text, p_player_id text, p_amount numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal numeric; v_oid uuid;
BEGIN
  SELECT balance INTO v_bal FROM profiles WHERE id = auth.uid();
  IF v_bal IS NULL THEN RETURN jsonb_build_object('ok',false,'error','user_not_found'); END IF;
  IF v_bal < p_amount THEN RETURN jsonb_build_object('ok',false,'error','insufficient_balance','balance',v_bal); END IF;
  UPDATE profiles SET balance = balance - p_amount, total_orders = total_orders + 1 WHERE id = auth.uid();
  INSERT INTO orders (user_id, product_id, product_name, player_id, amount)
  VALUES (auth.uid(), p_product_id, p_product_name, p_player_id, p_amount) RETURNING id INTO v_oid;
  -- Welcome notification
  INSERT INTO notifications (user_id, title, body)
  VALUES (auth.uid(), 'طلب جديد #'||left(v_oid::text,8), 'تم استلام طلبك بنجاح: '||p_product_name||'. جاري المعالجة...');
  RETURN jsonb_build_object('ok',true,'order_id',v_oid,'new_balance',v_bal - p_amount);
END; $$;

-- add_demo_balance
CREATE OR REPLACE FUNCTION add_demo_balance(p_amount numeric) RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_new numeric;
BEGIN
  UPDATE profiles SET balance = balance + p_amount WHERE id = auth.uid() RETURNING balance INTO v_new;
  INSERT INTO notifications (user_id, title, body)
  VALUES (auth.uid(), 'تم الإيداع', 'تم إيداع '||p_amount||' ر.س في محفظتك بنجاح!');
  RETURN v_new;
END; $$;

CREATE INDEX IF NOT EXISTS orders_uid_idx ON orders(user_id);
CREATE INDEX IF NOT EXISTS cart_uid_idx ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS notif_uid_idx ON notifications(user_id, is_read);
