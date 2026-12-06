# Service briefing

A small operations dashboard for the supplied 30-day service usage snapshot. It uses only Node.js built-ins, so there is no dependency install step.

## Run it

```sh
npm start
```

Open http://localhost:3000. The API is available at `/api/usage`; it accepts `service`, `from`, `to`, and `q` query parameters.

Run the data handling checks with `npm test`.

## What the page shows

- Total requests, weighted error rate, average available p95 latency, and cost for the current filters.
- Daily request volume and error-rate trend, a service error-rate ranking, and a searchable, filterable daily breakdown.
- A recent-week comparison and a watch marker for services with elevated error rates.

## Data decisions

- Service names are trimmed and lowercased, so `Payments-API` groups with `payments-api`.
- The exact duplicate October 12 payments observation is removed. Rows with distinct measurements are retained.
- The two missing p95 values stay in the dataset. They count toward requests, errors, and cost, but are skipped when calculating average latency.
- Error rate is calculated from total errors / total requests (weighted), rather than averaging daily percentages.

## One thing I would change

I would replace the hard-coded seven-day comparison boundary with a configurable baseline and add a clearer way to distinguish bad source labels from legitimate service-name casing differences.
