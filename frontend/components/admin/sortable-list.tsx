"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EllipsisVerticalIcon, GripVerticalIcon } from "lucide-react";
import { createContext, use, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Handle = Pick<
  ReturnType<typeof useSortable>,
  "attributes" | "listeners" | "setActivatorNodeRef"
> & { disabled: boolean };

const HandleContext = createContext<Handle | null>(null);

/**
 * A list that can be reordered by dragging with a mouse or finger, or with the
 * keyboard: Space to pick up, arrow keys to move and Space to drop.
 */
export function SortableList({
  ids,
  nameOf,
  onMove,
  disabled = false,
  className,
  children,
}: {
  ids: string[];
  /** Describes an item to screen readers, such as its title. */
  nameOf: (id: string) => string;
  onMove: (id: string, to: number) => void;
  disabled?: boolean;
  className?: string;
  /** Must return a SortableItem. */
  children: (id: string) => React.ReactNode;
}) {
  // Only changes when the order does, so other updates don't redraw every row.
  const key = JSON.stringify(ids);
  const items = useMemo(() => JSON.parse(key) as string[], [key]);

  // Saved data updates just after a drop. Until then, show the new order, or
  // the item would jump back for a moment.
  const [dropped, setDropped] = useState<{
    from: string[];
    to: string[];
  } | null>(null);
  const order = dropped?.from === items ? dropped.to : items;

  const sensors = useSensors(
    // A small movement first, so a click doesn't start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const name = (id: UniqueIdentifier) => nameOf(String(id));
  const place = (id: UniqueIdentifier) =>
    `position ${order.indexOf(String(id)) + 1} of ${order.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${name(active.id)}, ${place(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      `Dropped ${name(active.id)}${over ? `, ${place(over.id)}` : ""}.`,
    onDragCancel: ({ active }) => `${name(active.id)} wasn't moved.`,
  };

  return (
    <DndContext
      // Keeps the server's IDs and the browser's the same.
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      accessibility={{ announcements }}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const id = String(active.id);
        const to = order.indexOf(String(over.id));
        const next = order.filter((item) => item !== id);
        next.splice(to, 0, id);
        setDropped({ from: items, to: next });
        onMove(id, to);
      }}
    >
      <SortableContext
        items={order}
        strategy={verticalListSortingStrategy}
        disabled={disabled}
      >
        <ol className={className}>{order.map((id) => children(id))}</ol>
      </SortableContext>
    </DndContext>
  );
}

/** Put a DragHandle somewhere inside. */
export function SortableItem({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isSorting,
  } = useSortable({ id });
  // Without listeners, dragging is turned off.
  const disabled = !listeners;
  const handle = useMemo(
    () => ({ attributes, listeners, setActivatorNodeRef, disabled }),
    [attributes, listeners, setActivatorNodeRef, disabled],
  );

  return (
    <li
      ref={setNodeRef}
      data-dragging={isDragging}
      className={cn(
        isDragging && "relative z-10 bg-card shadow-lg",
        isSorting && "select-none",
        className,
      )}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <HandleContext value={handle}>{children}</HandleContext>
    </li>
  );
}

export function DragHandle({ name }: { name: string }) {
  const handle = use(HandleContext);
  if (!handle) throw new Error("DragHandle needs SortableItem.");
  const { attributes, listeners, setActivatorNodeRef, disabled } = handle;

  return (
    <Button
      ref={setActivatorNodeRef}
      variant="ghost"
      size="icon-touch"
      // Stops the page scrolling while dragging with a finger.
      className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
      {...attributes}
      {...listeners}
      disabled={disabled}
      aria-label={`Drag ${name}`}
    >
      <GripVerticalIcon />
    </Button>
  );
}

/** Moves an item without dragging, which is quicker in a long list. */
export function MoveMenu({
  name,
  place,
  count,
  disabled = false,
  onMove,
}: {
  name: string;
  place: number;
  count: number;
  disabled?: boolean;
  onMove: (to: number) => void;
}) {
  const last = count - 1;
  const moves = [
    { label: "Move to top", to: 0, off: place === 0 },
    { label: "Move up", to: place - 1, off: place === 0 },
    { label: "Move down", to: place + 1, off: place === last },
    { label: "Move to bottom", to: last, off: place === last },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled || count < 2}
        render={
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label={`Move ${name}`}
          />
        }
      >
        <EllipsisVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          {moves.map(({ label, to, off }) => (
            <DropdownMenuItem
              key={label}
              disabled={off}
              className="min-h-11 px-3"
              onClick={() => onMove(to)}
            >
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
