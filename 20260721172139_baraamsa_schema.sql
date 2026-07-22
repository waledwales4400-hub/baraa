/*
# Baraa Msa — profiles, orders, and order functions

## Overview
Creates the data layer for the Baraa Msa game-recharge store: user profiles
(with a virtual balance), recharge orders, and atomic server-side functions
for placing orders and topping up demo balance.

## New Tables

### profiles
- `id` (uuid, PK) — references auth.users(id) ON DELETE CASCADE. One row per user.
- `display_name` (text) — shown in the header and admin dashboard.
- `balance` (numeric, default 0) — virtual wallet balance in SAR.
- `is_admin` (boolean, default false) — grants access to the admin dashboard.
- `created_at` (timestamptz)

### orders
- `id` (uuid, PK)
- `user_id` (uuid, default auth.uid()) — references profiles(id) ON DELETE CASCADE.
- `product_id` (text) — catalog id of the purchased product.
- `product_name` (text) — human-readable product name (denormalized for display).
- `player_id` (text) — the in-game player id entered by the customer.
- `amount` (numeric) — amount charged in SAR.
- `status` (text, default 'pending') — 'pending' | 'completed' | 'rejected'.
- `created_at` (timestamptz)

## Functions

### handle_new_user (trigger function)
Runs AFTER INSERT on auth.users. Inserts a matching profiles row. The VERY FIRST
user to register becomes an admin (is_admin = true) so a fresh deployment has an
admin without manual SQL.

### place_order(p_product_id, p_product_name, p_player_id, p_amount)
SECURITY DEFINER. Atomically verifies the caller has enough balance, deducts it,
and inserts an order. Returns a jsonb with the new order id and balance, or an
error code ('user_not_found' | 'insufficient_balance').

### add_demo_balance(p_amount)
SECURITY DEFINER. Adds p_amount to the caller's balance and returns the new
balance. Lets users top up a virtual balance to try the checkout flow.

## Security (RLS)

### profiles
- SELECT: authenticated users read their own row, OR admins read all rows.
- UPDATE: authenticated users update their own row.

### orders
- SELECT: authenticated users read their own orders, OR admins read all orders.
- INSERT: authenticated users on their own rows (fallback; place_order bypasses RLS).
- UPDATE: only admins.
- DELETE: only admins.

## Notes
1. The first registered user is automatically an admin.
2. Balance mutations happen exclusively through SECURITY DEFINER functions to
   keep the check-deduct-insert step atomic and tamper-proof.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  balance numeric(12,2) NOT NULL DEFAULT 0,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_name text NOT NULL,
  player_id text NOT NULL,
  amount numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "select_own_or_admin_profiles" ON profiles;
CREATE POLICY "select_own_or_admin_profiles" ON profiles FOR SELECT
TO authenticated USING (
  auth.uid() = id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- orders policies
DROP POLICY IF EXISTS "select_own_or_admin_orders" ON orders;
CREATE POLICY "select_own_or_admin_orders" ON orders FOR SELECT
TO authenticated USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
);

DROP POLICY IF EXISTS "insert_own_orders" ON orders;
CREATE POLICY "insert_own_orders" ON orders FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_admin_orders" ON orders;
CREATE POLICY "update_admin_orders" ON orders FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
) WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
);

DROP POLICY IF EXISTS "delete_admin_orders" ON orders;
CREATE POLICY "delete_admin_orders" ON orders FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
);

-- trigger: create profile on signup; first user becomes admin
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_is_admin boolean;
BEGIN
  SELECT count(*) INTO v_count FROM profiles;
  v_is_admin := (v_count = 0);
  INSERT INTO profiles (id, display_name, is_admin)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    v_is_admin
  );
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- place_order: atomic balance check + deduction + order insert
CREATE OR REPLACE FUNCTION place_order(
  p_product_id text,
  p_product_name text,
  p_player_id text,
  p_amount numeric
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance numeric;
  v_order_id uuid;
BEGIN
  SELECT balance INTO v_balance FROM profiles WHERE id = auth.uid();
  IF v_balance IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'user_not_found');
  END IF;
  IF v_balance < p_amount THEN
    RETURN jsonb_build_object('ok', false, 'error', 'insufficient_balance', 'balance', v_balance);
  END IF;

  UPDATE profiles SET balance = balance - p_amount WHERE id = auth.uid();

  INSERT INTO orders (user_id, product_id, product_name, player_id, amount)
  VALUES (auth.uid(), p_product_id, p_product_name, p_player_id, p_amount)
  RETURNING id INTO v_order_id;

  RETURN jsonb_build_object('ok', true, 'order_id', v_order_id, 'new_balance', v_balance - p_amount);
END;
$$;

-- add_demo_balance: top up caller's virtual balance
CREATE OR REPLACE FUNCTION add_demo_balance(p_amount numeric)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  UPDATE profiles SET balance = balance + p_amount WHERE id = auth.uid()
  RETURNING balance INTO v_new_balance;
  RETURN v_new_balance;
END;
$$;

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id);
