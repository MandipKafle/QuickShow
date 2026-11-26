# 🎬 QuickShow — Movie Ticket Booking Platform

> 🚀 **Note:** This is my first proper **MERN** practice project! Built from scratch to master full-stack web development, user authentication, interactive seat booking, real-time background job processing, and multi-gateway payment integration.

---

## 🌟 Overview

**QuickShow** is a modern, full-stack movie ticket booking web application. It offers users a seamless cinema experience—from browsing trending movies and watching trailers to picking seats in real-time and completing secure checkouts via **Stripe** or **eSewa**. 

It also includes a dedicated **Admin Portal** to manage movies, schedule showtimes, track seat occupancy, and monitor booking transactions.

---

## ✨ Features

### 👤 User Experience
- 🎞️ **Browse Movies & Shows**: Live movie listings, trailers, descriptions, cast, ratings, and release dates powered by the TMDB API.
- 💺 **Interactive Seat Selection**: Visual cinema seat layout with real-time seat reservation and pricing.
- 💳 **Dual Payment Gateways**:
  - **Stripe**: International card payment integration.
  - **eSewa**: Local Nepalese digital wallet checkout & verification.
- ⏳ **Automated Seat Release (Inngest)**: Unpaid seat reservations are automatically released after 10 minutes to prevent seat locking.
- 📧 **Automated Booking Confirmation Emails**: Instant receipt and booking confirmation sent via Brevo (SMTP) upon successful payment.
- 🔐 **Authentication & User Profiles**: Secure authentication, login, sign-up, and session management using Clerk.
- ❤️ **Favorites & History**: Save favorite movies and view past booking history with digital access tickets.

### 🛡️ Admin Dashboard
- 📊 **Overview & Analytics**: View total bookings, revenue, and active shows.
- ➕ **Show Management**: Add new movies, configure theater showtimes, screen types, and seat prices.
- 📋 **Booking Monitoring**: Real-time list of all confirmed, pending, and cancelled bookings.

---

## 🛠️ Tech Stack

