# ServEase – On-Demand Home Services Marketplace

ServEase is a home services marketplace MVP that connects customers with service providers. Customers can explore services, book appointments, track booking status and submit reviews. Providers can manage assigned jobs, while administrators manage services, providers and bookings.

## Technology Stack

| Layer | Technologies |
|---|---|
| Customer & Provider Mobile App | React Native, Expo |
| Admin Dashboard | Next.js, React |
| Backend API | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Testing | Jest, Supertest |

## Project Structure

```text
ServEase/
├── mobile/          # Customer and Provider mobile application
├── admin/           # Next.js Admin Dashboard
├── backend/         # Express API and Prisma database
├── .env.example     # Environment variable template
├── .gitignore
├── README.md
└── NOTES.md
```

## Implemented Features

### Customer
- Register and log in.
- Browse and search available services.
- Filter services by category.
- Book a service by selecting a date, time slot and address.
- View booking status.
- Cancel pending bookings.
- Submit a rating and review after job completion.

### Service Provider
- Register for a provider account.
- Access the application after admin approval.
- View available jobs and assigned bookings.
- Accept bookings.
- Start and complete jobs.

### Administrator
- View dashboard metrics and booking status counts.
- View and approve or suspend service providers.
- View and manage bookings.
- Reassign bookings to providers.
- Cancel bookings.
- Create, edit, activate and deactivate services.

### Security and Validation
- JWT-based authentication.
- Password hashing with bcrypt.
- Role-based authorization.
- Booking ownership checks.
- Booking status transition validation.
- Duplicate booking and review prevention.

## Local Setup

### Prerequisites
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/vinni-905/ServEase.git
cd ServEase
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory using `.env.example` as a reference.

Configure your PostgreSQL connection string and JWT secret.

### 3. Set up the database

Create a PostgreSQL database named `servease`.

Run:

```bash
npx prisma migrate deploy
npx prisma generate
npm run seed
```

### 4. Start the backend

```bash
npm run dev
```

The API runs at:

`http://localhost:5000`

Health check:

`http://localhost:5000/api/health`

### 5. Start the Admin Dashboard

Open another terminal:

```bash
cd admin
npm install
npm run dev
```

Open `http://localhost:3000`.

### 6. Start the Mobile App

Open another terminal:

```bash
cd mobile
npm install
npx expo start --tunnel
```

Scan the QR code using Expo Go.

For physical-device testing, configure the mobile app's API URL to use your computer's reachable local network IP address instead of `localhost`. Ensure the backend is accessible through the network.

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Customer | demo.customer@servease.demo | Customer@123 |
| Provider | demo.provider@servease.demo | Provider@123 |
| Admin | admin@servease.demo | Admin@123 |

These are development-only demo credentials. Do not use them in production.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a customer or provider |
| POST | `/api/auth/login` | Log in |
| GET | `/api/services` | Browse and search services |
| GET | `/api/services/categories` | List categories |
| POST | `/api/bookings` | Create a booking |
| GET | `/api/bookings/mine` | View customer bookings |
| GET | `/api/bookings/provider/jobs` | View provider jobs |
| POST | `/api/bookings/:id/accept` | Accept a booking |
| POST | `/api/bookings/:id/start` | Start a job |
| POST | `/api/bookings/:id/complete` | Complete a job |
| POST | `/api/bookings/:id/cancel` | Cancel a pending booking |
| POST | `/api/bookings/:id/reviews` | Submit a review |
| GET | `/api/admin/dashboard` | View admin metrics |
| GET | `/api/admin/providers` | View providers |
| GET | `/api/admin/bookings` | View bookings |

Protected endpoints require a valid JWT bearer token and the appropriate role.

## Booking Lifecycle

```text
PENDING → ACCEPTED → IN_PROGRESS → COMPLETED
    └──────────────→ CANCELLED
```

Customers can cancel their own pending bookings. Providers manage the accepted job lifecycle.

## Automated Tests

The backend uses Jest and Supertest.

Run the tests:

```bash
cd backend
npm test
```

Current test coverage includes:
- API health check.
- Service catalog response.
- Authentication protection for customer bookings.

## Scope Limitations

This MVP focuses on the core service marketplace workflow. Live GPS tracking, integrated payments and in-app chat are outside the current implementation scope.

## Repository

GitHub: https://github.com/vinni-905/ServEase