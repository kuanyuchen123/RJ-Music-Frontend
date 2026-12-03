"use client";

import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import type { DropdownProps } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOnPageHide } from "@/hooks/use-on-page-hide";
import { cn } from "@/lib/utils";

/** Replaces the calendar's built-in month and year menus with shadcn's. */
function CalendarSelect({
  options = [],
  value,
  onChange,
  "aria-label": label,
}: DropdownProps) {
  return (
    <Select
      items={options}
      value={Number(value)}
      onValueChange={(next) =>
        // The calendar only reads the value from this event.
        onChange?.({
          target: { value: String(next) },
        } as React.ChangeEvent<HTMLSelectElement>)
      }
    >
      {/* relative puts it above the calendar's nav, which covers this row. */}
      <SelectTrigger aria-label={label} className="relative">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-72">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="min-h-9"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Uses dates like "2026-12-01", which don't change between time zones. */
export function DatePicker({
  id,
  labelId,
  value,
  invalid,
  onChange,
}: {
  id: string;
  labelId: string;
  /** Empty for no date. */
  value: string;
  invalid?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const visit = useOnPageHide(() => setOpen(false));
  const selected = value ? parseISO(value) : undefined;

  const choose = (date: Date | undefined) => {
    onChange(date ? format(date, "yyyy-MM-dd") : "");
    setOpen(false);
  };

  return (
    <Popover key={visit} open={open} onOpenChange={(next) => setOpen(next)}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            variant="outline"
            aria-labelledby={`${labelId} ${id}`}
            aria-invalid={invalid}
            className={cn(
              "h-11 justify-start px-2.5 font-normal",
              !selected && "text-muted-foreground",
            )}
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        {selected ? format(selected, "d MMMM yyyy") : "Choose a date"}
      </PopoverTrigger>
      {/* Matches the width of the field. */}
      <PopoverContent align="start" className="w-(--anchor-width)">
        <Calendar
          mode="single"
          autoFocus
          captionLayout="dropdown"
          // Days stretch or shrink to fit the row but keep their height.
          className="w-full p-0 [--cell-size:--spacing(10)] **:data-day:aspect-auto **:data-day:h-(--cell-size) **:data-day:min-w-0"
          startMonth={new Date(2000, 0)}
          endMonth={new Date(new Date().getFullYear() + 5, 11)}
          defaultMonth={selected}
          selected={selected}
          onSelect={choose}
          components={{ Dropdown: CalendarSelect }}
        />
        <div className="flex justify-between">
          <Button
            variant="ghost"
            className="h-11"
            disabled={!selected}
            onClick={() => choose(undefined)}
          >
            Clear
          </Button>
          <Button
            variant="ghost"
            className="h-11"
            onClick={() => choose(new Date())}
          >
            Today
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
