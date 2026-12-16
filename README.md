
# CampusBookstore — University Bookstore Management System

## Student Information

- Name: Essa Nabil Lootah
- Student ID: 202613816
- Course: INT424 – E-Commerce
- Project type: Individual
- Project 1: University Bookstore Management System

## Project Description

CampusBookstore is an online bookstore designed for university students. It allows users to browse products, search, filter, register, log in and place orders using a Supabase database.

## Main Features

- Database-driven product catalog
- Product search, category filtering and price sorting
- Smart search using price range and stock availability
- User registration and login
- Shopping cart using localStorage
- Checkout and order confirmation
- Saved products and customer profile management
- Order history
- Store analytics dashboard
- Responsive website design
- Row Level Security (RLS)

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Supabase PostgreSQL
- Supabase Auth
- REST API
- GitHub
- GitHub Pages

## Database Structure

| Table | Purpose |
|---|---|
| category | Stores product categories |
| product | Stores product information, prices and stock |
| customers | Stores customer profiles |
| orders | Stores customer orders |
| order_items | Stores products included in each order |
| favorites | Stores saved products |

## Database Operations

- SELECT: Retrieve products and orders.
- INSERT: Save products and create orders.
- UPDATE: Update customer information.
- DELETE: Remove saved products.

## Running the Project

1. Open or clone the GitHub repository.
2. Create a Supabase project.
3. Run database/database.sql in the Supabase SQL Editor.
4. Configure the project URL and publishable key in js/config.js.
5. Open the website through GitHub Pages.

## Documentation

- [Database SQL](database/database.sql)
- [Entity Relationship Diagram](docs/ERD.png)
- [Security Review](docs/Security_Review.md)
- [Test Plan](docs/Test_Plan.md)
- [Presentation Guide](docs/Presentation_Guide.md)

## Project Links

GitHub Repository:
https://github.com/EssaLootah/Ecommerce-Project-Bookstore

Live Website:
https://essalootah.github.io/Ecommerce-Project-Bookstore/

## Note

This project was developed for educational purposes.
Checkout is simulated and does not process real payments.

## References

- https://supabase.com/docs
- https://docs.github.com/en/pages
- https://developer.mozilla.org/
