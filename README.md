# Service Briefing

A TypeScript and Next.js operations dashboard for a 30-day service usage snapshot. The App Router page consumes a typed Route Handler at `/api/usage`; Vercel detects and deploys both with its standard Next.js preset.

## Run locally

Requires Node.js 20.9 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and then `npm start`.

## Deploy to Vercel

Import the repository into Vercel and keep the framework preset as **Next.js**. No environment variables or custom build settings are required. Vercel builds the Next.js app and deploys the API Route Handler at `/api/usage` as a Node.js function.

The UI provides service, date-range, and text search filters; summary metrics; a traffic and error trend chart; per-service weekly error-rate changes; and a daily breakdown.

## API

`GET /api/usage` accepts optional query parameters:

- `service`: canonical service name (case-insensitive)
- `from`, `to`: inclusive ISO date bounds (`YYYY-MM-DD`)
- `q`: case-insensitive search across service and region

The response contains filtered `rows`, the canonical `services` list, dataset `minDate` and `maxDate`, and normalized `totalRows`.

## Data handling

- Service names are trimmed and lowercased, so casing variants group together.
- The exact duplicate October 12 payments observation is removed. Distinct measurements are retained.
- Two rows have missing p95 latency. They remain in requests, errors, and cost totals and are skipped when averaging latency.
- Error rate uses total errors divided by total requests, so it is weighted by request volume.

Run the data checks with `npm test`; run `npm run typecheck` for TypeScript validation. The interview guide can be regenerated with `npm run guide`.

## One thing I would improve

I would work with the operations lead to define service-level objectives, then use those targets instead of the current small error-rate change threshold to decide when to flag a service.
