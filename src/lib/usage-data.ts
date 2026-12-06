import { createRequire } from "node:module";

export type UsageRow = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
};

const require = createRequire(import.meta.url);
const sourceRows = require("../../service-usage.json") as UsageRow[];

/** Canonicalize the source snapshot and remove only fully identical observations. */
export function readRows(): UsageRow[] {
  const seen = new Set<string>();

  return sourceRows
    .map((row) => ({ ...row, service: String(row.service || "").trim().toLowerCase() }))
    .filter(
      (row) =>
        /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
        row.service.length > 0 &&
        Number.isFinite(row.requests) &&
        Number.isFinite(row.errors) &&
        Number.isFinite(row.cost_usd),
    )
    .filter((row) => {
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
