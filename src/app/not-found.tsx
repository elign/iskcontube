import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="riso-card riso-grain max-w-md space-y-4 p-8">
        <p className="font-mono text-xs uppercase tracking-[0.06em] text-primary">
          404 &middot; Page Not Found
        </p>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          Nothing printed on this page.
        </h1>
        <p className="text-sm text-muted-foreground">
          The video, channel, or series you requested could not be found or is
          not currently published.
        </p>
        <Button nativeButton={false} render={<Link href="/" />}>
          Return Home
        </Button>
      </div>
    </div>
  );
}
