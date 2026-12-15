export type ParsedYouTubeChannel =
  | { type: "channelId"; value: string }
  | { type: "handle"; value: string }
  | { type: "custom"; value: string }
  | { type: "username"; value: string };

const CHANNEL_ID_REGEX = /^UC[\w-]{22}$/;
const HANDLE_REGEX = /^@[A-Za-z0-9._-]{3,30}$/;
const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
]);

export function parseYouTubeChannelInput(
  rawInput: string
): { ok: true; parsed: ParsedYouTubeChannel } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter a YouTube channel URL." };
  }

  // Allow bare canonical channel ID
  if (CHANNEL_ID_REGEX.test(trimmed)) {
    return { ok: true, parsed: { type: "channelId", value: trimmed } };
  }

  // Allow bare @handle
  if (HANDLE_REGEX.test(trimmed)) {
    return { ok: true, parsed: { type: "handle", value: trimmed } };
  }

  // Normalize missing protocol
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    return {
      ok: false,
      error:
        "Invalid URL format. Supported formats: youtube.com/@handle, youtube.com/channel/UC..., youtube.com/c/name, or youtube.com/user/name.",
    };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return {
      ok: false,
      error:
        "URL must be a youtube.com channel URL (e.g., https://www.youtube.com/@handle).",
    };
  }

  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return {
      ok: false,
      error: "URL does not point to a specific YouTube channel.",
    };
  }

  const first = segments[0];

  // Reject video, shorts, playlist, or feed URLs
  if (
    first === "watch" ||
    first === "shorts" ||
    first === "playlist" ||
    first === "feed" ||
    first === "results"
  ) {
    return {
      ok: false,
      error: "Please provide a channel URL, not a video, Shorts, or playlist URL.",
    };
  }

  // youtube.com/@handle
  if (first.startsWith("@")) {
    const handle = decodeURIComponent(first);
    if (!HANDLE_REGEX.test(handle)) {
      return { ok: false, error: "Invalid YouTube @handle format." };
    }
    return { ok: true, parsed: { type: "handle", value: handle } };
  }

  // youtube.com/channel/UC...
  if (first === "channel" && segments[1]) {
    const channelId = segments[1].trim();
    if (!CHANNEL_ID_REGEX.test(channelId)) {
      return {
        ok: false,
        error: "Invalid YouTube channel ID (must start with UC and be 24 characters).",
      };
    }
    return { ok: true, parsed: { type: "channelId", value: channelId } };
  }

  // youtube.com/c/CUSTOM_NAME
  if (first === "c" && segments[1]) {
    const customName = decodeURIComponent(segments[1]).trim();
    if (!customName) {
      return { ok: false, error: "Missing custom channel name after /c/." };
    }
    return { ok: true, parsed: { type: "custom", value: customName } };
  }

  // youtube.com/user/USERNAME
  if (first === "user" && segments[1]) {
    const username = decodeURIComponent(segments[1]).trim();
    if (!username) {
      return { ok: false, error: "Missing username after /user/." };
    }
    return { ok: true, parsed: { type: "username", value: username } };
  }

  return {
    ok: false,
    error:
      "Unsupported YouTube URL format. Use youtube.com/@handle, /channel/UC..., /c/name, or /user/name.",
  };
}
