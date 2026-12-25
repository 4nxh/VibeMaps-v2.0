# Dashboard regression checks

Build with a Mapbox public token. Use a local Vercel environment or intercept the API responses in a browser test. Use a clean browser profile so the first saved place is Delhi.

1. At 375×667, 390×844 and 844×390, verify that regional news appears before weather with the map collapsed. Focus the Map disclosure and press Enter. Check that the center of the expanded map receives pointer input and its controls work. Collapse it again. Repeat with reduced motion. At 820×1180 and 1366×768 the map should already be visible.
2. Open Places at 820 px, use Edit to reveal removal buttons, and return to the map. The bottom navigation must leave room for the final row.
3. Return weather with AQI 464. Check that “Hazardous” fits on the card. Repeat with a null AQI and verify the unavailable message.
4. Observe requests while idle. Expect one news request at startup and one at the five-minute mark. A failed refresh must keep the current region’s stories and show Retry. Retry must clear the error after success.
5. Delay Mumbai news, switch to Paris, Texas and return the Texas response first. A late Maharashtra response must never appear under Texas. Verify regional headlines precede the broader coverage section.
6. Select Paris, France after Paris, Texas. Check that both places are saved separately and each weather request carries its own latitude and longitude. Check that an initial provider outage shows Retry instead of an empty feed.
7. Click a new location, then a saved marker. Verify that the marker does not also trigger a reverse lookup. Pan the map and wait for the next score refresh. The view should stay where you left it.
8. Switch from Delhi to Mumbai. Check that the heading changes to Maharashtra news. With only broader stories, verify that the local empty message appears before broader coverage. On a phone, a usable publisher image should appear as a thumbnail. Missing and failed images should leave a compact text row.
