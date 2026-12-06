import assert from "node:assert/strict";
import test from "node:test";
import { readRows } from "../src/lib/usage-data.ts";

test("normalizes service names and removes exact duplicate observations", () => {
  const rows = readRows();
  assert.equal(rows.length, 240);
  assert.ok(rows.every((row) => row.service === row.service.toLowerCase()));
  assert.equal(
    rows.filter((row) => row.date === "2026-10-12" && row.service === "payments-api").length,
    1,
  );
});

test("keeps rows with missing latency and their request and cost data", () => {
  const rows = readRows();
  const missing = rows.filter((row) => row.p95_ms === null);
  assert.equal(missing.length, 2);
  assert.ok(missing.every((row) => Number.isFinite(row.requests) && Number.isFinite(row.cost_usd)));
});
