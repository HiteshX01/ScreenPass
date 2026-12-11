# ScreenPass — Movie Ticket Booking Platform

A full-stack MERN movie ticket booking application built for theater owners to list shows and for movie-goers to browse, select tiered seats, and book tickets with a 10-minute seat hold window.

---

## Features

### For Movie-Goers
- **Guest-Friendly Browsing:** Browse now-showing movies, cast, ratings, trailers, theater locations, and live seat availability without signing up first.
- **Lazy Email & Password Auth:** Simple JWT + bcrypt registration/login modal triggered only when proceeding to checkout or saving favorites.
- **Interactive Seat Map:**
  - **Tiered Seat Pricing** (visible before selecting any seats): **Silver** (Front), **Gold**, **Platinum**, and **Recliners** (Luxury Back Row).
  - Clear **Sold / Held** indicators (`X`), live 15-second availability polling, curved breathing screen animation, and mobile-friendly horizontal scroll.
  - Passed showtimes are automatically crossed out and disabled.
- **10-Minute Seat Hold & Checkout:** Atomic MongoDB seat locking holds selected seats for 10 minutes with a live countdown in **My Bookings** before payment confirmation or cancellation.

### For Theater Owners & Admins
- **Super Admin (`.env`):** Fixed owner account with exclusive access to **Manage Admins** (`/admin/manage-admins`) to create or remove theater admin accounts.
- **Theater Admins (`/admin`):**
  - **Dashboard:** Total paid bookings, total revenue, active shows, and total users.
  - **Add Shows:** Fetch now-playing movies from TMDB, set theater location, base ticket price, and multiple IST showtimes.
  - **List Shows & Bookings:** Track seats sold, per-show earnings, and customer booking statuses.

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4, React Router v7, Axios, Lucide React, React Hot Toast, React Player
- **Backend:** Node.js, Express 5, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Nodemailer (optional Brevo SMTP)
- **Movie Data:** TMDB API (`api.themoviedb.org/3`)

---

## Getting Started

### 1. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables

Create `server/.env` (see `server/.env.example`):
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_random_jwt_secret
TMDB_API_KEY=your_tmdb_read_access_token
SUPER_ADMIN_EMAIL=owner@screenpass.com
SUPER_ADMIN_PASSWORD=your_super_admin_password

# Optional (for confirmation emails via Brevo SMTP)
SMTP_USER=
SMTP_PASS=
SENDER_EMAIL=
```

Create `client/.env` (see `client/.env.example`):
```env
VITE_BASE_URL=http://localhost:3000
VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
VITE_CURRENCY=₹
```

### 3. Run Locally
```bash
# Terminal 1 — Backend (http://localhost:3000)
cd server
npm run server

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## Project Structure

```text
ScreenPass/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── components/     # Navbar, AuthModal, AdminLogin, BrandLogo, Footer, etc.
│       ├── context/        # AppContext (JWT session, shows, favorites)
│       ├── lib/            # Date/time formatters & seat tier pricing
│       └── pages/          # Home, Movies, MovieDetails, SeatLayout, MyBookings, admin/*
└── server/                 # Express + MongoDB backend
    ├── configs/            # MongoDB & Nodemailer setup
    ├── controllers/        # Auth, Show, Booking, User, Admin controllers
    ├── middleware/         # JWT requireUser, protectAdmin, protectSuperAdmin
    ├── models/             # User, Movie, Show, Booking schemas
    ├── routes/             # Express API routers
    └── utils/              # Atomic seat release, 10-min hold cleanup, tier pricing
```

---
