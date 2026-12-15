"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const TIMESTAMP_REGEX = /\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/g;

function parseTimestampToSeconds(match: string): number {
  const parts = match.split(":").map((p) => Number.parseInt(p, 10));
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export function seekActiveYouTubePlayer(seconds: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("iskcontube-seek", { detail: { seconds } })
  );
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderDescriptionWithTimestamps(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TIMESTAMP_REGEX)) {
    const idx = match.index ?? 0;
    const raw = match[0];
    if (idx > lastIndex) {
      nodes.push(text.slice(lastIndex, idx));
    }
    const seconds = parseTimestampToSeconds(raw);
    nodes.push(
      <button
        key={`${idx}-${raw}`}
        type="button"
        onClick={() => seekActiveYouTubePlayer(seconds)}
        className="font-mono text-xs font-medium text-primary underline decoration-accent decoration-2 underline-offset-2 hover:bg-secondary px-0.5"
      >
        {raw}
      </button>
    );
    lastIndex = idx + raw.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function VideoDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = React.useState(false);
  const isLong =
    description.length > 220 || description.split("\n").length > 3;

  return (
    <div className="riso-card p-4 space-y-2">
      <div
        className={
          expanded || !isLong
            ? "text-sm text-foreground whitespace-pre-line leading-relaxed"
            : "text-sm text-foreground whitespace-pre-line leading-relaxed line-clamp-3"
        }
      >
        {renderDescriptionWithTimestamps(description)}
      </div>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 font-mono text-xs font-medium uppercase tracking-[0.06em] text-primary hover:underline"
        >
          {expanded ? (
            <>
              Show less <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Show more <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      )}
    </div>
  );
}
