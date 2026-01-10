# Public Beta Notes

## Scope and expectations
- This is a public beta. Features and copy may change as we iterate.
- Performance and UX are prioritized, but edge cases may still surface.
- Reporting ads is live and moderated manually via Supabase (no admin UI).

## Daily ad posting limit
- Limit: 3 ads per user per 24 hours.
- Enforced at the database layer with a trigger.
- UI surfaces: "Daily ad limit reached. Please try again tomorrow."

## Feedback collection
- Feedback is collected via a Google Form.
- The footer button and beta banner link are shown only when `VITE_FEEDBACK_URL` is set.
- Submissions are reviewed manually by the team via the Google Form.

## Beta banner behavior
- The Public Beta banner can be dismissed by the user.
- Dismissal is stored in localStorage under `landa-beta-banner-dismissed`.

## Listings visibility
- Public listings show only ads with `status = 'active'`.
- Ads marked `removed` are hidden from public listings.
