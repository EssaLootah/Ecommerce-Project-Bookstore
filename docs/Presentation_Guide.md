# Final presentation — live demonstration plan

**Student:** Essa Nabil Lootah  
**Student ID:** 202613816
**CampusBookstore | INT424 | Individual project**

The assignment requests a live demonstration. Use this short sequence rather than reading the code word for word. Open the deployed website, GitHub repository, Supabase dashboard and ERD before starting.

## 1. Introduction (30 seconds)
"My project is CampusBookstore, an online store for university students. It helps students find university products, compare prices and place orders. I used HTML, CSS, JavaScript, Supabase and GitHub Pages."

## 2. Website structure and catalog (1 minute)
Open Home, Shop and a product's detail page. Explain that the home and shop call Supabase to retrieve products; the information is not stored as a hardcoded product array in the application.

## 3. Relational database (1 minute)
Show the ERD and tables. Explain category → product, customers → orders, orders → order_items and product → order_items. Explain that order_items stores the purchased quantity and its unit price at checkout. Favorites connects customers and products. The customer ID is linked to Supabase Auth.

## 4. Smart search and REST (1 minute)
On Shop, search for "database" and choose Textbooks. Apply a price range of AED 90–130 and sort by price. Explain that Supabase executes the filters on the database. Show the network panel with the request to the product endpoint if asked.

## 5. Registration, login and saved products (1 minute)
Register a new demo account with a test email, confirm the email if necessary, and sign in. Open a product, save it, then remove it. Update the profile name in My account. Explain:
- SELECT reads product information.
- INSERT saves a favorite product.
- UPDATE changes the signed-in customer's name.
- DELETE removes a saved product.

## 6. Cart and checkout (1 minute)
Add a notebook to your cart, change its quantity and refresh to demonstrate localStorage. Complete the simulated checkout using a fictional address. Show order confirmation. Open the orders and order_items tables in Supabase to verify the real record. Explain that the checkout RPC reads the real price and creates the order, items and stock update in a single transaction.

## 7. Analytics (30 seconds)
Open Analytics after checkout. The order count and total order value should reflect the saved order. Show the popular-products chart and low-stock list. These results are computed in SQL, not from hardcoded totals.

## 8. GitHub Pages and security (1 minute)
Open the public repository and working HTTPS website. Discuss the five risks listed in Security Review. In Supabase, show RLS on customers, orders and favorites. Explain that the publishable key is intentionally public; the service-role key and password are not.

## 9. Reflection (30 seconds)
"I learned how a web interface communicates with a relational database and how authentication and RLS protect private records. An improvement for a real store would be admin-only analytics and a secure payment provider."

## Likely questions

| Question | Simple answer |
|---|---|
| Why use Supabase? | It provides PostgreSQL, REST API and authentication. |
| What is a primary key? | A field that uniquely identifies each record. |
| What is a foreign key? | A field that links one table to a related table. |
| Why separate orders and order_items? | One order can contain multiple products and quantities. |
| Why save unit_price in order_items? | To preserve the price at the time of purchase. |
| What is RLS? | Row Level Security decides which database records a user can access or change. |
| Why is cart data in localStorage? | It stays in the same browser when the user refreshes. Only IDs and quantities are saved. |
| Why use an RPC for checkout? | The server validates stock and prices and saves all related data in one transaction. |
| What makes search smart? | It combines several search conditions directly in the database. |
| How is input validated? | Browser validation and server checks/constraints work together. |
| Why is the website hosted on GitHub Pages? | It publishes static frontend files through HTTPS; Supabase provides the backend. |
| Can anyone modify a product? | No. Database grants and RLS prevent direct customer writes to products. |

Practice this demonstration at least once. Be ready to open and explain the corresponding JavaScript files and database SQL.
