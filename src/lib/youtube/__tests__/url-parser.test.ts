import { describe, expect, it } from "vitest";
import { parseYouTubeChannelInput } from "@/lib/youtube/url-parser";

describe("parseYouTubeChannelInput", () => {
  it("parses @handle URLs", () => {
    expect(parseYouTubeChannelInput("https://www.youtube.com/@iskcon")).toEqual(
      { ok: true, parsed: { type: "handle", value: "@iskcon" } }
    );
    expect(parseYouTubeChannelInput("youtube.com/@Bhaktivedanta.Manor")).toEqual(
      {
        ok: true,
        parsed: { type: "handle", value: "@Bhaktivedanta.Manor" },
      }
    );
  });

  it("parses bare @handle and bare UC channel ID", () => {
    expect(parseYouTubeChannelInput("@iskcondesiretree")).toEqual({
      ok: true,
      parsed: { type: "handle", value: "@iskcondesiretree" },
    });
    expect(parseYouTubeChannelInput("UC_x5XG1OV2P6uZZ5FSM9Ttw")).toEqual({
      ok: true,
      parsed: { type: "channelId", value: "UC_x5XG1OV2P6uZZ5FSM9Ttw" },
    });
  });

  it("parses /channel/UC... URLs", () => {
    expect(
      parseYouTubeChannelInput(
        "https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw"
      )
    ).toEqual({
      ok: true,
      parsed: { type: "channelId", value: "UC_x5XG1OV2P6uZZ5FSM9Ttw" },
    });
  });

  it("parses /c/ and /user/ URLs", () => {
    expect(parseYouTubeChannelInput("https://youtube.com/c/MyChannel")).toEqual(
      { ok: true, parsed: { type: "custom", value: "MyChannel" } }
    );
    expect(
      parseYouTubeChannelInput("https://www.youtube.com/user/SomeUser")
    ).toEqual({
      ok: true,
      parsed: { type: "username", value: "SomeUser" },
    });
  });

  it("rejects video, shorts, playlist, and non-YouTube URLs", () => {
    expect(
      parseYouTubeChannelInput("https://www.youtube.com/watch?v=dQw4w9WgXcQ").ok
    ).toBe(false);
    expect(
      parseYouTubeChannelInput("https://www.youtube.com/shorts/abc123").ok
    ).toBe(false);
    expect(
      parseYouTubeChannelInput("https://www.youtube.com/playlist?list=PL123").ok
    ).toBe(false);
    expect(parseYouTubeChannelInput("https://vimeo.com/channel").ok).toBe(
      false
    );
    expect(parseYouTubeChannelInput("   ").ok).toBe(false);
  });
});
