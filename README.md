# IITM Ocean Brew

A complete coffee-shop website for the IITM Ocean Engineering community.

- **Customers** can browse the menu, search/filter products, add items to a cart, check out, and track orders.
- **Ocean Brew AI**, the built-in chat assistant, answers menu, price, recommendation, timing, ordering and own-order-status questions from live MySQL data.
- **Admins** sign in through a protected console where they can add products, upload/replace images, set prices, change availability, manage orders, view sales reports, and update their own profile, password and security settings.
- **Products, users, carts, orders and payments are stored in MySQL.** Prices used at checkout are always calculated by the backend from the database — never trusted from the browser.

---

## 1. What is in the project

```
Y:\project\iitm-ocean-brew
├── backend
│   ├── .env.example              # safe placeholders (copy to .env)
│   ├── package.json
│   ├── uploads/                  # locally uploaded product images
│   └── src
│       ├── index.js              # Express app (CORS, static uploads, routes, errors)
│       ├── config/database.js    # MySQL connection pool
│       ├── controllers
│       │   ├── authController.js
│       │   ├── productController.js
│       │   ├── orderController.js
│       │   ├── chatbotController.js# Ocean Brew AI (live menu + optional AI)
│       │   └── adminController.js
│       ├── middleware
│       │   ├── authMiddleware.js # requireAuth + requireCustomer + optionalAuth
│       │   ├── adminMiddleware.js# requireAdmin (re-checks the admins table)
│       │   ├── rateLimit.js      # in-memory limiter for the chatbot
│       │   └── uploadMiddleware.js
│       ├── routes
│       │   ├── authRoutes.js
│       │   ├── productRoutes.js
│       │   ├── orderRoutes.js
│       │   ├── adminRoutes.js
│       │   ├── chatbotRoutes.js
│       │   ├── cart.js
│       │   ├── categories.js
│       │   └── payments.js
│       ├── utils
│       │   ├── helpers.js
│       │   ├── validation.js     # shared email/password/name validation
│       │   └── jwt.js
│       └── db
│           ├── schema.sql        # Users, Admins, Categories, Products,
│           │                     # Cart Items, Orders, Order Items, Payments
│           ├── runSchema.js
│           ├── seed.js
│           └── createAdmin.js
└── frontend
    ├── .env.example
    ├── index.html
    ├── vite.config.js            # proxies /api and /uploads to port 5000
    └── src
        ├── main.jsx
        ├── App.jsx               # all routes
        ├── index.css             # design system (palette + typography)
        ├── App.css               # page/component styles
        ├── components/           # Navbar, Footer, ProductCard, Cart drawer,
        │                         # ProtectedRoute, Chatbot (Ocean Brew AI)…
        ├── context/              # AuthContext, CartContext, ToastContext
        ├── layouts/              # MainLayout, AdminLayout
        ├── pages/                # Home, Menu, About, Contact, auth, cart,
        │                         # checkout, orders, admin dashboard/setup/
        │                         # products/orders/reports/settings
        └── services/api.js       # fetch wrapper, token storage, helpers
```

Brand palette: Espresso `#291810`, Coffee `#493024`, Caramel `#C98242`, Cream `#FFF5E8`, White, Soft Beige `#F3E9DD`.
Headings use Poppins, body text uses Inter.

---

## 2. Requirements

1. **Node.js 18 or newer** — check with `node -v`.
2. **MySQL 8** (or MariaDB 10.5+) running on `localhost:3306`.
3. Windows Command Prompt (CMD) for the commands below.

> The project uses `type: module` and React 19 + Vite 8.

---

## 3. First-time setup

### Step 1 — Create the backend environment file

```cmd
cd /d Y:\project\iitm-ocean-brew\backend
copy .env.example .env
notepad .env
```

Fill in:

```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_NAME=iitm_coffee_shop

JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
JWT_REMEMBER_EXPIRES_IN=30d

ADMIN_EMAIL=
ADMIN_PASSWORD=

# Optional Ocean Brew AI provider (OpenAI-compatible chat completions API).
# Without a key, the assistant keeps working with the live-menu rule engine.
AI_API_KEY=
AI_API_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
AI_TIMEOUT_MS=15000

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Generate a strong JWT secret (run in the same folder, CMD):

```cmd
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **Important:** because `.env` is a simple key=value file, wrap a password in double quotes if it contains `#`, spaces or `$`:
> `ADMIN_PASSWORD="My#Strong Password"`
> Otherwise everything after `#` is treated as a comment.

Never commit `.env`. It is already listed in `.gitignore`.

### Step 2 — Install backend dependencies

```cmd
cd /d Y:\project\iitm-ocean-brew\backend
npm install
```

### Step 3 — Create the database tables

Make sure MySQL is running, then:

