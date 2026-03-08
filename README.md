# Vehicle Rental Frontend

Production-style React frontend for the Vehicle Rental System backend.

## Stack

- React + TypeScript + Vite
- TanStack Router (route guards + role access)
- TanStack Query (server-state + caching)
- React Hook Form + Zod (typed forms + validation)
- Lucide React icons

## Features

- Register + Login
- JWT token session handling with `/auth/me`
- Protected app routes
- Role-based authorization (`ADMIN` only routes)
- Vehicles, Rentals, Payments pages
- Admin vehicle creation form

## Run

```bash
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_BASE_URL` to your backend base URL (default: `http://localhost:3000`).
