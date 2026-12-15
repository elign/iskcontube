export const SHORT_MAX_DURATION_SECONDS = 120;

export function isShortDuration(durationSeconds?: number | null): boolean {
  return (
    typeof durationSeconds === "number" &&
    durationSeconds > 0 &&
    durationSeconds < SHORT_MAX_DURATION_SECONDS
  );
}

/**
 * Parses an ISO 8601 duration string (e.g. "PT1H5M33S") into total seconds.
 */
export function parseIso8601DurationToSeconds(
  isoDuration?: string | null
): number | undefined {
  if (!isoDuration) return undefined;
  const match = isoDuration.match(
    /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
  );
  if (!match) return undefined;

  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);

  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

/**
 * Formats seconds into human-readable HH:MM:SS or M:SS.
 */
export function formatDuration(totalSeconds?: number | null): string | null {
  if (totalSeconds === undefined || totalSeconds === null || totalSeconds < 0) {
    return null;
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const paddedSeconds = String(seconds).padStart(2, "0");
  if (hours > 0) {
    const paddedMinutes = String(minutes).padStart(2, "0");
    return `${hours}:${paddedMinutes}:${paddedSeconds}`;
  }

  return `${minutes}:${paddedSeconds}`;
}
