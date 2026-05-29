import { MobileNav } from "@/components/shell/MobileNav";
import { PcomSwitcher } from "@/components/shell/PcomSwitcher";
import { ThemeToggle } from "@/components/shell/ThemeToggle";

/**
 * Z1 global header. Sits at y=0 across the full width.
 *
 *   - Left:  NBIR Gateway | PCOM switcher chip (Vercel-style). On mobile a
 *     hamburger button precedes the logo and opens the sidebar drawer.
 *   - Right: dark-mode toggle.
 *
 * Heading sizes are pinned in px so they do not scale with the type baseline.
 */
export function TopBar() {
  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between gap-2 px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <MobileNav />
        <span className="text-[18px] font-semibold tracking-tight whitespace-nowrap">
          NBIR Gateway
        </span>
        <span className="text-[18px] text-muted-foreground" aria-hidden>
          |
        </span>
        <div className="min-w-0">
          <PcomSwitcher />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle />
      </div>
    </header>
  );
}
