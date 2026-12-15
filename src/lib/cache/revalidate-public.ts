import "server-only";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

export const PUBLIC_LIBRARY_CACHE_TAG = "public-library";

export function revalidatePublicLibrary(): void {
  try {
    revalidateTag(PUBLIC_LIBRARY_CACHE_TAG, "max");
    revalidatePath("/");
    revalidatePath("/latest");
    revalidatePath("/shorts");
    revalidatePath("/categories");
    revalidatePath("/channels");
    revalidatePath("/series");
    revalidatePath("/feed.xml");
    revalidatePath("/sitemap.xml");
  } catch {
    // Safe no-op outside Next.js request context (e.g. unit tests)
  }
}

export function withPublicCache<TArgs extends unknown[], TResult>(
  keyParts: string[],
  fn: (...args: TArgs) => Promise<TResult>,
  revalidateSeconds = 120
): (...args: TArgs) => Promise<TResult> {
  if (process.env.VITEST) {
    return fn;
  }

  return unstable_cache(fn, keyParts, {
    tags: [PUBLIC_LIBRARY_CACHE_TAG],
    revalidate: revalidateSeconds,
  });
}
