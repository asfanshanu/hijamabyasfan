# Hijama by Shanu

Website and appointment system for a cupping therapy practice in Karnataka, India.

**Live:** https://hijamabyshanu.netlify.app

## Features

**For clients**
- Pick an open time slot and request an appointment, with no account needed
- Read about services, the session process, certification and common questions

**For the owner** (`/admin`)
- Confirm, reschedule, complete, decline or cancel appointments
- Open and close time slots
- Edit services, FAQs, the certificate and contact details

## Stack

- Next.js 16 (App Router, Server Actions), React 19 and TypeScript
- Supabase for Postgres, authentication and image storage
- Tailwind CSS 4
- React Hook Form and Zod for forms
- Netlify for hosting

## How booking works

Visitors can't write to the database tables directly. The booking form calls one Postgres function, `request_appointment`, which checks the input, locks the slot and creates the request in a single transaction. A unique index allows only one active appointment per slot.

A trigger keeps each slot in step with its appointment: pending reserves it, confirming books it, and declining or cancelling reopens it. Row Level Security limits appointment records to accounts listed in `admin_profiles`.

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase settings the app runs in demo mode: data is saved to `.data/demo_db.json`, and any email and password opens `/admin`. Never deploy it without the settings below.

### Connect Supabase

1. Create a Supabase project and run the files in `supabase/migrations` in order.
2. Add a `.env.local` file:

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your publishable key |
   | `NEXT_PUBLIC_SITE_URL` | The site's public address, used in the sitemap |

3. Create a user in Supabase Auth, then add that user's ID and name to the `admin_profiles` table.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project structure

```
app/                  Public page, admin pages, sitemap and robots
components/sections/  Sections of the public page
lib/actions/          Server Actions for bookings, slots and site content
lib/supabase/         Supabase clients and configuration
supabase/migrations/  Tables, security policies and booking functions
```
