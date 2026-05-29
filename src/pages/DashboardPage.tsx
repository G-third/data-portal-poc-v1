import { useCallback, useEffect, useState } from "react";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import { ColumnContainer } from "@/components/dashboard/ColumnContainer";
import { NotificationsColumn } from "@/components/dashboard/NotificationsColumn";
import { PcomInformationAccordion } from "@/components/dashboard/PcomInformationAccordion";
import { RecentActivityColumn } from "@/components/dashboard/RecentActivityColumn";
import { StatsColumn } from "@/components/dashboard/StatsColumn";
import { ToActionColumn } from "@/components/dashboard/ToActionColumn";

type ColumnId =
  | "to-action"
  | "recent-activity"
  | "notifications"
  | "stats";

const DEFAULT_ORDER: ColumnId[] = [
  "to-action",
  "recent-activity",
  "notifications",
  "stats",
];

const STORAGE_KEY = "nbir.dashboard.columnOrder";

const COLUMNS: Record<
  ColumnId,
  { title: string; render: () => React.ReactElement }
> = {
  "to-action": { title: "To Action", render: () => <ToActionColumn /> },
  "recent-activity": {
    title: "Recent Activity",
    render: () => <RecentActivityColumn />,
  },
  notifications: {
    title: "Notifications",
    render: () => <NotificationsColumn />,
  },
  stats: { title: "Stats", render: () => <StatsColumn /> },
};

function loadOrder(): ColumnId[] {
  if (typeof window === "undefined") return DEFAULT_ORDER;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ORDER;
    const parsed = JSON.parse(raw) as unknown;
    if (
      Array.isArray(parsed) &&
      parsed.length === DEFAULT_ORDER.length &&
      parsed.every((id) => DEFAULT_ORDER.includes(id as ColumnId))
    ) {
      return parsed as ColumnId[];
    }
    return DEFAULT_ORDER;
  } catch {
    return DEFAULT_ORDER;
  }
}

export function DashboardPage() {
  const [order, setOrder] = useState<ColumnId[]>(() => loadOrder());

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  }, [order]);

  // Require a small drag distance before drag starts. This stops accidental
  // drags on click and effectively disables drag for touch (touch typically
  // wouldn't move enough before lift, plus PointerSensor uses pointer events
  // uniformly).
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrder((prev) => {
      const oldIndex = prev.indexOf(active.id as ColumnId);
      const newIndex = prev.indexOf(over.id as ColumnId);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }, []);

  return (
    <div className="space-y-6">
      <PcomInformationAccordion />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={order} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {order.map((id) => {
              const col = COLUMNS[id];
              return (
                <ColumnContainer key={id} id={id} title={col.title}>
                  {col.render()}
                </ColumnContainer>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
