import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronDown } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import { cn } from "@/lib/utils";

/**
 * The Vercel-style PCOM switcher chip that lives left-of-centre in the global
 * header. Click opens a popover with a typeahead. Selecting a PCOM redirects
 * to /dashboard (locked behaviour: avoids stale drill-down state).
 *
 * Single-PCOM users get a static label (no chevron, no click).
 */
export function PcomSwitcher() {
  const { pcom, setPcomId, switchable } = useCurrentPcom();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (switchable.length <= 1) {
    return (
      <span className="block max-w-[28rem] truncate px-2 py-1 text-[17px] font-medium">
        {pcom.name}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex max-w-[28rem] items-center gap-1.5 rounded-md px-2 py-1 text-[17px] font-medium hover:bg-accent hover:text-accent-foreground"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{pcom.name}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <Command>
          <CommandInput placeholder="Switch parent company..." />
          <CommandList>
            <CommandEmpty>No parent companies found.</CommandEmpty>
            <CommandGroup heading="Your accessible companies">
              {switchable.map((p) => (
                <CommandItem
                  key={p.pcom_id}
                  value={`${p.name} ${p.pcom_id}`}
                  onSelect={() => {
                    setPcomId(p.pcom_id);
                    setOpen(false);
                    navigate("/dashboard");
                  }}
                >
                  <div className="flex flex-1 flex-col">
                    <span>{p.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {p.pcom_id}
                    </span>
                  </div>
                  <Check
                    className={cn(
                      "ml-2 size-4",
                      p.pcom_id === pcom.pcom_id
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
