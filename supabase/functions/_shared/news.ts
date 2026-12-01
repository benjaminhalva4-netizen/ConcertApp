import { XMLParser } from "npm:fast-xml-parser@4";
import { cached } from "./cache.ts";

export interface NewsItem {
  id: string; title: string; summary?: string; imageUrl?: string; url: string; source: string; publishedAt: string;
  tags: ("tour" | "concert" | "festival")[];
}

// Editorial RSS feeds. Feed URLs change over time: override with the NEWS_FEEDS secret (comma-separated) if one breaks.
const DEFAULT_FEEDS = [
  "https://pitchfork.com/feed/feed-news/rss",
  "https://www.nme.com/feed",
  "https://consequence.net/feed/",
  "https://www.stereogum.com/feed/",
  "https://www.billboard.com/feed/",
  "https://www.rollingstone.com/music/feed/",
];

export const feedList = () => {
  const custom = (Deno.env.get("NEWS_FEEDS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return custom.length ? custom : DEFAULT_FEEDS;
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: true, trimValues: true });

const text = (v: any): string => (v == null ? "" : typeof v === "object" ? String(v["#text"] ?? "") : String(v));
const arr = <T>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const strip = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

function imageOf(item: any): string | undefined {
  const media = arr(item["media:content"]).concat(arr(item["media:thumbnail"]));
  const m = media.find((x: any) => x?.["@_url"]);
  if (m) return m["@_url"];
  const enc = arr(item.enclosure).find((x: any) => String(x?.["@_type"] ?? "").startsWith("image"));
  if (enc) return enc["@_url"];
  const html = text(item["content:encoded"]) || text(item.description) || text(item.content);
  return html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
}

export function tagsFor(s: string): NewsItem["tags"] {
  const tags: NewsItem["tags"] = [];
  if (/\btours?\b|\btour dates\b|\bon the road\b/i.test(s)) tags.push("tour");
  if (/\bconcerts?\b|\blive shows?\b|\bgigs?\b|\bheadlin/i.test(s)) tags.push("concert");
  if (/\bfestivals?\b|\bfest\b/i.test(s)) tags.push("festival");
  return tags;
}

async function fetchFeed(url: string): Promise<NewsItem[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/rss+xml, application/atom+xml, text/xml", "User-Agent": "ConcertApp/1.0 (RSS reader)" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = parser.parse(await res.text());
  const channel = doc?.rss?.channel;
  const source = text(channel?.title) || text(doc?.feed?.title) || new URL(url).hostname;
  const raw = channel ? arr(channel.item) : arr(doc?.feed?.entry);
  const out: NewsItem[] = [];
  for (const it of raw as any[]) {
    const link = text(it.link?.["@_href"] ?? it.link);
    const date = new Date(text(it.pubDate) || text(it.published) || text(it.updated) || text(it["dc:date"]));
    const title = strip(text(it.title));
    if (!link || !title || isNaN(date.getTime())) continue;
    const summaryRaw = strip(text(it.description) || text(it.summary) || text(it["content:encoded"]));
    out.push({
      id: link,
      title,
      summary: summaryRaw ? summaryRaw.slice(0, 220) + (summaryRaw.length > 220 ? "…" : "") : undefined,
      imageUrl: imageOf(it),
      url: link,
      source: strip(source),
      publishedAt: date.toISOString(),
      tags: tagsFor(`${title} ${summaryRaw}`),
    });
  }
  return out;
}

export async function getNews(query: string | undefined, limit: number): Promise<{ items: NewsItem[]; failedFeeds: number }> {
  const feeds = feedList();
  const settled = await Promise.allSettled(feeds.map((u) => cached(`news:${u}`, 1800, () => fetchFeed(u))));
  const failedFeeds = settled.filter((s) => s.status === "rejected").length;
  const seen = new Set<string>();
  let items = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : [])).filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)));
  if (query) {
    const q = query.toLowerCase();
    items = items.filter((i) => `${i.title} ${i.summary ?? ""}`.toLowerCase().includes(q));
  }
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items: items.slice(0, limit), failedFeeds };
}
