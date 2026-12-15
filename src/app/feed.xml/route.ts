import { NextResponse } from "next/server";
import { listPublicVideos } from "@/repositories/videos/video-repository";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const { videos } = await listPublicVideos({ limit: 30 });

  const itemsXml = videos
    .map((v) => {
      const link = `${baseUrl}/watch/${encodeURIComponent(v.youtubeVideoId)}`;
      const pubDate = new Date(v.publishedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(v.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <author>${escapeXml(v.channelName)}</author>
      <description>${escapeXml(v.description.slice(0, 500))}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>IskconTube — Curated Spiritual Video Library</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Latest approved videos from IskconTube.</description>
    <atom:link href="${escapeXml(`${baseUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=900",
    },
  });
}
