# Test plan and evidence checklist

**Student:** Essa Nabil Lootah  
**Student ID:** 202613816

**Status:** Code prepared. The live checks below are not yet verified; record a real result only after connecting and deploying the website. Do not substitute mock fixtures or sample screenshots for successful execution evidence.

| ID | Test | Expected result | Live result |
|---|---|---|---|
| T01 | Open all pages and test navigation | Links work and pages load | Pending |
| T02 | Compare product page with Supabase product table | Same product names, prices and stock | Pending |
| T03 | Search "database", Textbooks, AED 90–130 | Database Fundamentals returned | Pending |
| T04 | Sort price low to high; then high to low | Correct price order | Pending |
| T05 | Tick in-stock-only filter | Zero-stock product excluded | Pending |
| T06 | Register and confirm an email if enabled | Auth user and customers row created | Pending |
| T07 | Login, logout and try checkout logged out | Login works; checkout redirects when signed out | Pending |
| T08 | Save then remove a product | Favorite row inserted, then deleted | Pending |
| T09 | Update own name | customers.full_name changes for signed-in user | Pending |
| T10 | Add item, change quantity and refresh | Cart persists; correct total | Pending |
| T11 | Complete checkout with fictional details | New orders and order_items rows; stock decreases | Pending |
| T12 | Attempt checkout when stock is insufficient | Server rejects order; no partial rows | Pending |
| T13 | Use two separately registered accounts | Each sees only its own order/profile/favorites; guessed order ID does not reveal another order | Pending |
| T14 | Try direct product UPDATE from authenticated client | API denies the unauthorized update | Pending |
| T15 | Check analytics after test order | Orders/sales increase and popular items update | Pending |
| T16 | Open deployed HTTPS URL on desktop and mobile | Layout fits screen; no important console errors | Pending |

## Screenshot list for Moodle

Capture real screenshots on the deployed website after testing. Do not show passwords, keys, private addresses, access tokens or another user's information.

1. Home page with real database-driven products.
2. Product search with price range and category filters.
3. Product details showing price and stock.
4. Registration/login result or authenticated account.
5. Cart with a quantity and subtotal.
6. Successful order confirmation.
7. Supabase orders and order_items with your test order (hide unnecessary private fields).
8. Analytics dashboard after checkout.
9. Supabase RLS policies.
10. Mobile view of the shop.
11. GitHub public repository and published website.

Use clear names such as `01_home.png`, `02_smart_search.png`, `03_product_detail.png`. Include the screenshot folder with the Moodle submission.

## Verify REST requests

Open browser Developer Tools → Network, then reload the Shop page. Filter requests by `rest/v1`. Search/sort, save a favorite, update your name and remove the favorite. Observe the GET, POST, PATCH and DELETE requests. Checkout should call `rpc/place_order` using POST.

## Local checks

The JavaScript files can be checked using `node --check js/app.js` (repeat for each JS file). The optional Playwright smoke test in `tests/` uses a clearly labeled mock client only. It never executes a real Supabase request and does not prove database functionality. When running the smoke test, install Python Playwright and a Chromium browser; adapt the executable path if needed.

### Preparation-time test results

- PASS — JavaScript syntax check for all source and test files.
- PASS — 17 Node.js unit assertions covering local cart storage, quantity limits, stock, currency formatting, and HTML escaping.
- PASS — HTML documents parsed; internal static script/style links exist and no duplicate IDs were found.
- NOT RUN — Local browser smoke test because the execution environment did not provide a reachable Chromium preview.
- NOT RUN — Live Supabase integration, deployed website testing, and actual security tests. Complete after setup.

To rerun the local assertions, enter the project root and run `node tests/unit_test.js`.