### Frontend (`/client`)
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Routing**: [React Router DOM v7](https://reactrouter.com/)
- **Authentication**: [@clerk/clerk-react](https://clerk.com/)
- **HTTP Client**: [Axios](https://axios-http.com/)
- **Icons & UI**: [Lucide React](https://lucide.dev/), [React Hot Toast](https://react-hot-toast.com/), [React Player](https://github.com/cookpete/react-player)

### Backend (`/Server`)
- **Runtime & Framework**: [Node.js](https://nodejs.org/) + [Express 5](https://expressjs.com/)
- **Database**: [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/)
- **Event-Driven Background Jobs**: [Inngest](https://www.inngest.com/) (seat auto-release & Clerk user sync)
- **Authentication**: [@clerk/express](https://clerk.com/)
- **Payments**: [Stripe SDK](https://stripe.com/) & [eSewa ePay API](https://esewa.com.np/)
- **Email Service**: [Nodemailer](https://nodemailer.com/) via Brevo SMTP
- **External Movie API**: [The Movie Database (TMDB) API](https://www.themoviedb.org/)

---

## 📁 Project Structure

```text
QuickShow/
├── client/                     # Frontend (React + Vite)
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── assets/             # Images, icons, and media
│   │   ├── components/         # Reusable UI components (Navbar, Footer, etc.)
│   │   ├── context/            # Global state (AppContext)
│   │   ├── lib/                # Utility & formatting helpers
│   │   └── pages/              # App routes & views
│   │       ├── admin/          # Admin portal (Dashboard, AddShows, ListBookings)
│   │       ├── Home.jsx        # Landing page
│   │       ├── MovieDetails.jsx# Details, cast & trailers
│   │       ├── SeatLayout.jsx  # Interactive seat picker
│   │       └── MyBookings.jsx  # User booking history
│   ├── vercel.json             # Vercel SPA routing configuration
│   └── package.json
│
├── Server/                     # Backend API (Express + MongoDB)
│   ├── configs/                # MongoDB & Nodemailer setup
│   ├── controllers/            # Show, booking, auth, user & webhook logic
│   ├── inngest/                # Event workflows & automated background tasks
│   ├── middleware/             # Admin protection & auth verification
│   ├── models/                 # Mongoose schemas (User, Movie, Show, Booking)
│   ├── routes/                 # Express API endpoints
│   ├── utils/                  # Token signing & payment helper utilities
│   ├── server.js               # Entry point & Express server configuration
│   └── package.json
│
├── .gitignore                  # Git ignore rules (protects .env files)
└── README.md                   # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account or a local MongoDB instance
- [Clerk](https://clerk.com/) account for authentication keys
- [TMDB](https://www.themoviedb.org/) API Read Access Token
- *(Optional)* [Stripe](https://stripe.com/) & [Inngest](https://www.inngest.com/) accounts for payments and workflows

### 2. Clone the Repository
```bash
git clone https://github.com/MandipKafle/QuickShow.git
cd QuickShow
```

### 3. Server Setup
```bash
cd Server
npm install
```

Create a `.env` file in the `Server` directory (use the reference template below):
```bash
cp .env.example .env
```

Start the backend development server:
```bash
npm run server
# or
npm start
```
The server will start on `http://localhost:3000`.

### 4. Client Setup
Open a new terminal window:
```bash
cd client
npm install
```

Create a `.env` file in the `client` directory:
```bash
cp .env.example .env
```

Start the frontend development server:
```bash
npm run dev
```
The application will be live at `http://localhost:5173`.

---

## 🔐 Environment Variables

### Client (`client/.env`)
```env
VITE_CURRENCY=Rs.
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_BASE_URL=http://localhost:3000
VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
```

### Server (`Server/.env`)
```env
# Database
MONGODB_URI=your_mongodb_connection_string

# App URLs
CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:3000

# Clerk Auth
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

# TMDB Movie API
TMDB_API_KEY=your_tmdb_read_access_token

# Inngest Background Jobs
INNGEST_EVENT_KEY=your_inngest_event_key
INNGEST_SIGNING_KEY=your_inngest_signing_key

# Stripe Payment
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# eSewa Payment (Nepal)
ESEWA_PRODUCT_CODE=EPAYTEST
ESEWA_SECRET_KEY=8gBm/:&EnhH.1/q
ESEWA_FORM_URL=https://rc-epay.esewa.com.np/api/epay/main/v2/form
ESEWA_STATUS_URL=https://rc.esewa.com.np/api/epay/transaction/status/

# Nodemailer / Brevo SMTP
SENDER_EMAIL=your_email@example.com
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password

# Admin Credentials & Security
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
WATCH_TOKEN_SECRET=your_custom_secret_key
```

---

## 🌐 Deployment Notes (Vercel)

When deploying to **Vercel**:
1. Deploy the **Server** first to get its live URL (e.g., `https://quickshow-api.vercel.app`).
2. Add `VITE_BASE_URL=https://quickshow-api.vercel.app` to your **Client** Vercel environment variables and redeploy the client.
3. Update `CLIENT_URL` and `SERVER_URL` in the **Server** Vercel environment variables to reflect production domains.
4. Ensure your Clerk allowed origins and Stripe/eSewa callback URLs point to your live deployment domains.

---

## 💡 What I Learned

Building this project helped me master:
- Structuring scalable full-stack MERN architectures.
- Integrating external OAuth and user identity management with **Clerk**.
- Handling real-time cinema seat mapping and optimistic seat reservation states.
- Running background jobs and delayed tasks with **Inngest** for automated seat release.
- Implementing dual online payment gateways (**Stripe** & **eSewa**) with webhook handlers.
- Sending transactional confirmation emails using **Nodemailer**.

---

## 👤 Author

- **Mandip Kafle** — [GitHub](https://github.com/MandipKafle)

⭐ *If you find this project helpful or interesting, please give it a star!*
