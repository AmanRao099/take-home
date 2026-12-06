import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Service Briefing | Operations Dashboard",
  description:
    "A morning service health check with usage, reliability, latency, and cost trends.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
