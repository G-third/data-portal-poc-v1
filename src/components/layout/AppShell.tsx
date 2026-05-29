import { Outlet } from "react-router-dom";

import { SearchPalette } from "@/components/shell/SearchPalette";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * App shell.
 *
 * Layout rule: the whole shell is exactly the viewport height. The TopBar
 * takes its natural height, and the row below fills the remainder. The
 * sidebar never grows beyond the viewport because its parent (the row) is
 * height-bounded; the main area scrolls independently when its content is
 * taller than the row.
 *
 * The main area uses bg-sidebar so cards (bg-card) stand out as floating
 * surfaces on a slightly-tinted page background.
 */
export function AppShell() {
  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden">
      <TopBar />
      <div className="flex-1 flex min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-y-auto bg-sidebar p-6">
          <Outlet />
        </main>
      </div>
      <SearchPalette />
    </div>
  );
}
