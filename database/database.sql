-- Campus Bookstore | INT424
-- Run once in the SQL Editor of a NEW Supabase project.
begin;

create table public.category (
  id bigint generated always as identity primary key,
  name text not null unique
);

create table public.product (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.category(id),
  name text not null,
  description text not null,
  price numeric(10,2) not null check (price >= 0),
  stock integer not null check (stock >= 0),
  image text not null default 'book'
);

create table public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.orders (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id),
  full_name text not null,
  delivery_address text not null,
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'Placed' check (status in ('Placed','Completed','Cancelled')),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  product_id bigint not null references public.product(id),
  quantity integer not null check (quantity between 1 and 99),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  unique (order_id, product_id)
);

-- Extra table for saved products and safe INSERT/DELETE demonstrations.
create table public.favorites (
  customer_id uuid not null references public.customers(id) on delete cascade,
  product_id bigint not null references public.product(id) on delete cascade,
  primary key (customer_id, product_id)
);

create index product_category_idx on public.product(category_id);
create index orders_customer_idx on public.orders(customer_id);
create index order_items_order_idx on public.order_items(order_id);

insert into public.category (name) values
  ('Textbooks'), ('Stationery'), ('Calculators'), ('Tech Accessories'), ('Campus Essentials');

insert into public.product (category_id,name,description,price,stock,image)
select c.id, v.name, v.description, v.price, v.stock, v.image
from (values
  ('Textbooks','Introduction to Programming','A practical beginner textbook covering algorithms, variables, and problem solving.',120.00,24,'programming'),
  ('Textbooks','Business & E-Commerce','An introductory guide to online business, digital payments, and e-commerce models.',95.00,18,'business'),
  ('Textbooks','Database Fundamentals','Learn relational databases, SQL, normalization, and data modeling.',110.00,13,'database'),
  ('Textbooks','Discrete Mathematics','Study sets, logic, graphs, and mathematical reasoning.',105.00,8,'math'),
  ('Stationery','A5 Study Notebook','A lined 160-page notebook for class notes and revision.',22.00,50,'notebook'),
  ('Stationery','Highlighter Set','A set of six pastel highlighters for clean study notes.',18.00,34,'highlighters'),
  ('Stationery','Exam Pen Pack','Five smooth black-ink pens for writing and examinations.',12.00,45,'pens'),
  ('Calculators','Scientific Calculator','A non-programmable scientific calculator for everyday university mathematics.',79.00,12,'calculator'),
  ('Calculators','Basic Pocket Calculator','A compact calculator suitable for simple calculations.',25.00,4,'pocket'),
  ('Tech Accessories','USB-C Flash Drive','A practical 64 GB USB-C storage drive for assignments and backups.',39.00,20,'drive'),
  ('Tech Accessories','Wireless Mouse','A compact wireless mouse for study and laptop use.',55.00,0,'mouse'),
  ('Campus Essentials','Campus Tote Bag','A durable fabric bag for books and everyday study materials.',32.00,17,'tote'),
  ('Campus Essentials','Insulated Bottle','A reusable 500 ml bottle for busy university days.',45.00,3,'bottle')
) as v(category,name,description,price,stock,image)
join public.category c on c.name = v.category;

-- Row Level Security: public catalog, private customer records.
alter table public.category enable row level security;
alter table public.product enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.favorites enable row level security;

revoke all on public.category, public.product, public.customers, public.orders, public.order_items, public.favorites from public, anon, authenticated;
grant select on public.category, public.product to anon, authenticated;
grant select, update(full_name) on public.customers to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select, insert, delete on public.favorites to authenticated;

create policy category_read on public.category for select to anon, authenticated using (true);
create policy product_read on public.product for select to anon, authenticated using (true);
create policy customer_read_own on public.customers for select to authenticated using (id = (select auth.uid()));
create policy customer_update_own on public.customers for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy orders_read_own on public.orders for select to authenticated
  using (customer_id = (select auth.uid()));
create policy items_read_own on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid()))
);
create policy favorites_read_own on public.favorites for select to authenticated
  using (customer_id = (select auth.uid()));
create policy favorites_insert_own on public.favorites for insert to authenticated
  with check (customer_id = (select auth.uid()));
create policy favorites_delete_own on public.favorites for delete to authenticated
  using (customer_id = (select auth.uid()));

