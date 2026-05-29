import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A draggable, reorderable dashboard column.
 *
 * Layout:
 *   - Column header (small label on the left, drag handle on the right).
 *   - Column content (single tall card OR a vertical stack of small cards;
 *     children decide).
 *
 * Drag is reorder-only (snap to one of the 4 slots). No resizing. Drag
 * disabled on touch via the @dnd-kit pointer sensor configuration up in
 * DashboardPage (see distance constraint).
 */
export function ColumnContainer({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col rounded-md p-2",
        isDragging && "opacity-70 ring-2 ring-ring",
      )}
    >
      <div className="flex items-center justify-between px-2 py-1.5">
        <h2 className="text-sm font-semibold text-black dark:text-white">
          {title}
        </h2>
        <button
          type="button"
          aria-label={`Drag ${title}`}
          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground cursor-grab active:cursor-grabbing touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-4 px-1 pb-1">{children}</div>
    </div>
  );
}
