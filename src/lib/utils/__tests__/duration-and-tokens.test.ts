import { describe, expect, it } from "vitest";
import {
  formatDuration,
  isShortDuration,
  parseIso8601DurationToSeconds,
} from "@/lib/utils/duration";
import { buildSearchTokens } from "@/lib/utils/search-tokens";

describe("duration utilities", () => {
  it("parses ISO 8601 durations correctly", () => {
    expect(parseIso8601DurationToSeconds("PT15M33S")).toBe(933);
    expect(parseIso8601DurationToSeconds("PT1H5M2S")).toBe(3902);
    expect(parseIso8601DurationToSeconds("PT45S")).toBe(45);
    expect(parseIso8601DurationToSeconds(null)).toBeUndefined();
  });

  it("formats durations cleanly", () => {
    expect(formatDuration(45)).toBe("0:45");
    expect(formatDuration(933)).toBe("15:33");
    expect(formatDuration(3902)).toBe("1:05:02");
    expect(formatDuration(null)).toBeNull();
  });

  it("classifies videos shorter than 2 minutes as Shorts", () => {
    expect(isShortDuration(45)).toBe(true);
    expect(isShortDuration(119)).toBe(true);
    expect(isShortDuration(120)).toBe(false);
    expect(isShortDuration(600)).toBe(false);
    expect(isShortDuration(undefined)).toBe(false);
  });
});

describe("buildSearchTokens", () => {
  it("normalizes and deduplicates tokens across title, channel, and categories", () => {
    const tokens = buildSearchTokens({
      title: "Bhagavad Gita Chapter 2 - Karma Yoga!",
      channelName: "ISKCON Desire Tree",
      categoryNames: ["Spirituality", "Education"],
    });

    expect(tokens).toContain("bhagavad");
    expect(tokens).toContain("bhag");
    expect(tokens).toContain("bhaga");
    expect(tokens).toContain("gita");
    expect(tokens).toContain("iskcon");
    expect(tokens).toContain("spirituality");
    expect(tokens).not.toContain("the");
    expect(new Set(tokens).size).toBe(tokens.length);
  });
});
