import Link from "next/link";
import { ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CursorPaginationProps {
  basePath: string;
  currentCursor?: string;
  nextCursor: string | null;
  extraParams?: Record<string, string | undefined>;
}

function buildUrl(
  basePath: string,
  extraParams: Record<string, string | undefined>,
  cursor?: string | null
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(extraParams)) {
    if (v) params.set(k, v);
  }
  if (cursor) {
    params.set("cursor", cursor);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function CursorPagination({
  basePath,
  currentCursor,
  nextCursor,
  extraParams = {},
}: CursorPaginationProps) {
  if (!currentCursor && !nextCursor) return null;

  return (
    <div className="flex items-center justify-center gap-3 pt-4">
      {currentCursor && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={buildUrl(basePath, extraParams, null)} />}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" />
          First Page
        </Button>
      )}
      {nextCursor && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={buildUrl(basePath, extraParams, nextCursor)} />}
        >
          Next Page
          <ChevronRight className="ml-1.5 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
