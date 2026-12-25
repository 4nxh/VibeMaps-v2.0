---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Concerns

**Analysis Date:** 2026-12-25

## Mobile interaction

- `src/pages/Dashboard.css` allocates 47dvh to the portrait map below 1024px.
- Search, chips and map controls are positioned over that limited area.
- The four map controls form a vertical stack except in narrower height/orientation rules.
- `tests/browser-checks.md` calls for hit testing. A failing gesture or device still needs reproduction.

## Saved-place recovery

- `src/pages/Dashboard.tsx` accepts parsed local storage without validating its shape.
- With the current storage version, an empty saved array leaves the selected city undefined.
- Dashboard then reads the selected city name while constructing the news query.
- An unavailable storage backend can also throw on unguarded reads or writes.

## Service and maintenance boundaries

- `src/services/weatherApi.ts` returns null on failure, making refresh failure a successful null query result.
- `api/news.js` stores nonempty responses in a process-local Map with a read TTL. No size cap is visible.
- `vite.config.ts` configures Vite without an API proxy. Vercel handlers need a separate runtime locally.
- `README.md` describes a projection chart while the active map sidebar renders weather and a news feed.
