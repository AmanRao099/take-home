"use client";

import { useEffect, useMemo, useState } from "react";
import type { UsageRow } from "@/lib/usage-data";

type UsageResponse = {
  rows: UsageRow[];
  services: string[];
  minDate: string;
  maxDate: string;
  totalRows: number;
};

type Summary = {
  requests: number;
  errors: number;
  cost: number;
  latency: number | null;
  errorRate: number;
};

type ServiceSummary = Summary & {
  service: string;
  rows: UsageRow[];
  trendDelta: number | null;
};

const numberFormat = new Intl.NumberFormat("en-US");
const moneyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const percent = (value: number) => `${value.toFixed(2)}%`;

function summarize(rows: UsageRow[]): Summary {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  const cost = rows.reduce((sum, row) => sum + row.cost_usd, 0);
  const latencyRows = rows.filter(
    (row) => typeof row.p95_ms === "number" && Number.isFinite(row.p95_ms),
  );

  return {
    requests,
    errors,
    cost,
    latency: latencyRows.length
      ? latencyRows.reduce((sum, row) => sum + (row.p95_ms ?? 0), 0) / latencyRows.length
      : null,
    errorRate: requests ? (errors / requests) * 100 : 0,
  };
}

function shortDate(date: string) {
  if (!date) return "Select date";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
  });
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  warning = false,
}: {
  icon: string;
  label: string;
  value: string;
  detail: string;
  warning?: boolean;
}) {
  return (
    <article className="metric">
      <div className="metric-top">
        {label}
        <span className="metric-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="metric-value">{value}</div>
      <div className={`metric-foot${warning ? " warn" : ""}`}>{detail}</div>
    </article>
  );
}

function TrendChart({ rows }: { rows: UsageRow[] }) {
  const points = useMemo(() => {
    const byDate = new Map<string, { requests: number; errors: number }>();
    for (const row of rows) {
      const current = byDate.get(row.date) ?? { requests: 0, errors: 0 };
      current.requests += row.requests;
      current.errors += row.errors;
      byDate.set(row.date, current);
    }
    return [...byDate.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, values]) => ({
        date,
        ...values,
        rate: values.requests ? (values.errors / values.requests) * 100 : 0,
      }));
  }, [rows]);

  if (!points.length) {
    return <div className="chart-empty">No trend data for these filters.</div>;
  }

  const width = 700;
  const height = 170;
  const left = 36;
  const right = 44;
  const top = 12;
  const bottom = 24;
  const maxRequests = Math.max(...points.map((point) => point.requests)) * 1.12 || 1;
  const maxRate = Math.max(...points.map((point) => point.rate), 0.01);
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const chartPoints = points.map((point, index) => ({
    ...point,
    x: left + (points.length === 1 ? plotWidth / 2 : (index * plotWidth) / (points.length - 1)),
    y: top + plotHeight * (1 - point.requests / maxRequests),
    rateY: top + plotHeight * (1 - point.rate / maxRate),
  }));
  const requestLine = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const errorLine = chartPoints.map((point) => `${point.x},${point.rateY}`).join(" ");
  const area = `${left},${height - bottom} ${requestLine} ${chartPoints.at(-1)?.x},${height - bottom}`;
  const tickIndexes = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];

  return (
    <>
      <div className="chart">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Daily request volume in blue on the left scale and error rate in orange on the right scale"
        >
          {[0, 0.5, 1].map((tick) => {
            const y = top + plotHeight * tick;
            return (
              <g key={tick}>
                <line x1={left} x2={width - right} y1={y} y2={y} stroke="#e8ece7" />
                <text x="0" y={y + 3} fill="#718078" fontSize="9" fontFamily="DM Mono">
                  {Math.round((maxRequests * (1 - tick)) / 1000)}k
                </text>
                <text
                  x={width - right + 3}
                  y={y + 3}
                  fill="#718078"
                  fontSize="9"
                  fontFamily="DM Mono"
                >
                  {(maxRate * (1 - tick)).toFixed(2)}%
                </text>
              </g>
            );
          })}
          <polygon points={area} fill="#7188f1" opacity=".10" />
          <polyline
            points={requestLine}
            fill="none"
            stroke="#526de3"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={errorLine}
            fill="none"
            stroke="#d7795f"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="5 4"
          />
          {chartPoints.map((point) => (
            <circle key={point.date} cx={point.x} cy={point.y} r="2.5" fill="#526de3">
              <title>
                {point.date}: {numberFormat.format(point.requests)} requests
              </title>
            </circle>
          ))}
          {tickIndexes.map((index, tickPosition) => {
            const point = chartPoints[index];
            if (!point) return null;
            return (
              <text
                key={point.date}
                x={point.x}
                y={height - 4}
                textAnchor={tickPosition === 0 ? "start" : tickPosition === tickIndexes.length - 1 ? "end" : "middle"}
                fill="#7d8983"
                fontSize="9"
                fontFamily="DM Mono"
              >
                {point.date.slice(5)}
              </text>
            );
          })}
        </svg>
      </div>
      <div className="chart-foot">
        <span>
          {points[0]?.date} - {points.at(-1)?.date}
        </span>
        <span>Request volume <b>·</b> error rate</span>
      </div>
    </>
  );
}