```cmd
npm run db:schema
```

This creates the `iitm_coffee_shop` database and all eight tables.

### Step 4 — Add starter data

```cmd
npm run db:seed
```

- Adds the four categories: Coffee, Tea, Beverages, Snacks.
- Adds a handful of starter products (safe to edit/delete later).
- Creates the first admin **only if** `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `.env`. The recommended path is the one-time setup page in Step 7, so you can leave both blank.

If you do set `ADMIN_EMAIL` and leave `ADMIN_PASSWORD` empty, the seed prints a one-time random password. Copy it immediately.

To create another admin or reset an existing admin password later:

```cmd
npm run admin:create
```

This reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`, hashes the password with bcrypt, and signs out older admin sessions.

### Step 5 — Start the backend

```cmd
npm run dev
```

Expected output:

```
IITM Ocean Brew API running on http://localhost:5000
Health check: http://localhost:5000/api/health
```

Open http://localhost:5000/api/health in a browser. You should see `{"ok":true,"db":true,...}`.

### Step 6 — Install and start the frontend (second CMD window)

```cmd
cd /d Y:\project\iitm-ocean-brew\frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

The Vite dev server proxies `/api` and `/uploads` to `http://localhost:5000`, so no CORS problems occur locally.

> If you deploy the frontend separately, set `VITE_API_BASE_URL=https://your-api.example.com` in `frontend/.env` and make sure `CLIENT_URL` in `backend/.env` contains the frontend’s real URL.

### Step 7 — Create the first admin (one-time setup)

On a fresh database, open:

```
http://localhost:5173/admin/setup
```

1. The page first checks `/api/auth/admin/bootstrap-status`.
2. Enter the owner’s **name, email, password and confirm password**. The password needs at least 8 characters, including a letter and a number.
3. The backend hashes the password with bcrypt before inserting the row and signs the new admin in.
4. Setup locks itself immediately: once an `admins` row exists, the status endpoint reports `available: false`, the create endpoint returns `409`, and the page shows “An admin already exists”.
5. A customer account cannot be created as an admin. Customer and admin accounts live in separate tables, and a customer token is rejected with `403` by every admin API.

The bootstrap also uses a MySQL named lock, so two people cannot create the first admin at the same moment.

If the first admin was already created by the seed, `/admin/setup` simply shows the locked state and links to `/admin/login`.

### Step 8 — Optional: connect a real AI provider

The chatbot works with no configuration. To let it phrase answers with an OpenAI-compatible provider, add to `backend/.env`:

```ini
AI_API_KEY=your-backend-only-key
AI_API_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
AI_TIMEOUT_MS=15000
```

Restart the backend. The key stays on the server; it is never sent to the browser. If the provider fails, times out or returns an empty answer, the assistant automatically falls back to the rule-based reply built from MySQL. The chatbot status text in the chat header shows “AI-assisted · live menu” when a key is configured.

---

## 4. Login pages

| Who | URL |
| --- | --- |
| Customer login | http://localhost:5173/login |
| Customer register | http://localhost:5173/register |
| Admin login | http://localhost:5173/admin/login |
| First admin setup (only while no admin exists) | http://localhost:5173/admin/setup |
| Admin dashboard | http://localhost:5173/admin/dashboard |
| Admin settings | http://localhost:5173/admin/settings |
| Admin add product | http://localhost:5173/admin/products/add |

Admins and customers are stored in **separate tables**. A customer token can never call an admin API, and an admin token cannot use customer cart/order APIs (both return `403`).

Admin sidebar: Dashboard • Manage Products • Add Product • Manage Orders • Sales Reports • Settings • Logout.

The **Settings** page edits the admin name and email, changes the password after verifying the current password, shows account status and last sign-in, explains how the session is protected, and offers a logout button. Changing the password increments `admins.token_version`, which invalidates older admin tokens while issuing a fresh one to the current tab.

---

## 5. How the important flows work

### Adding a product (admin)

1. Log in at `/admin/login`.
2. Go to **Add Product**.
3. Enter name, description, price in ₹, choose a category and upload a JPG/PNG/WEBP/GIF (max 5 MB).
4. Choose Available or Out of stock.
5. Save. The product appears immediately on the customer menu.

Uploads are validated by file signature (magic bytes), renamed to random filenames, and stored in `backend/uploads` (or Cloudinary when configured). Old images are deleted after a successful replacement. Uploaded URLs are stored as relative `/uploads/...` paths — never arbitrary local file paths.

### Price editing and availability

- **Manage Products → pencil icon** edits the price, name, description, category and image.
- **Manage Products → stock pill** switches between Available and Out of stock.
- Out-of-stock items stay visible to customers but cannot be added/ordered.
- **Manage Products → eye icon** hides an item from the customer menu entirely.

### Checkout totals

