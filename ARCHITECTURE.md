# Landa - Malta Flatmate Finder

A web application for finding flatmates and rooms in Malta. Built with React, TypeScript, Tailwind CSS, and Supabase.

> **📝 Living Document**: This file is treated as a living document and should be updated whenever architecture-affecting changes are made. This includes:
> - Database schema or migrations
> - RLS policies
> - Cron jobs
> - Edge functions
> - Auth or security-related logic
> - External integrations (e.g. Resend)
>
> UI-only or copy changes do NOT require documentation updates.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Getting Started](#getting-started)
- [Database Schema](#database-schema)
- [Authentication](#authentication)
- [Server-Side Functions](#server-side-functions)
- [Cron Jobs & Background Tasks](#cron-jobs--background-tasks)
- [API Endpoints](#api-endpoints)
- [Security Considerations](#security-considerations)
- [External Integrations](#external-integrations)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                         │
├─────────────────────────────────────────────────────────────────┤
│  Pages: Index, Auth, Ads, AdDetail, CreateAd, EditAd, MyAds,    │
│         Messages, Profile, Settings                              │
├─────────────────────────────────────────────────────────────────┤
│  Hooks: useAuth, useAds, useMessaging, useProfile               │
├─────────────────────────────────────────────────────────────────┤
│  Components: Layout, Header, Footer, AdCard, AdFilters          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Supabase (Backend)                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Database   │  │     Auth     │  │   Storage    │          │
│  │  (PostgreSQL)│  │   (Built-in) │  │  (ad-images) │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Edge Functions                          │   │
│  │  • send-expiry-reminders (Email notifications)            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Row Level Security (RLS)                      │   │
│  │  Enforces data access control at the database level       │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, shadcn/ui components
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router DOM
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **Email**: Resend

### Backend Ownership Assumptions

- Supabase project, database schema, RLS, Storage, and Edge Functions are owned and managed directly.
- No third-party platform dependencies; secrets and scheduled jobs live in Supabase.
- Production changes are tracked via migrations and documented in this file.

### Beta Behavior Notes

- Listings use pagination with a "Load more" button and skeleton loaders.
- Daily ad creation is limited to 3 ads per user per 24 hours (DB trigger enforced).
- Public beta banner is dismissible via localStorage.
- Feedback is collected via Google Form when `VITE_FEEDBACK_URL` is set.
- Reports are moderated manually in Supabase (no admin UI in-app).

### Messages (Chat) Architecture

- The Footer is hidden on `/messages` routes to prevent overlap with the chat composer.
- Messages uses a fixed-height shell with internal scrolling so the composer stays visible.
- Sending is optimistic to keep UI responsive while the insert completes.
- Realtime inserts are de-duplicated by id and reconcile pending optimistic messages.
- Photo messaging stores metadata in `message_attachments` and files in the private `message_attachments` bucket.
- Files are stored at `conversations/{conversationId}/{messageId}/{uuid}.{ext}` and accessed via signed URLs.
- RLS allows only conversation participants to select/insert attachment records; storage policies restrict file access to participants and owners.
- Update limits in `src/pages/Messages.tsx` (types, max 5 files, 5MB each) if requirements change.
- Flow: create message -> upload images -> insert attachment rows -> fetch signed URLs for display.
- Local test checklist: send image-only, send text+image, confirm recipient sees images, verify non-participants cannot query attachments.
- Message bubbles and attachment grids are width-constrained (`max-w-*`, `min-w-0`, `overflow-x-hidden`) to prevent image attachments from expanding the chat layout.

### SEO Listing Routes

- Clean listing routes (`/rooms`, `/flatmates`, and location slugs) map to the Ads page without query params.
- `src/lib/locationRegistry.ts` defines the slug list and friendly names for SEO routes.
- Ads page derives a location id from the registry + `malta_locations`; unknown slugs show a friendly fallback.

## Content & SEO System

- Blog posts live in `content/blog/*.md`; each file becomes `/blog/{slug}` where the filename is the slug.
- Blog uses a lightweight browser-safe frontmatter parser (no `gray-matter`).
- Supported frontmatter fields: `title`, `description`, `date`, `cover`, `tags`, `locationSlug`.
- Blog routes are pre-rendered with `vite-plugin-prerender` + `@prerenderer/renderer-jsdom` for full HTML, meta tags, and JSON-LD; marketplace pages stay SPA.
- To add a post: create a markdown file in `content/blog`, add frontmatter (title, description, date, optional cover, optional locationSlug), write content, run `npm run build`, and deploy. The sitemap updates automatically.
- Posts can include `locationSlug`, which powers CTA links to `/rooms/{locationSlug}` and `/flatmates/{locationSlug}`.
- `/register` is a legacy alias that client-side redirects to `/signup`.

### How blog prerendering works in production

- `vite-plugin-prerender` builds static HTML for `/blog` and `/blog/:slug` only.
- Blog slugs come from the filenames in `content/blog/*.md` via `getAllPosts()`.
- Build runs via `npm run build` (Vite) and outputs to `dist/`.

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or bun
- Supabase project you own (no Lovable dependency)

### Environment Variables

The following environment variables are managed by the project owner:

- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Supabase anon key
- `VITE_FEEDBACK_URL` - Google Form URL for beta feedback (optional; hides buttons if unset)

### Secrets (Configured in Supabase)

- `PROJECT_SUPABASE_URL` - Supabase project URL for Edge Functions
- `PROJECT_ANON_KEY` - Supabase anon key for Edge Functions
- `PROJECT_SERVICE_ROLE_KEY` - Service role key for server-side access in Edge Functions
- `RESEND_API_KEY` - Resend API key for sending emails
- `CRON_SECRET` - Shared secret for scheduled triggers calling `send-expiry-reminders`

---

## Database Schema

### Core Tables

#### `profiles`
User profile information, created automatically on signup.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key (matches auth.users.id) |
| email | text | User email |
| full_name | text | Display name |
| bio | text | User bio (optional) |
| avatar_url | text | Profile picture URL (optional) |
| whatsapp_number | text | WhatsApp contact (optional) |
| created_at | timestamptz | Account creation date |
| updated_at | timestamptz | Last profile update |

#### `profiles_public` (view)
Public-safe profile fields used for ad cards and public profile pages.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Profile id |
| full_name | text | Display name |
| bio | text | Public bio |
| avatar_url | text | Avatar URL |
| created_at | timestamptz | Account creation date |

#### `ads`
Flatmate/room listings.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Owner's user ID |
| ad_type | enum | 'looking_for_flatmate' or 'offering_room' |
| title | text | Ad title |
| description | text | Full description |
| location_id | uuid | Reference to malta_locations |
| budget_min | integer | Minimum budget (€) |
| budget_max | integer | Maximum budget (€) |
| bedrooms | integer | Number of bedrooms (optional, nullable) |
| bathrooms | integer | Number of bathrooms (optional, nullable) |
| is_featured | boolean | Featured listing flag |
| is_priority | boolean | Priority listing flag |
| status | enum | 'active', 'archived', 'removed' |
| whatsapp_visible | boolean | Show WhatsApp on ad |
| whatsapp_number | text | WhatsApp contact (ad-scoped, optional) |
| expires_at | timestamptz | Auto-archive date (default: 15 days) |
| refreshed_at | timestamptz | Last refresh date |
| reminder_sent_3_days | boolean | 3-day reminder sent |
| reminder_sent_1_day | boolean | 1-day reminder sent |

**Constraints**:
- bedrooms: 0-20 (nullable)
- bathrooms: 0-10 (nullable)

**Listing visibility**:
- Public listings filter to `status = 'active'` (archived/removed are hidden).

#### `messages`
Direct messages between users.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| sender_id | uuid | Sender's user ID |
| receiver_id | uuid | Receiver's user ID |
| content | text | Message content |
| ad_id | uuid | Related ad (optional) |
| is_read | boolean | Read status |
| created_at | timestamptz | Send timestamp |

#### `conversations`
Conversation metadata for messaging.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| participant_1 | uuid | First participant's user ID |
| participant_2 | uuid | Second participant's user ID |
| ad_id | uuid | Related ad (optional) |
| last_message_at | timestamptz | Last message timestamp |

### Reference Tables

- `malta_locations` - List of locations in Malta with regions
- `languages` - List of supported languages
- `user_languages` - User's spoken languages
- `ad_languages` - Languages for each ad

### Moderation Tables

#### `reports`
User reports for manual moderation in Supabase (no in-app admin UI).

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| reporter_id | uuid | Reporting user's ID |
| reported_ad_id | uuid | Reported ad (optional) |
| reported_user_id | uuid | Reported user (optional) |
| reason | text | Report reason (spam, misleading, scam, inappropriate, other) |
| details | text | Additional details (optional, max 500 chars) |
| status | enum | 'pending', 'reviewed', 'resolved', 'dismissed' |
| resolved_by | uuid | Admin who resolved (optional) |
| resolved_at | timestamptz | Resolution timestamp (optional) |
| created_at | timestamptz | Report creation date |

**Constraints**:
- One report per user per ad (enforced via frontend check)
- Users cannot report their own ads (enforced via frontend)
- Reports visible only to reporter and admins

### Access Control Tables

- `user_roles` - User roles (admin, user)
- `suspended_users` - Suspended user records

---

## Storage

### Buckets

#### `ad-images`
Photo storage for ad listings.

| Property | Value |
|----------|-------|
| Public | Yes (publicly accessible URLs) |
| Max file size | 5MB (enforced client-side) |
| Allowed types | JPEG, PNG, WebP |
| Max per ad | 6 images |
| Folder structure | `{user_id}/{ad_id}/{uuid}.{ext}` |

### Storage Policies

| Policy | Command | Description |
|--------|---------|-------------|
| Anyone can view | SELECT | Public read access |
| Users can upload | INSERT | Authenticated users can upload to their own ad-scoped folder |
| Users can update own | UPDATE | Only own folder |
| Users can delete own | DELETE | Only own folder |

  **Server-side checks**:
  - Path includes `{user_id}/{ad_id}/{uuid}.{ext}` and `foldername(name)` has exactly 2 segments.
  - Ad ownership is verified via `public.can_upload_ad_image(ad_id)`.
  - No metadata checks; client validates size/type for better UX.

  **Create flow**:
  - Insert ad first, then upload images using `{user_id}/{ad_id}/{uuid}.{ext}`.
  - Retries reuse the existing ad and replace image rows to avoid duplicates.

---

## Authentication

Authentication is handled by Supabase Auth with email/password signup.

### Key Features

- Email/password authentication
- Email verification required (production default)
- Profile created automatically via database trigger
- Default 'user' role assigned on signup
- **Mandatory Terms & Privacy acceptance** at registration

### Auth Hardening Checklist (Supabase)

- Enable leaked password protection
- Enforce email confirmation before login
- Disable anonymous sign-ins
- Set rate limits for sign-up/sign-in and password reset

### Auth Flow

1. User signs up → must accept Terms of Service and Privacy Policy
2. `auth.users` record created
3. Trigger `handle_new_user()` creates profile and role
4. Client receives session token
5. All API calls authenticated via session

### Terms Acceptance

Registration requires explicit consent via checkbox:
- "I agree to the Terms of Service and Privacy Policy"
- Links open Terms and Privacy pages in new tabs
- Form submission blocked until checkbox is checked
- Toast error displayed if user attempts to submit without accepting

---

## Server-Side Functions

### Database Functions (PostgreSQL)

#### `refresh_ad(_ad_id uuid)`
Refreshes an ad, extending its expiry by 15 days.

- **Access**: Owner only (checked via `auth.uid()`)
- **Guards**: Checks user is not suspended
- **Side effects**: Resets reminder flags

```sql
SELECT refresh_ad('ad-uuid-here');
```

#### `archive_ad(_ad_id uuid)`
Archives an ad manually.

- **Access**: Owner only (blocked for suspended users)
- **Sets**: status = 'archived'

#### `delete_ad(_ad_id uuid)`
Deletes an ad and its related rows.

- **Access**: Owner only (blocked for suspended users)
- **Notes**: Cascades to ad images/languages/reports via FK rules

#### `archive_expired_ads()`
Bulk archives all expired ads.

- **Access**: Called by cron job
- **Scope**: All ads where `expires_at < now()`

#### `get_ads_needing_reminders()`
Returns ads needing expiry reminders.

- **Returns**: Table of ads with user contact info
- **Logic**: 
  - 3-day reminder: expires_at between now+3 and now+4 days
  - 1-day reminder: expires_at between now+1 and now+2 days

#### `mark_reminder_sent(_ad_id uuid, _reminder_type text)`
Marks a reminder as sent to prevent duplicates.

#### `has_role(_user_id uuid, _role app_role)`
Checks if user has specified role.

- **Security**: SECURITY DEFINER to bypass RLS

#### `is_user_suspended(_user_id uuid)`
Checks if user is currently suspended.

---

## Cron Jobs & Background Tasks

### Hourly Jobs

| Job | Schedule | Function | Description |
|-----|----------|----------|-------------|
| Archive Expired Ads | `0 * * * *` | `archive_expired_ads()` | Archives ads past expiry |
| Send Expiry Reminders | `0 * * * *` | Edge function | Sends email reminders |

**Scheduling notes**:
- Jobs are configured in Supabase (Scheduled Triggers or `pg_cron`) and are not created by migrations.
- The reminder job must call `send-expiry-reminders` with a valid JWT and the `X-CRON-SECRET` header.

Example schedule (no secrets embedded):

```sql
SELECT cron.schedule(
  'send-expiry-reminders',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://<project>.functions.supabase.co/send-expiry-reminders',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || '<JWT>',
      'X-CRON-SECRET', '<CRON_SECRET>'
    )
  );
  $$
);
```

### Email Reminders Schedule

- **Day 12**: First reminder (3 days before expiry)
- **Day 14**: Final reminder (1 day before expiry)
- **Day 15**: Ad auto-archived

### Manual vs Automated

Automated:
- `archive_expired_ads()` (hourly)
- `send-expiry-reminders` (hourly)

Manual (owner-run):
- Create/update cron schedules during deployment
- Rotate service keys and email sender configuration

---

## API Endpoints

### Edge Functions

Edge Functions used by the browser must return CORS headers on every response, including preflight OPTIONS.
JWT verification is enabled globally in `supabase/config.toml`, with per-function overrides for ads-update and ads-delete.

#### ads-update
Updates ads via Edge Function to bypass ad blockers that block /rest/v1.

- **Auth**: verify_jwt = false (function validates via `auth.getUser()`)
- **Ownership**: user must own the ad (or be admin) and not be suspended
- **Allowed fields**: title, description, location_id, ad_type, budget_min, budget_max, bedrooms, bathrooms, whatsapp_visible, whatsapp_number
- **Extra payloads**: language_ids (replaces ad_languages), image_urls (replaces ad_images)
- **Blocked**: expires_at, reminder flags, status, user_id, id, feature flags

#### ads-delete
Deletes ads via Edge Function to bypass /rest/v1 blocking.

- **Auth**: verify_jwt = false (function validates via `auth.getUser()`)
- **Ownership**: user must own the ad (or be admin) and not be suspended
- **Deletes**: ads row (cascades), best-effort storage cleanup for ad-images

#### `send-expiry-reminders`
Sends transactional email reminders for expiring ads.

- **Method**: POST
- **Auth**: JWT verified and `X-CRON-SECRET` header required
- **Provider**: Resend
- **Logic**:
  1. Query ads needing reminders
  2. Send email for each
  3. Mark reminder as sent

---

## Security Considerations

### Row Level Security (RLS)

Function logs live in Supabase Dashboard ? Logs ? Functions. REST/RPC calls appear under Database logs. Client-side fetch failures are logged in the browser console via functionsClient.


All tables have RLS enabled with appropriate policies:

- **ads**: Anyone can view active ads; owners can CRUD their own; suspended users cannot create/update/delete
- **profiles**: Base table is owner-only; public profile data is exposed via a view
- **messages**: Only sender/receiver can view/send
- **conversations**: Only participants can view/modify
- **user_roles**: Users can view own; admins can manage all
  
**PII separation**:
- Public profile data is served from `profiles_public` (no email/WhatsApp).
- Private profile fields are only accessible to the owner or admins.

### Input Validation

- Client-side validation with React Hook Form
- Server-side validation via RLS policies
- Content length limits on messages (2000 chars)
- Profile bio limit (500 chars)

### Ads Lifecycle Enforcement

- `enforce_ads_lifecycle` trigger prevents client updates to `expires_at` and reminder flags.
- Users may only set `status` to `archived` on their own ads; admins/service role can update all fields.
- `refresh_ad()` and cron jobs run with elevated privileges and are not blocked.

### Access Control

- Ownership checks for edit/delete operations
- Suspended users cannot create ads/messages
- Admin role required for moderation actions

### Data Protection

- WhatsApp numbers only stored/shown on ads when the owner opts in
- Email addresses visible only in own profile
- Messages only accessible to participants

---

## Admin Readiness

Supported backend actions:
- Review and update reports (`reports`)
- Suspend users (`suspended_users`)
- Archive/remove ads (admin update/delete on `ads`)
- Manage roles (`user_roles`)

Gaps before admin UI:
- No audit log for admin actions
- No admin-specific views or moderation queues

---

## Project Structure

```
src/
├── components/
│   ├── ads/           # Ad-related components
│   ├── home/          # Homepage sections
│   ├── layout/        # Layout components (Header, Footer)
│   └── ui/            # shadcn/ui components
├── hooks/
│   ├── useAuth.tsx    # Authentication state
│   ├── useAds.ts      # Ad data & mutations
│   ├── useMessaging.ts # Messaging functionality
│   └── useProfile.ts  # Profile management
├── lib/
│   ├── types.ts       # TypeScript types
│   └── utils.ts       # Utility functions
├── pages/
│   ├── Ads.tsx        # Listings page
│   ├── AdDetail.tsx   # Single ad view
│   ├── Auth.tsx       # Login/signup
│   ├── CreateAd.tsx   # Create new ad
│   ├── EditAd.tsx     # Edit existing ad
│   ├── Index.tsx      # Homepage
│   ├── Messages.tsx   # Messaging interface
│   ├── MyAds.tsx      # User's ads management
│   ├── Profile.tsx    # Public profile view
│   └── Settings.tsx   # User settings
└── integrations/
    └── supabase/      # Supabase client & types

supabase/
├── config.toml        # Supabase configuration
├── functions/
│   └── send-expiry-reminders/
│       └── index.ts   # Expiry reminder edge function
└── migrations/        # Database migrations
```

---

## External Integrations

### Resend (Email)

- **Purpose**: Transactional emails (expiry reminders)
- **Secret**: `RESEND_API_KEY` (configured in Supabase Edge Functions)
- **From Address**: `Landa <onboarding@resend.dev>` (customize for production)
- **Usage**: Called from `send-expiry-reminders` edge function

---

## Changelog

Track significant architectural changes here:

| Date | Change | Details |
|------|--------|---------|
| 2026-01-04 | Initial architecture | Database schema, RLS policies, auth flow |
| 2026-01-04 | Edge function: expiry reminders | Sends email reminders via Resend |
| 2026-01-04 | Cron jobs | Hourly archive_expired_ads and send-expiry-reminders |
| 2026-01-04 | Realtime messaging | Enabled for messages and conversations tables |
| 2026-01-04 | Mandatory Terms acceptance | Registration requires explicit consent to Terms & Privacy |
| 2026-01-05 | Report listing system | Frontend modal writes to existing reports table; moderation is manual in Supabase |
| 2026-01-05 | Photo uploads | Storage bucket `ad-images`, up to 6 photos per ad with carousel display |
| 2026-01-06 | Bedrooms/bathrooms fields | Added optional bedroom/bathroom counts for room offerings |
| 2026-01-06 | WhatsApp per-ad toggle | WhatsApp number input with profile pre-fill and per-ad visibility toggle |
| 2026-01-06 | Related ads | Similar listings shown on ad detail page based on type, location, and price |
| 2026-01-08 | Storage upload path fix | Ad images policy now enforces two path segments and definer ownership check |
| 2026-01-08 | Ads owner permissions | Suspended users blocked from ad updates/deletes; WhatsApp stored per-ad |

---

## Verification Checklist

- Logged-in users always see Send Message on Ad Detail.
- WhatsApp CTA shows only when enabled and a number exists.
- Edit Ad saves without lifecycle field errors.
- Delete removes ad + join rows; storage cleanup is attempted.

## Future Enhancements

- [ ] Admin dashboard (optional; reports already stored in database)
- [ ] Profile photo uploads
- [ ] Email notifications for messages
- [ ] Push notifications
- [ ] Identity verification
