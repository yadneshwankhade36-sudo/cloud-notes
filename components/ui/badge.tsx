import * as React from "react";
import { cn } from "@/lib/utils";

function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-white/50 bg-brand-600/10 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:border-white/10 dark:bg-brand-400/10 dark:text-brand-200",
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
