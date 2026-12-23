# AgriShield
Tamil-first crop clinic: leaf photo, AI diagnosis, safe next steps.

## Run
1. Get an API key from the Anthropic console.
2. Import this repo into Vercel and set `ANTHROPIC_API_KEY`.
3. Deploy. To run locally: `npx vercel dev`.

## Notes
- The diagnosis needs the `/api` function, so static hosts such as InfinityFree cannot run it.
- Map points are sample data.
- The API route has no rate limit. Add one and set a spend limit before sharing widely.
- Library text and AI results are not expert-verified.
