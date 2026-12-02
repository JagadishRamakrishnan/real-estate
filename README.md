# Real Estate Listing API

Standalone Express and TypeScript API for the sibling `frontend` application.
The backend uses PostgreSQL through Prisma, JWT access tokens with rotating
HTTP-only refresh cookies, Zod request validation, and Cloudinary image storage.

## Requirements

- Node.js 22.18 or newer
- PostgreSQL 14 or newer
- Cloudinary account credentials to enable image uploads

## Setup

1. Create `backend/.env` with a PostgreSQL `DATABASE_URL`, two different
   `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values (at least 32 characters
   each), and optionally set `CLIENT_URL` (defaults to
   `http://localhost:3000`) and `DASHBOARD_URL` (defaults to
   `http://localhost:3001`). Cloudinary variables are only needed for uploads.
2. Install packages with `npm install`.
3. Generate the Prisma client with `npm run db:generate`.
4. Apply the committed PostgreSQL migrations with `npm run db:migrate`.
5. Add your own properties through the API or Prisma Studio
   (`npm run db:studio`). The projects migration seeds the three existing
   developments, and the hero-content migration seeds the current page hero
   copy and images. Manage projects, hero sections, and contact messages in the
   admin dashboard. No properties or user accounts are seeded.
6. Start the API with `npm run dev`.

For local development, run the API from `backend` and the website from
`frontend` in two separate terminals:

```powershell
# Terminal 1
cd backend
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

```powershell
# Terminal 2
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` for the website. The API listens at
`http://localhost:4000` by default. Set `NEXT_PUBLIC_API_URL` in the frontend
environment if the API runs at a different address.
Run the separate agent/admin dashboard from a third terminal:

```powershell
cd dashboard
npm install
npm run dev
```

Open `http://localhost:3001`. It uses the same API and visual palette but does
not modify or replace the `frontend` application. Set `DASHBOARD_URL` in
`backend/.env` if you run the dashboard at a different origin.
Set `NEXT_PUBLIC_API_URL` in `dashboard/.env.local` if the API runs at a
different address.

Property cards show published records only. Use Prisma Studio to add your
property records and set their status to `PUBLISHED`, or create/publish them
through the authenticated property API. Creating properties through that API
requires an `AGENT` or `ADMIN` account; public signup creates `USER` accounts.

The API listens on port `4000` by default. OpenAPI UI is available at
`http://localhost:4000/api-docs`; the JSON specification is at
`http://localhost:4000/api-docs.json`.

## Scripts

- `npm run dev` starts the TypeScript server with Node's native type stripping.
- `npm run build` compiles the API to `dist/`.
- `npm start` starts the compiled server.
- `npm run typecheck` runs a strict TypeScript check.
- `npm run db:generate` generates the Prisma client.
- `npm run db:migrate` creates/applies a development migration.
- `npm run db:deploy` applies committed migrations in production.
- `npm run db:studio` opens Prisma Studio for managing database records.

## API endpoints

All versioned routes are under `/api/v1`.

- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`,
  `POST /auth/logout`, authenticated `GET /auth/me`, and `PATCH /auth/me` to
  update the signed-in user's name and phone number.
- Authenticated `GET /wishlist`, `POST /wishlist/:propertyId`, and
  `DELETE /wishlist/:propertyId` for a user's saved published listings.
- `GET /properties` (also available at `/properties/search`) supports city,
  locality, budget, property type, bedrooms, sorting, and cursor pagination.
- `GET /properties/:id` and `GET /properties/:id/similar`
- Authenticated agent/admin `POST /properties`, `PATCH /properties/:id`, and
  `DELETE /properties/:id`; agents can manage only their own listings and only
  admins can change listing status.
- Authenticated agent/admin `GET /properties/manage` lists all listings for an
  admin and only owned listings for an agent, including drafts.
- Authenticated admin `GET /agents`, `POST /agents`, `PATCH /agents/:id`, and
  `DELETE /agents/:id` manage agent accounts. Public registration still creates
  only `USER` accounts.
- Authenticated `POST /properties/:id/images` accepts multipart form data with
  an `images` field. `DELETE /properties/:id/images/:imageId` removes an image.
- Public `POST /properties/:propertyId/inquiries` submits an enquiry.
  Authenticated agent/admin `GET /inquiries` lists enquiries and
  `PATCH /inquiries/:id/status` updates their status.
- Public `GET /projects` lists developments. Authenticated admins can
  `POST /projects`, `PATCH /projects/:id`, and `DELETE /projects/:id`.
- Public `GET /hero-content/:page` returns the configured hero content for
  `HOME`, `ABOUT`, `CONTACT`, `PROJECTS`, `PROPERTIES`, or `SERVICES`.
  Authenticated admins can manage content through `GET /hero-content/manage`,
  `POST /hero-content`, `PATCH /hero-content/:id`, and
  `DELETE /hero-content/:id`. The homepage supports ordered slides; other pages
  each have one editable hero. Create/update accepts an optional multipart
  `image` upload, stored through Cloudinary, or an `imageUrl`.
- Public `POST /contact-messages` saves a contact form message to PostgreSQL
  without sending email. Authenticated admins can list messages with
  `GET /contact-messages`.
- `GET /health` and `/api/v1/health` check the API and database connection.

## API conventions

Successful responses use
`{ "success": true, "data": ... }`; errors use
`{ "success": false, "error": { "code": ..., "message": ... } }`.
Property search uses keyset pagination: pass `limit` and optionally the
`cursor` returned as `nextCursor`.

Access tokens are sent in the `Authorization: Bearer <token>` header. Refresh
tokens are rotated, stored hashed in the database, and delivered through an
HTTP-only cookie. Set `CLIENT_URL` to the exact browser origin. Image upload
credentials are optional until uploads are enabled; all three Cloudinary
variables must be configured together. Uploads default to at most five images
per request and 5 MB per image; both limits are configurable within the
validated environment bounds.
Hero titles are limited to 120 characters, descriptions to 500 characters, and
eyebrows and homepage search card titles to 80 characters. Admin hero image
uploads accept JPEG, PNG, and WebP.

## Roles

- `USER` can register, log in, and submit property enquiries.
- `AGENT` can manage listings they own and their enquiries.
- `ADMIN` can manage all listings and enquiries.

The dashboard admits only `AGENT` and `ADMIN` accounts. Admins can manage agent
accounts, projects, hero sections, all listings, enquiries, and contact
messages; agents can manage only their own listings and inquiries. Registration
always creates a `USER`; only an authenticated admin can create agent accounts.
Promote the initial admin account through a trusted database operation; no
account or role selection is exposed during public registration.
