"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ComponentProps } from "react";

let lastPath: string | null = null;
let movedInApp = false;

/** Lives in the root layout and notices when the visitor has moved between our pages. */
export function NavTracker() {
  const path = usePathname();
  useEffect(() => {
    if (lastPath !== null && lastPath !== path) movedInApp = true;
    lastPath = path;
  }, [path]);
  return null;
}

/** Goes back to the page the visitor came from. `href` is used if they landed here directly. */
export function BackLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  return (
    <Link
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !movedInApp) return;
        e.preventDefault();
        router.back();
      }}
    />
  );
}
