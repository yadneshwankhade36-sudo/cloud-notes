import type { MetadataRoute } from "next";
import { headers } from "next/headers";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
  const base = `${proto}://${host}`;

  const routes: Array<{ path: string; priority: number }> = [
    { path: "/", priority: 1 },
    { path: "/about", priority: 0.8 },
    { path: "/faq", priority: 0.8 },
    { path: "/privacy", priority: 0.8 },
    { path: "/contact", priority: 0.8 },
    { path: "/guides", priority: 0.8 },
    { path: "/guides/how-cloud-sync-works", priority: 0.7 },
    { path: "/guides/note-taking-tips", priority: 0.7 },
    { path: "/login", priority: 0.6 },
    { path: "/register", priority: 0.6 },
  ];

  return routes.map((route) => ({
    url: `${base}${route.path}`,
    changeFrequency: route.path === "/" ? "weekly" : "monthly",
    priority: route.priority,
  }));
}