-- Keep privileged logic outside the public API schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Automatically add a customer profile after Supabase Auth registration.
create function private.new_customer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.customers(id, full_name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Student'), 100));
  return new;
end;
$$;
revoke all on function private.new_customer() from public, anon, authenticated;
create trigger auth_user_customer after insert on auth.users
for each row execute function private.new_customer();
-- Support any users already created before the SQL was run.
insert into public.customers(id,full_name)
select id, left(coalesce(nullif(trim(raw_user_meta_data->>'full_name'),''),'Student'),100) from auth.users
on conflict (id) do nothing;

-- One transaction: validate cart, lock stock, compute prices on server,
-- insert the order and items, then update stock. Rollback on any error.
create function private.place_order(p_items jsonb, p_name text, p_address text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  new_order bigint;
  total_price numeric(12,2) := 0;
  item record;
  p record;
begin
  if buyer is null then raise exception 'Login required'; end if;
  if p_name is null or char_length(trim(p_name)) not between 1 and 100
     or p_address is null or char_length(trim(p_address)) not between 5 and 300
  then raise exception 'Enter a valid name and delivery address'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid cart'; end if;
  if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Cart must contain 1 to 50 items'; end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(product_id bigint, quantity integer)
    where x.product_id is null or x.quantity is null or x.quantity not between 1 and 99
  ) then raise exception 'Invalid product or quantity'; end if;
  if (select count(distinct x.product_id) from jsonb_to_recordset(p_items) as x(product_id bigint, quantity integer))
     <> jsonb_array_length(p_items) then raise exception 'Duplicate product in cart'; end if;
  for item in select * from jsonb_to_recordset(p_items) as x(product_id bigint, quantity integer) order by product_id loop
    select id, name, price, stock into p from public.product where id = item.product_id for update;
    if not found then raise exception 'A product is no longer available'; end if;
    if p.stock < item.quantity then raise exception 'Not enough stock for %', p.name; end if;
    total_price := total_price + p.price * item.quantity;
  end loop;
  insert into public.orders(customer_id,full_name,delivery_address,total)
    values (buyer,trim(p_name),trim(p_address),total_price) returning id into new_order;
  for item in select * from jsonb_to_recordset(p_items) as x(product_id bigint, quantity integer) loop
    select price into p from public.product where id = item.product_id;
    insert into public.order_items(order_id,product_id,quantity,unit_price)
      values(new_order,item.product_id,item.quantity,p.price);
    update public.product set stock = stock - item.quantity where id = item.product_id;
  end loop;
  return new_order;
end;
$$;
revoke all on function private.place_order(jsonb,text,text) from public, anon, authenticated;
grant execute on function private.place_order(jsonb,text,text) to authenticated;

-- Public invoker wrapper: callable via Supabase REST RPC; only signed-in users.
create function public.place_order(p_items jsonb,p_name text,p_address text) returns bigint
language sql security invoker set search_path = '' as $$
  select private.place_order(p_items,p_name,p_address);
$$;
revoke all on function public.place_order(jsonb,text,text) from public, anon, authenticated;
grant execute on function public.place_order(jsonb,text,text) to authenticated;

-- Aggregate store metrics; no customer IDs, names, addresses or individual orders.
create function private.store_analytics() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  return jsonb_build_object(
    'products',(select count(*) from public.product),
    'orders',(select count(*) from public.orders where status <> 'Cancelled'),
    'sales',(select coalesce(sum(total),0) from public.orders where status <> 'Cancelled'),
    'popular',coalesce((
      select jsonb_agg(to_jsonb(q) order by q.units desc,q.name) from (
        select p.name,sum(i.quantity) as units from public.order_items i
        join public.product p on p.id=i.product_id join public.orders o on o.id=i.order_id
        where o.status <> 'Cancelled' group by p.id,p.name order by units desc,p.name limit 5
      ) q
    ),'[]'::jsonb),
    'low_stock',coalesce((
      select jsonb_agg(to_jsonb(q) order by q.stock,q.name) from
      (select name,stock from public.product where stock <= 5 order by stock,name) q
    ),'[]'::jsonb)
  );
end;
$$;
revoke all on function private.store_analytics() from public, anon, authenticated;
grant execute on function private.store_analytics() to authenticated;
create function public.store_analytics() returns jsonb
language sql security invoker set search_path = '' as $$
  select private.store_analytics();
$$;
revoke all on function public.store_analytics() from public, anon, authenticated;
grant execute on function public.store_analytics() to authenticated;

commit;
