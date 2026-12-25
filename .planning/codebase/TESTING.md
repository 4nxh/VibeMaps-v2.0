---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Testing

**Analysis Date:** 2026-12-25

## Verified baseline

- `node --test tests/api.test.mjs` passed 14 of 14 tests during mapping.
- `tests/api.test.mjs` invokes the three API handlers directly with a response stub.
- Tests replace `globalThis.fetch` and remove the optional news key in the test process.
- `package.json` defines build and lint scripts. The API tests run directly through Node.

## API contracts covered

- News tests distinguish a total outage, an empty feed and a partial outage.
- News ordering tests check that regional stories survive a page of world headlines.
- Weather tests exercise coordinates, country matching, zero values and missing air quality.
- Landmark tests check batch size, invalid coordinates and unavailable readings.

## Browser checks

- `tests/browser-checks.md` lists map hit testing at phone, tablet and desktop sizes.
- It covers reduced motion, saved places, retry and responses arriving out of order.
- It requests a Mapbox token and either a local Vercel environment or intercepted API responses.
- The 14-test result measures handler behavior. Browser interactions require a separate run.
