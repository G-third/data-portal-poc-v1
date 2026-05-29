import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Compact star rating: filled stars up to the rating, outline stars for the
 * remainder. Whole-number ratings only (1 to 5).
 */
export function StarRating({
  rating,
  className,
}: {
  rating: number;
  className?: string;
}) {
  const filled = Math.max(0, Math.min(5, Math.floor(rating)));
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`${rating} of 5`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "size-3.5",
            i < filled
              ? "fill-current text-foreground"
              : "text-muted-foreground/40",
          )}
        />
      ))}
      <span className="sr-only">{rating} of 5</span>
    </span>
  );
}