export default function Dashboard() {
  const [payload, setPayload] = useState<UsageResponse | null>(null);
  const [service, setService] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams();
      if (service !== "all") params.set("service", service);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (query.trim()) params.set("q", query.trim());

      setLoading(true);
      try {
        const response = await fetch(`/api/usage?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load usage data. Please try again.");
        const data = (await response.json()) as UsageResponse;
        setPayload(data);
        setError("");
        if (!from && !to) {
          setFrom(data.minDate);
          setTo(data.maxDate);
        }
      } catch (reason) {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setError(reason.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [service, from, to, query]);

  useEffect(() => {
    const ids = ["overview", "trends", "services", "activity"];
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: [0, 0.2, 0.5] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const rows = payload?.rows ?? [];
  const summary = useMemo(() => summarize(rows), [rows]);
  const dayKeys = useMemo(() => [...new Set(rows.map((row) => row.date))].sort(), [rows]);
  const recentDates = useMemo(() => new Set(dayKeys.slice(-7)), [dayKeys]);
  const priorDates = useMemo(() => new Set(dayKeys.slice(-14, -7)), [dayKeys]);
  const priorRows = rows.filter((row) => priorDates.has(row.date));
  const recentRows = rows.filter((row) => recentDates.has(row.date));
  const priorSummary = summarize(priorRows);
  const recentSummary = summarize(recentRows);
  const overallDelta = recentSummary.errorRate - priorSummary.errorRate;

  const serviceSummaries = useMemo(() => {
    return (payload?.services ?? [])
      .map((serviceName): ServiceSummary | null => {
        const serviceRows = rows.filter((row) => row.service === serviceName);
        if (!serviceRows.length) return null;
        const before = summarize(serviceRows.filter((row) => priorDates.has(row.date)));
        const after = summarize(serviceRows.filter((row) => recentDates.has(row.date)));
        return {
          service: serviceName,
          rows: serviceRows,
          ...summarize(serviceRows),
          trendDelta: before.requests && after.requests ? after.errorRate - before.errorRate : null,
        };
      })
      .filter((item): item is ServiceSummary => item !== null)
      .sort((left, right) => right.errorRate - left.errorRate);
  }, [payload?.services, rows, priorDates, recentDates]);

  const worseningService = serviceSummaries
    .filter((item) => item.trendDelta !== null && item.trendDelta > 0.05)
    .sort((left, right) => (right.trendDelta ?? 0) - (left.trendDelta ?? 0))[0];
  const maxServiceError = Math.max(...serviceSummaries.map((item) => item.errorRate), 0.01);
  const sortedRows = [...rows].sort(
    (left, right) => right.date.localeCompare(left.date) || left.service.localeCompare(right.service),
  );
  const visibleRows = sortedRows.slice(0, 100);
  const dayCount = dayKeys.length;
  const comparisonAvailable = priorRows.length > 0 && recentRows.length > 0;

  function clearFilters() {
    setService("all");
    setFrom(payload?.minDate ?? "");
    setTo(payload?.maxDate ?? "");
    setQuery("");
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          N<span>·</span><span className="brand-name">Service Briefing</span>
        </div>
        <nav className="rail-nav" aria-label="Dashboard sections">
          {[
            ["overview", "▦", "Overview"],
            ["trends", "◷", "Trends"],
            ["services", "⌘", "Services"],
            ["activity", "≡", "Activity"],
          ].map(([id, icon, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className={`rail-icon${activeSection === id ? " active" : ""}`}
              aria-current={activeSection === id ? "page" : undefined}
              title={label}
              onClick={() => setActiveSection(id)}
            >
              <span className="nav-glyph" aria-hidden="true">
                {icon}
              </span>
              <span className="nav-label">{label}</span>
            </a>
          ))}
        </nav>
        <a
          href="#dashboard-help"
          className="rail-bottom"
          title="About this dashboard"
          aria-label="About this dashboard"
        >
          ?
        </a>
      </aside>

      <main>
        <header className="topbar">
          <div className="crumb">
            OPERATIONS <span>/</span> SERVICE HEALTH
          </div>
          <div className="top-right">
            <span className="live-dot" />
            <span>{payload ? `${payload.totalRows} observations · ${payload.services.length} services` : "Loading usage data"}</span>
            <div className="avatar" aria-label="Operations team">
              OP
            </div>
          </div>
        </header>

        <section className="intro" id="overview">
          <div>
            <div className="eyebrow">
              YOUR MORNING CHECK <i /> SERVICE HEALTH
            </div>
            <h1>Good morning.</h1>
            <p className="subhead">
              Here’s how your services are doing. Start with the exceptions, then explore the detail.
            </p>
          </div>
          <div className="period-chip">
            <span aria-hidden="true">◷</span>
            <span>
              {shortDate(from || payload?.minDate || "")} - {shortDate(to || payload?.maxDate || "")}
            </span>
          </div>
        </section>

        <section className="filters" aria-label="Dashboard filters">
          <div className="filter-heading">
            <span className="filter-symbol" aria-hidden="true">
              ☷
            </span>
            <span>Explore data</span>
          </div>
          <label className="select-wrap">
            <span className="filter-label">SERVICE</span>
            <select value={service} onChange={(event) => setService(event.target.value)}>
              <option value="all">All services</option>
              {(payload?.services ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <span className="chev" aria-hidden="true">
              ⌄
            </span>
          </label>
          <label className="date-wrap">
            <span className="filter-label">FROM</span>
            <input type="date" value={from} min={payload?.minDate} max={to || payload?.maxDate} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <span className="date-dash" aria-hidden="true">
            -
          </span>
          <label className="date-wrap">
            <span className="filter-label">TO</span>
            <input type="date" value={to} min={from || payload?.minDate} max={payload?.maxDate} onChange={(event) => setTo(event.target.value)} />
          </label>
          <label className="search-wrap">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              placeholder="Find a service or region"
              aria-label="Search service or region"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button type="button" className="reset" onClick={clearFilters}>
            Clear filters
          </button>
        </section>

        {error && (
          <div className="insight" role="alert">
            <span className="spark">!</span>
            <span>
              <strong>{error}</strong>
            </span>
          </div>
        )}

        <section className="cards" id="summary" aria-live="polite" aria-busy={loading}>
          <MetricCard icon="↗" label="REQUESTS" value={numberFormat.format(summary.requests)} detail={`Across ${dayCount} ${dayCount === 1 ? "day" : "days"}`} />
          <MetricCard icon="!" label="ERROR RATE" value={percent(summary.errorRate)} detail={`${numberFormat.format(summary.errors)} requests failed`} warning={summary.errorRate > 0.5} />
          <MetricCard
            icon="◷"
            label="AVERAGE P95 LATENCY"
            value={summary.latency === null ? "—" : `${Math.round(summary.latency)} ms`}
            detail={`${rows.filter((row) => typeof row.p95_ms === "number").length} readings · blank readings skipped`}
          />
          <MetricCard icon="$" label="TOTAL COST" value={moneyFormat.format(summary.cost)} detail={`Across ${dayCount} ${dayCount === 1 ? "day" : "days"}`} />
        </section>

        <section className={`insight${comparisonAvailable && !worseningService && overallDelta <= 0 ? " positive" : ""}`} id="insight" aria-live="polite">
          {comparisonAvailable ? (
            <>
              <span className="spark">{worseningService ? "!" : overallDelta > 0 ? "↑" : "↓"}</span>
              <span>
                <strong>
                  {worseningService
                    ? `${worseningService.service} is getting worse`
                    : overallDelta > 0
                      ? "Errors are up overall"
                      : "Errors are down overall"}
                </strong>
                <span className="insight-detail">
                  {worseningService
                    ? `Its error rate rose ${worseningService.trendDelta?.toFixed(2)} percentage points over the previous 7 days. `
                    : ""}
                  Overall error rate: {percent(priorSummary.errorRate)} → {percent(recentSummary.errorRate)} ({overallDelta > 0 ? "+" : ""}
                  {overallDelta.toFixed(2)} points).
                </span>
              </span>
              <a href="#services">See service health ↓</a>
            </>
          ) : (
            <>
              <span className="spark">i</span>
              <span>
                <strong>Not enough data for a week-over-week comparison</strong>
                <span className="insight-detail">Choose a wider date range to see a trend.</span>
              </span>
            </>
          )}
        </section>

        <section className="content-grid">
          <article className="panel trend-panel" id="trends">
            <div className="panel-head">
              <div>
                <div className="eyebrow">TRAFFIC & RELIABILITY</div>
                <h2>Daily request volume</h2>
              </div>
              <div className="legend">
                <span><i className="legend-blue" /> Requests</span>
                <span><i className="legend-red" /> Error rate</span>
              </div>
            </div>
            <TrendChart rows={rows} />
          </article>

          <article className="panel focus-panel" id="services">
            <div className="panel-head">
              <div>
                <div className="eyebrow">SERVICE CHECK</div>
                <h2>Where to look</h2>
              </div>
              <span className="panel-count">{serviceSummaries.length} ACTIVE</span>
            </div>
            <div className="service-list">
              {serviceSummaries.length ? (
                serviceSummaries.map((item) => (
                  <div className="service-row" key={item.service}>
                    <div className="service-label">
                      <div className="service-name" title={item.service}>{item.service}</div>
                      {item.trendDelta !== null && (
                        <div className={`service-trend${item.trendDelta > 0.05 ? " worse" : item.trendDelta < -0.05 ? " better" : ""}`}>
                          {item.trendDelta > 0.05 ? "↑ Worsening" : item.trendDelta < -0.05 ? "↓ Improving" : "→ Steady"} <span>{item.trendDelta > 0 ? "+" : ""}{item.trendDelta.toFixed(2)} pp</span>
                        </div>
                      )}
                    </div>
                    <div className="bar" aria-hidden="true">
                      <i style={{ width: `${Math.min(100, (item.errorRate / maxServiceError) * 100)}%` }} />
                    </div>
                    <div className={`rate${item.errorRate > 0.5 ? " bad" : ""}`}>{percent(item.errorRate)}</div>
                  </div>
                ))
              ) : (
                <div className="empty">No services in this date range.</div>
              )}
            </div>
          </article>
        </section>

        <section className="panel table-panel" id="activity">
          <div className="panel-head table-heading">
            <div>
              <div className="eyebrow">DAILY BREAKDOWN</div>
              <h2>Service activity</h2>
            </div>
            <div className="table-note">
              {sortedRows.length > 100 ? `Showing 100 of ${sortedRows.length} rows` : `${sortedRows.length} rows`}
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>DATE</th><th>SERVICE</th><th>REGION</th><th className="num">REQUESTS</th>
                  <th className="num">ERROR RATE</th><th className="num">P95 LATENCY</th><th className="num">COST</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, index) => (
                  <tr key={`${row.date}-${row.service}-${row.region}-${index}`}>
                    <td>{row.date}</td>
                    <td>{row.service}</td>
                    <td>{row.region}</td>
                    <td className="num">{numberFormat.format(row.requests)}</td>
                    <td className="num"><span className={`error-pill${row.requests && (row.errors / row.requests) * 100 > 0.5 ? " high" : ""}`}>{percent(row.requests ? (row.errors / row.requests) * 100 : 0)}</span></td>
                    <td className="num">{typeof row.p95_ms === "number" ? `${row.p95_ms} ms` : "—"}</td>
                    <td className="num">${row.cost_usd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <div className="empty">No rows match these filters. Try widening the date range.</div>}
        </section>

        <footer id="dashboard-help">
          <strong>About this dashboard</strong><span>·</span> Service briefing built for the first ten minutes of the day
        </footer>
      </main>
    </div>
  );
}
