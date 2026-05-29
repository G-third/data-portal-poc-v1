import { Info, MoreHorizontal, Settings, UserRound } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";

/**
 * Sidebar-bottom profile chip.
 *
 *   - Left: initials avatar.
 *   - Middle: contact name and PCOM context.
 *   - Right: 3-dot icon. Click opens a dropdown with:
 *       About this portal
 *       Profile
 *       Application Settings
 *
 * All three menu items are stubs at this stage. They will route to real pages
 * once the user account work is started (currently parked).
 */
export function ProfileMenu() {
  const { pcom } = useCurrentPcom();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="w-full flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-sidebar-accent"
        >
          <div className="size-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground text-xs font-medium">
            AH
          </div>
          <div className="flex-1 min-w-0">
            <div className="truncate text-sm font-medium">Alex Hartwell</div>
            <div className="truncate text-xs text-muted-foreground">
              {pcom.name}
            </div>
          </div>
          <MoreHorizontal className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" className="w-56">
        <DropdownMenuLabel>Alex Hartwell</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => undefined}>
          <Info />
          About this portal
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => undefined}>
          <UserRound />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => undefined}>
          <Settings />
          Application Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
