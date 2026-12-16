"use client";

/**
 * The three states every data screen has: loading (a skeleton the shape of the page), failed
 * (what went wrong and a retry), and ready.
 */
import type { ReactNode } from "react";
import { Icon } from "@/design/icons";
import { Button, Skeleton } from "@/design/ui";
import { errorText, type ApiError } from "@/lib/api";

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="shell-wide flex flex-col gap-6 pt-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-14 w-2/3 max-w-[520px]" />
      <Skeleton className="h-52 w-full rounded-[32px]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[28px]" />
        ))}
      </div>
    </div>
  );
}

export function LoadError({ error, retry, compact = false }: { error: unknown; retry?: () => void; compact?: boolean }) {
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 text-center ${compact ? "rounded-[24px] bg-white p-6 ring-1 ring-night/[0.06]" : "shell py-20"}`}>
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-bad-tint text-bad">
        <Icon name="info" size={22} />
      </span>
      <p className="text-lg font-semibold">This didn&apos;t load</p>
      <p className="max-w-[44ch] text-[15px] text-mute">{errorText(error)}</p>
      {retry && (
        <Button variant="soft" icon="refresh" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Shows the skeleton until `data` arrives, an error if it failed, then the page. */
export function Loadable<T>({
  data,
  error,
  retry,
  skeleton,
  children,
}: {
  data: T | undefined;
  error?: ApiError | unknown;
  retry?: () => void;
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (data !== undefined) return <>{children(data)}</>;
  if (error) return <LoadError error={error} retry={retry} />;
  return <>{skeleton ?? <PageSkeleton />}</>;
}
