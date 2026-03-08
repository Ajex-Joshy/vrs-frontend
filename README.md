# Vehicle Rental Frontend

Frontend application for the Vehicle Rental System.

Built with React + TypeScript and integrated with the backend APIs for authentication, role-based access, vehicle discovery, rental booking, and payment tracking.

## Tech Stack

- React 18
- TypeScript
- Vite
- TanStack Router
- TanStack Query
- React Hook Form + Zod
- Recharts (dashboard charts)
- Lucide React (icons)

## Key Product Behavior

### Public Access

- Anyone can browse vehicles on `/vehicles` without login.
- Home (`/`) redirects guests to `/vehicles`.

### Authentication

- Login and registration via `/auth/login` and `/auth/register`.
- JWT access token stored in localStorage.
- Session resolved through `/auth/me`.

### Authorization

- `USER`
  - Home experience is vehicle browsing.
  - Can book available vehicles.
  - Can view own rentals and payments.
- `ADMIN`
  - Can access operations dashboard.
  - Can create and edit vehicles.
  - Can manage rentals.

### Booking + Payments

- Booking is initiated from Vehicles page.
- For signed-in users, booking opens Razorpay checkout.
- Payment records are shown in Payments page.

## Routes

- Public:
  - `/`
  - `/vehicles`
  - `/login`
  - `/register`
- Authenticated:
  - `/app/vehicles`
  - `/app/rentals`
  - `/app/payments`
- Admin-only:
  - `/app`
  - `/app/admin/vehicles/new`

## Environment

Create `.env` from `.env.example`.

```env
VITE_API_BASE_URL=http://localhost:3000
```

## Local Development

```bash
npm install
npm run dev
```

Dev server starts at `http://localhost:5173`.

## Scripts

- `npm run dev` - start dev server
- `npm run typecheck` - run TypeScript checks
- `npm run build` - production build
- `npm run preview` - preview production build

## Project Structure

```text
src/
  app/               # router + providers
  components/        # reusable UI blocks
  features/
    auth/            # auth api, session query, token storage
    vehicles/        # vehicle api
    rentals/         # rental api
    payments/        # payment api
  lib/               # api client, query client, shared types, razorpay loader
  routes/            # page-level route components
  styles.css         # global design system
```

## Notes

- The frontend expects backend CORS to allow `http://localhost:5173`.
- Booking and payment flows require backend to be running and properly configured with Razorpay keys.