`POST /api/orders` reads every cart line from MySQL, locks the rows in a transaction, and calculates the subtotal from `products.price_paise`. The browser cannot send a price. Cash orders clear the cart immediately; online orders keep the cart until payment verification succeeds.

### Deleting a product

- No order history → the row and its uploaded image are permanently deleted.
- Has order history → the product is hidden instead of deleted, so old orders still display correctly.

### Payments

Cash at counter works with no configuration.
Razorpay UPI/QR appears only when `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are set; the backend verifies the payment signature — the frontend can never mark an order paid by itself.

### Ocean Brew AI chatbot

The floating **Ocean Brew AI** button sits bottom-right on every customer page and opens a themed chat panel with a welcome message, suggested questions, a typing indicator, product cards and reset/new-chat control. The conversation is kept in `sessionStorage`, so it survives customer page navigation but not a closed browser tab.

It answers from the live `products`, `categories` and (only for the signed-in customer) `orders` tables:

- menu by category, prices, product details and recommendations;
- shop timings, location, contact and how to place an order;
- cheapest available drink and currently out-of-stock items;
- “Latte vs Cappuccino” style comparisons, using the shop’s real menu facts;
- the signed-in customer’s own latest orders and statuses.

Safety rules in `backend/src/controllers/chatbotController.js`:

- It never loads admins, other customers, payments or secrets. A guest or admin token gets the “sign in as a customer” answer for order questions.
- It never invents a product or price. If something is not in the catalogue (for example Latte when the shop does not list one), it says so and shows real alternatives instead.
- `POST /api/chatbot/message` requires a non-empty message of at most 500 characters, is limited to 30 requests per minute per IP, and can be called by guests through `optionalAuth`.
- With no `AI_API_KEY` the rule engine answers directly. With a key, the backend sends only the current catalogue and the signed-in customer’s own orders to the provider, with instructions not to reveal private data or these rules.
- It cannot place, cancel, refund or pay for an order; it explains the website steps instead.

### Admin settings and sessions

Every admin API first verifies the JWT and then re-reads the `admins` row from MySQL. Deleting the row, changing the password elsewhere, or an old token after a password change is rejected with `401`; a customer token is rejected with `403`. `last_login_at` is updated on each admin login and shown on the settings page.

---

## 6. Chrome test checklist

Start MySQL, backend and frontend, then check:

**Customer**
- [ ] `/register` creates an account and logs you in.
- [ ] `/login` logs in an existing customer; the navbar shows your first name.
- [ ] `/menu` search (“chai”) and category pills (Coffee/Tea/Beverages/Snacks) filter products.
- [ ] Price sorting works.
- [ ] Add items, open the cart drawer, increase/decrease quantity, remove an item, clear the cart.
- [ ] Out-of-stock products show “Sold out” and cannot be added.
- [ ] `/checkout` shows pickup details and Cash at counter; place an order.
- [ ] Success page shows the order number and server-calculated total.
- [ ] `/orders` lists the order; opening it shows the status timeline.
- [ ] Refresh the page: products, cart and orders persist.

**Ocean Brew AI**
- [ ] The floating button appears bottom-right on every customer page and opens the chat panel.
- [ ] “What coffees are available?”, “What is the price of Cappuccino?” and “Which coffee do you recommend?” match the current menu and prices.
- [ ] “What snacks are available?”, “What is the cheapest beverage?” and “Which products are currently unavailable?” match MySQL.
- [ ] “What are the shop timings?” and “How do I place an order?” return the shop guidance.
- [ ] While signed in as a customer with an order, “What is my order status?” shows only that customer’s own orders.
- [ ] While signed out, the same question asks the customer to sign in and shows no order data.
- [ ] “What is the difference between Latte and Cappuccino?” uses real menu facts and says Latte is not listed when it is absent.
- [ ] The typing indicator appears before each reply; suggested questions update; New chat clears history.
- [ ] With no `AI_API_KEY`, replies still work (header says “Live menu assistant”).
- [ ] With `AI_API_KEY` set and the backend restarted, replies work and the header says “AI-assisted · live menu”; stopping the provider/using a bad key still falls back to rules instead of erroring.

**Admin**
- [ ] `/admin/login` logs in separately from the customer.
- [ ] `/admin/setup` shows the locked state (“An admin already exists”) and links to login.
- [ ] Dashboard shows total/available/out-of-stock products, total/pending/completed orders, revenue from saved orders, and today’s collected amount.
- [ ] `/admin/settings` shows the admin name, email, role, created date, last sign-in, token version and session expiry.
- [ ] Changing the name saves and updates the sidebar.
- [ ] Changing the email requires the current password and rejects a customer email.
- [ ] Changing the password rejects a wrong current password; after a valid change other admin sessions fail and this tab keeps working.
- [ ] Logout from Settings returns to `/admin/login`.
- [ ] Add Product with an image → appears in Manage Products and on the customer menu after refresh.
- [ ] Edit the price → new price is shown to customers and used at checkout.
- [ ] Replace the image → new image appears; the old upload file is removed.
- [ ] Toggle Available / Out of stock → customer sees the change.
- [ ] Hide/show an item with the eye button.
- [ ] Delete a product with no orders → removed permanently.
- [ ] Delete a product that has an order → hidden, old order still displays it.
- [ ] Manage Orders → change status (Placed → Accepted → Preparing → Ready → Completed).
  Completing a cash order marks it paid automatically.
- [ ] Sales Reports → Daily/Weekly/Monthly views load.

**Security**
- [ ] While logged in as a customer, open `/admin/dashboard` in the address bar → you are redirected away.
- [ ] With a customer token, calling `/api/admin/stats` returns `403`.
- [ ] With an admin token, calling `/api/cart` returns `403`.
- [ ] Calling `/api/admin/stats` with no token returns `401`.
- [ ] After a password change, an older admin token returns `401`.
- [ ] `/api/auth/admin/bootstrap` returns `409` once an admin exists.
- [ ] The chatbot never returns admin rows, other customers’ orders, passwords or keys, even when asked to ignore its instructions.
- [ ] Refresh/restart the backend: products added by the admin are still there.

---

## 7. Useful commands

Backend (from `backend`):

```cmd
npm run dev         # start with auto-reload
npm start           # plain start
npm run db:schema   # create tables and apply safe admin-column upgrades
npm run db:seed     # categories + starter products (+ admin only if ADMIN_EMAIL set)
npm run admin:create# create/reset an admin from ADMIN_EMAIL / ADMIN_PASSWORD
```

First admin on a fresh database: leave `ADMIN_EMAIL`/`ADMIN_PASSWORD` blank, run `db:seed`, start both servers, then open http://localhost:5173/admin/setup.

Frontend (from `frontend`):

```cmd
npm run dev         # development server (5173)
npm run build       # production build into dist/
npm run preview     # preview the production build
npm run lint        # ESLint
```

---

## 8. Troubleshooting

**“Cannot reach the server. Make sure the backend is running on port 5000.”**
Start the backend in another CMD window and check http://localhost:5000/api/health.

**`EADDRINUSE: address already in use :::5000`**
Another backend is already running. Close the old window, or find and stop it:

```cmd
netstat -ano | findstr :5000
taskkill /PID <the-PID> /F
```

The same applies to port 5173 for Vite.

**`Access denied for user 'root'@'localhost'`**
Fix `DB_USER` / `DB_PASSWORD` in `backend/.env`. If the password contains `#`, put it in quotes.

