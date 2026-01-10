# Landa

Landa is a Vite + React + TypeScript app for finding flatmates and rooms in Malta, backed by Supabase.

## Quickstart

```sh
npm install
npm run dev
```

## Environment variables

Frontend (.env):
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Supabase anon key
- `VITE_FEEDBACK_URL` - Google Form URL for beta feedback (optional)
- `VITE_SITE_URL` - Optional site base URL for SEO tags (falls back to `window.location.origin`)

Supabase Edge Functions secrets (set in Supabase dashboard):
- `PROJECT_SUPABASE_URL`
- `PROJECT_ANON_KEY`
- `PROJECT_SERVICE_ROLE_KEY`
- `RESEND_API_KEY` (send-expiry-reminders only)
- `CRON_SECRET` (send-expiry-reminders only)

## Supabase setup

Link your local repo to a Supabase project and apply migrations:

```sh
supabase link --project-ref <project-ref>
supabase db push
```

## Docs

- `BETA.md` - public beta behavior and expectations
- `ARCHITECTURE.md` - system architecture and backend notes
- `docs/OPERATIONS.md` - moderation and operational playbook

## SEO

- Page titles/meta are set with `src/components/Seo.tsx`.
- `public/robots.txt` allows indexing and references a future sitemap.
- `public/og.png` is the default social share image.
- If `VITE_SITE_URL` is not set, SEO URLs fall back to the current origin.
