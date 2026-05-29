import { SidebarContent } from "./SidebarContent";

/**
 * Desktop sidebar. Hidden below the `md` breakpoint; on narrow viewports the
 * sidebar lives inside the MobileNav drawer instead.
 *
 * Uses `md:block` (rather than flex) so SidebarContent fills the w-64 cleanly.
 * Height is bounded by the parent flex row in AppShell. `overflow-hidden`
 * ensures the inner content never paints beyond the 16-rem width.
 */
export function Sidebar() {
  return (
    <aside className="hidden md:block w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground overflow-hidden">
      <SidebarContent />
    </aside>
  );
}