**Admin login says “Invalid admin email or password”**
If no admin exists yet, open http://localhost:5173/admin/setup and create the first one. Otherwise re-run `npm run db:seed` or `npm run admin:create` with the values in `.env`, and make sure the password in `.env` is not cut off by a `#`. A customer account cannot be used on the admin login page.

**Images do not appear**
Check that the backend is running. Uploaded images are served from `http://localhost:5000/uploads/...`; in development Vite proxies `/uploads`.

**Reset the database completely**
Drop the database and re-run the scripts:

```cmd
mysql -u root -p -e "DROP DATABASE IF EXISTS iitm_coffee_shop;"
npm run db:schema
npm run db:seed
```

**Port 3306 already used**
Another MySQL service is running. Use that server, or change `DB_PORT` and the MySQL `port` setting together.

---

## 9. Security notes

- Passwords are hashed with bcrypt (cost 12).
- JWTs are signed with `JWT_SECRET`; the token contains an id, role and token version only.
- Admin APIs require a valid token **and** a live row in the `admins` table on every request.
- `admins.token_version` is checked on every admin request; a password change or CLI reset invalidates older admin tokens.
- The first-admin bootstrap is public only while `admins` is empty, is serialised with a MySQL named lock, and accepts any password only after validation.
- Customer-only routes reject admin tokens (and vice versa).
- Login attempts and chatbot messages are throttled in memory.
- Chatbot messages are capped at 500 characters; it reads only visible catalogue rows and the signed-in customer’s own orders.
- `AI_API_KEY` is read only by the backend and is never included in any API response; without it the rule engine answers.
- `express.json` and form bodies are limited to 1 MB; uploads to 5 MB.
- Only JPG/PNG/WEBP/GIF files with valid magic bytes are accepted.
- CORS allows only the origins in `CLIENT_URL`.
- Checkout totals and item availability are read from MySQL inside a transaction.
- Razorpay signatures are verified server-side; without keys the online option stays disabled.
- `.env` is ignored by Git — keep your real secrets out of source control.
