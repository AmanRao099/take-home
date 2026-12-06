import { readRows } from "@/lib/usage-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = new URL(request.url);
  const rows = readRows();
  const service = (url.searchParams.get("service") || "all").trim().toLowerCase();
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const query = (url.searchParams.get("q") || "").trim().toLowerCase();

  const filteredRows = rows.filter(
    (row) =>
      (service === "all" || row.service === service) &&
      (!from || row.date >= from) &&
      (!to || row.date <= to) &&
      (!query || row.service.includes(query) || row.region.toLowerCase().includes(query)),
  );

  const services = [...new Set(rows.map((row) => row.service))].sort();
  const dates = rows.map((row) => row.date).sort();

  return Response.json(
    {
      rows: filteredRows,
      services,
      minDate: dates[0],
      maxDate: dates.at(-1),
      totalRows: rows.length,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
