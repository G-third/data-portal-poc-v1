import { NavLink } from "react-router-dom";
import {
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  MapPin,
  Users,
} from "lucide-react";

import { ProfileMenu } from "@/components/shell/ProfileMenu";
import { SearchTrigger } from "@/components/shell/SearchPalette";
import { cn } from "@/lib/utils";

/**
 * The inner content of the sidebar (Search + Nav + Profile). Used by both
 * the desktop static aside and the mobile drawer.
 *
 * `onNavigate` fires on nav-item and search-trigger click. The mobile drawer
 * uses it to close itself; the desktop sidebar leaves it undefined.
 */
const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/sites", label: "Sites", icon: MapPin },
  { to: "/contacts", label: "Contacts", icon: Users },
  {
    to: "/compliance",
    label: "Compliance & accreditation",
    icon: ClipboardCheck,
  },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full w-full min-w-0 flex-col">
      <div className="p-3">
        <SearchTrigger onClick={onNavigate} />
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-1 space-y-0.5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent",
              )
            }
          >
            <item.icon className="size-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-2 border-t border-sidebar-border">
        <ProfileMenu />
      </div>
    </div>
  );
}
