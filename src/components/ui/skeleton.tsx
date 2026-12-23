import { cn } from "@/lib/utils";

/**
 * Skeleton — reusable loading placeholder component.
 *
 * Features:
 * - Multiple size variants (1-3) for horizontal/vertical layouts
 * - Square and aspect-ratio variants
 * - Works as a direct replacement in any grid/list layout
 * - Consistent with the project's Tailwind design tokens
 * - Accessible with aria-hidden and role="presentation" guidance
 */
function Skeleton({
  variant = "1",
  className,
  ...props
}: { variant?: "1" | "2" | "3" | "square" | "aspect" } & React.HTMLAttributes<HTMLDivElement>) {
  const baseClasses = "animate-pulse rounded-lg bg-forest-100/70";

  const sizeClasses = {
    "1": "h-6 w-full",
    "2": "h-8 w-full",
    "3": "h-10 w-full",
    square: "h-6 w-6",
    aspect: "h-6 w-full rounded-md",
  };

  return (
    <div
      className={cn(baseClasses, sizeClasses[variant], className)}
      aria-hidden={true}
      role="presentation"
      {...props}
    />
  );
}

export { Skeleton };