# Security Review — CampusBookstore

**Student:** Essa Nabil Lootah  
**Student ID:** 202613816
INT424 Final Project · Individual project

| Risk | Why it is dangerous | Protection implemented |
|---|---|---|
| 1. Exposing a privileged database key | A secret/service-role key can bypass RLS and allow unauthorized access. | The browser uses only the project URL and public publishable/anon key in `js/config.js`. Secrets are never committed. Supabase RLS and grants protect the database. |
| 2. Accessing another customer's profile or order | Private names, addresses and purchase history could be disclosed. | RLS on customers, orders and order_items requires `auth.uid()` to equal the record owner. Order items are read only when their parent order belongs to the signed-in user. |
| 3. Tampering with prices, stock or order totals | A user could create an order with a false price or buy more than the available stock. | Direct order and product writes are not granted. The checkout RPC validates the cart and derives prices and totals from the database. It locks stock during checkout and completes updates within one transaction. |
| 4. Invalid form and cart data | Missing addresses, negative quantities or malformed values could lead to incorrect database records. | HTML validation and JavaScript checks improve usability; server-side NOT NULL, CHECK, FK constraints and checkout validation enforce the rules independently. |
| 5. Unauthorized modification or script injection | A user could edit someone else's data, delete saved products, or inject HTML into a page. | RLS limits profile UPDATE and favorites INSERT/DELETE to their owner. Only the profile's full_name column is writable. Product text and dynamic names are HTML-escaped when rendered, and user messages use textContent. |

## RLS demonstration

```sql
-- Users only see their own orders.
create policy orders_read_own
on public.orders for select to authenticated
using (customer_id = (select auth.uid()));

-- Users can update only their profile.
create policy customer_update_own
on public.customers for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Users cannot save a product under a different customer's ID.
create policy favorites_insert_own
on public.favorites for insert to authenticated
with check (customer_id = (select auth.uid()));
```

## Additional considerations

- Authentication is provided by Supabase Auth, not custom password storage.
- Passwords are never written to the public customers table.
- The analytics function returns aggregate store totals to signed-in students and does not return individual customers' records. In a real business, store-wide analytics would generally be restricted to an administrator role.
- Checkout is an academic cash-on-delivery simulation, not a real payment processing system.
- Before submission, verify the policies with two different authenticated users and an unauthenticated visitor. Test that direct product updates are rejected.
- Always use fictional names/addresses for demonstration evidence and avoid including keys, tokens or private customer information in screenshots.

Reference: Supabase, [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Database Functions](https://supabase.com/docs/guides/database/functions).
