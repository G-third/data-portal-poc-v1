import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  MapPin,
  Search,
  Users,
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import {
  listAccosForPcom,
  listAffiliatedPartnersForPcom,
  listContactsForPcom,
  listSitesForAcco,
} from "@/lib/data";

/**
 * Cmd+K command palette. Opens via:
 *   - keyboard: Cmd+K / Ctrl+K
 *   - SearchTrigger button click (dispatches a "nbir:open-search" CustomEvent)
 *
 * Quick actions first, then entities scoped to the current PCOM.
 * Selecting an entity navigates to the relevant list page (detail pages
 * are not yet built, by design).
 */
export function SearchPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pcom } = useCurrentPcom();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onCustom = () => setOpen(true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("nbir:open-search", onCustom);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("nbir:open-search", onCustom);
    };
  }, []);

  const accos = listAccosForPcom(pcom.pcom_id);
  const partners = listAffiliatedPartnersForPcom(pcom.pcom_id);
  const sitesForPcom = accos.flatMap((a) => listSitesForAcco(a.acco_id));
  const contactsForPcom = listContactsForPcom(pcom.pcom_id);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search companies, sites, contacts..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Quick actions">
          <CommandItem onSelect={() => go("/dashboard")}>
            <LayoutDashboard /> Go to Dashboard
          </CommandItem>
          <CommandItem onSelect={() => go("/companies")}>
            <Building2 /> Go to Companies
          </CommandItem>
          <CommandItem onSelect={() => go("/sites")}>
            <MapPin /> Go to Sites
          </CommandItem>
          <CommandItem onSelect={() => go("/contacts")}>
            <Users /> Go to Contacts
          </CommandItem>
          <CommandItem onSelect={() => go("/compliance")}>
            <ClipboardCheck /> Go to Compliance & accreditation
          </CommandItem>
        </CommandGroup>

        {accos.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Accredited companies">
              {accos.slice(0, 20).map((a) => (
                <CommandItem
                  key={a.acco_id}
                  value={`${a.name} ${a.acco_id}`}
                  onSelect={() => go(`/companies/${a.acco_id}`)}
                >
                  <Building2 />
                  <div className="flex flex-1 flex-col">
                    <span>{a.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {a.acco_id}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {partners.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Affiliated partners">
              {partners.slice(0, 20).map((a) => (
                <CommandItem
                  key={a.afco_id}
                  value={`${a.name} ${a.afco_id}`}
                  onSelect={() => go(`/companies/${a.afco_id}`)}
                >
                  <Building2 />
                  <div className="flex flex-1 flex-col">
                    <span>{a.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {a.afco_id}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {sitesForPcom.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Sites">
              {sitesForPcom.slice(0, 20).map((s) => (
                <CommandItem
                  key={s.brch_id}
                  value={`${s.name} ${s.brch_id} ${s.address.suburb}`}
                  onSelect={() => go(`/sites/${s.brch_id}`)}
                >
                  <MapPin />
                  <div className="flex flex-1 flex-col">
                    <span>
                      {s.name}{" "}
                      <span className="text-muted-foreground">
                        · {s.address.suburb}, {s.address.state}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {s.brch_id}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {contactsForPcom.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Contacts">
              {contactsForPcom.slice(0, 20).map((c) => (
                <CommandItem
                  key={c.contact_id}
                  value={`${c.firstName} ${c.lastName} ${c.contact_id} ${c.email ?? ""}`}
                  onSelect={() => go(`/contacts/${c.contact_id}`)}
                >
                  <Users />
                  <div className="flex flex-1 flex-col">
                    <span>
                      {c.firstName} {c.lastName}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {c.contact_id}
                      {c.email ? ` · ${c.email}` : ""}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}

/**
 * Visual trigger that lives at the top of the sidebar. Click dispatches the
 * "nbir:open-search" event that SearchPalette listens to.
 *
 * `onClick` is forwarded after the event dispatch. The mobile drawer uses it
 * to close itself so the palette appears without the drawer overlapping it.
 */
export function SearchTrigger({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new Event("nbir:open-search"));
        onClick?.();
      }}
      className="w-full inline-flex items-center gap-2 rounded-md border border-sidebar-border bg-background px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent"
    >
      <Search className="size-4" />
      <span>Search</span>
      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
        ⌘K
      </span>
    </button>
  );
}
