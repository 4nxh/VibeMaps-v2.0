# Mobile state news implementation plan

The approved design puts regional headlines directly below place search on phones. A disclosure opens the map. A publisher photo accompanies a story when available, and a text row handles missing or failed images.

1. Exercise the actual news handler with mocked feeds for Pune, unrelated headlines and RSS image enclosures. Share the existing city dictionary with the handler and check complete geographic names before ranking.
2. Validate publisher links and photos at ingestion. Bound the in-memory cache. Test unsupported URLs, valid links and cache eviction while retaining the outage and regional ordering tests.
3. Update Dashboard, FeedPanel and their responsive styles. Verify map disclosure, switching places, empty local results, keyboard operation, reduced motion and desktop layout with controlled browser responses.
4. Run the complete API suite, type checks, build and CodeRabbit. Resolve critical or high findings and report the verification results.
