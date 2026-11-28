-- Tn.Imgne FINAL schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), name text not null, category text not null,
 price integer not null check(price>=0), description text, tag text, code text,
 sizes text[] default '{}', colors text[] default '{}', stock integer not null default 0 check(stock>=0),
 image_url text, is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), order_code text unique not null,
 customer_name text not null, email text not null, phone text not null, address text not null,
 city text, postal_code text, shipping_method text, shipping_cost integer not null default 0,
 notes text, items jsonb not null, subtotal integer not null, total integer not null,
 payment_status text not null default 'pending', payment_type text, transaction_id text,
 midtrans_token text, midtrans_redirect_url text, fulfillment_status text not null default 'new',
 tracking_number text, stock_deducted boolean not null default false, created_at timestamptz not null default now()
);
alter table public.orders add column if not exists stock_deducted boolean not null default false;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists payment_type text;
alter table public.orders add column if not exists transaction_id text;
create or replace function public.is_store_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.admin_users where user_id=auth.uid());
$$;
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products for select using (is_active=true or public.is_store_admin());
drop policy if exists "Authenticated admin manage products" on public.products;
drop policy if exists "Store admins manage products" on public.products;
create policy "Store admins manage products" on public.products for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
drop policy if exists "Authenticated admin read orders" on public.orders;
drop policy if exists "Store admins read orders" on public.orders;
create policy "Store admins read orders" on public.orders for select to authenticated using (public.is_store_admin());
drop policy if exists "Authenticated admin update orders" on public.orders;
drop policy if exists "Store admins update orders" on public.orders;
create policy "Store admins update orders" on public.orders for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
drop policy if exists "Admins can read admin list" on public.admin_users;
create policy "Admins can read admin list" on public.admin_users for select to authenticated using (public.is_store_admin());
-- Public product image bucket + restricted write access.
insert into storage.buckets(id,name,public) values ('product-images','product-images',true)
on conflict (id) do update set public=true;
drop policy if exists "Public product image read" on storage.objects;
create policy "Public product image read" on storage.objects for select to public using (bucket_id='product-images');
drop policy if exists "Store admins upload product images" on storage.objects;
create policy "Store admins upload product images" on storage.objects for insert to authenticated with check (bucket_id='product-images' and public.is_store_admin());
drop policy if exists "Store admins update product images" on storage.objects;
create policy "Store admins update product images" on storage.objects for update to authenticated using (bucket_id='product-images' and public.is_store_admin()) with check (bucket_id='product-images' and public.is_store_admin());
drop policy if exists "Store admins delete product images" on storage.objects;
create policy "Store admins delete product images" on storage.objects for delete to authenticated using (bucket_id='product-images' and public.is_store_admin());
-- After creating your Supabase Auth user, add its UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
-- This RPC makes paid-webhook stock deduction idempotent. Call only from trusted server code (service role).
create or replace function public.confirm_store_order_payment(p_order_code text,p_payment_status text,p_payment_type text,p_transaction_id text,p_gross_amount numeric)
returns boolean language plpgsql security definer set search_path=public as $$
declare o public.orders%rowtype; line jsonb;
begin
 select * into o from public.orders where order_code=p_order_code for update;
 if not found then return false; end if;
 if o.total::numeric <> p_gross_amount then return false; end if;
 update public.orders set payment_status=p_payment_status,payment_type=p_payment_type,transaction_id=p_transaction_id where id=o.id;
 if p_payment_status in ('settlement','capture') and not o.stock_deducted then
   for line in select * from jsonb_array_elements(o.items) loop
     update public.products set stock=greatest(0,stock-(line->>'quantity')::integer),updated_at=now()
     where id=(line->>'product_id')::uuid;
   end loop;
   update public.orders set stock_deducted=true where id=o.id;
 end if;
 return true;
end; $$;
revoke all on function public.confirm_store_order_payment(text,text,text,text,numeric) from public,anon,authenticated;
grant execute on function public.confirm_store_order_payment(text,text,text,text,numeric) to service_role;
