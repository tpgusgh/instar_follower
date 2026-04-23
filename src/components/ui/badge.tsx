import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary";
}

export function Badge({ variant = "default", className, ...props }: BadgeProps) {
  const variantClasses =
    variant === "secondary"
      ? "bg-slate-100 text-slate-700"
      : "bg-slate-900 text-white";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        variantClasses,
        className,
      )}
      {...props}
    />
  );
}
