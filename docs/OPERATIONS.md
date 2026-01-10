# Operations

## Review reports
- Open Supabase Dashboard and navigate to the `reports` table.
- Review `status`, `reason`, and `details` columns.
- Update `status` to `reviewed`, `resolved`, or `dismissed` as needed.
- There is no in-app admin UI by design for the beta.

## Remove or restore an ad
- Use the `ads` table in Supabase.
- To hide an ad from public listings, set `status` to `removed`.
- To restore a removed ad, set `status` back to `active`.
- Public listings only show `status = 'active'`.

## Environment variables in production

Frontend (hosting provider):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_FEEDBACK_URL` (optional)

Supabase Edge Functions (Supabase secrets):
- `PROJECT_SUPABASE_URL`
- `PROJECT_ANON_KEY`
- `PROJECT_SERVICE_ROLE_KEY`
- `RESEND_API_KEY` (send-expiry-reminders only)
- `CRON_SECRET` (send-expiry-reminders only)
