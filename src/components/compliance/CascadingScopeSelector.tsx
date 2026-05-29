import { useState } from "react";
import { ChevronDown, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import {
  findAccountById,
  findSiteById,
  listAccosForPcom,
  listSitesForAcco,
} from "@/lib/data";
import { complianceStatusVariant } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AccreditedCompany,
  Site,
  SubmissionScope,
} from "@/types";

export interface Scope {
  scope_type: SubmissionScope;
  scope_id: string;
}

/**
 * Two-step scope selector for the Compliance & accreditation page.
 *
 *   - Step 1: Combobox with two grouped sections (Parent Company / Accredited
 *     Companies). Each ACCO option carries an inline accreditation status chip.
 *   - Step 2: appears only when an ACCO is selected. First option is
 *     "Submit at company level" (keeps scope at the ACCO). Each Site option
 *     carries an inline operational + compliance chip.
 *
 * Both selectors get a small × clear button when a non-default value is active.
 */
export function CascadingScopeSelector({
  scope,
  onScopeChange,
}: {
  scope: Scope;
  onScopeChange: (next: Scope) => void;
}) {
  const { pcom } = useCurrentPcom();
  const accos = listAccosForPcom(pcom.pcom_id);

  const [step1Open, setStep1Open] = useState(false);
  const [step2Open, setStep2Open] = useState(false);

  // Resolve the current ACCO context, whether we're at ACCO or BRCH scope.
  const currentAcco: AccreditedCompany | undefined =
    scope.scope_type === "ACCO"
      ? accos.find((a) => a.acco_id === scope.scope_id)
      : scope.scope_type === "BRCH"
        ? findSiteAcco(accos, scope.scope_id)
        : undefined;

  const currentSite: Site | undefined =
    scope.scope_type === "BRCH"
      ? listSitesForAcco(currentAcco?.acco_id ?? "").find(
          (s) => s.brch_id === scope.scope_id,
        )
      : undefined;

  const step1Label =
    scope.scope_type === "PCOM"
      ? `${pcom.name} (Parent Company)`
      : currentAcco
        ? `${currentAcco.name} (Accredited Company)`
        : "Select a company...";

  const sitesForCurrentAcco = currentAcco
    ? listSitesForAcco(currentAcco.acco_id)
    : [];

  const step2Visible = scope.scope_type !== "PCOM" && currentAcco !== undefined;
  const step2Label = currentSite
    ? `${currentSite.name} (${currentSite.address.suburb}, ${currentSite.address.state})`
    : "Submit at company level";

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-foreground text-background tabular-nums">
            1
          </span>
          Select the company
        </div>
        <Popover open={step1Open} onOpenChange={setStep1Open}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="w-full inline-flex items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent"
              aria-haspopup="listbox"
              aria-expanded={step1Open}
            >
              <span className="truncate text-left">{step1Label}</span>
              <div className="flex items-center gap-1">
                {scope.scope_type !== "PCOM" && (
                  <ClearButton
                    onClick={() =>
                      onScopeChange({
                        scope_type: "PCOM",
                        scope_id: pcom.pcom_id,
                      })
                    }
                    label="Reset to parent company"
                  />
                )}
                <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
              </div>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
            <Command>
              <CommandInput placeholder="Filter companies..." />
              <CommandList>
                <CommandEmpty>No companies found.</CommandEmpty>
                <CommandGroup heading="Parent company">
                  <CommandItem
                    value={`${pcom.name} ${pcom.pcom_id}`}
                    onSelect={() => {
                      onScopeChange({
                        scope_type: "PCOM",
                        scope_id: pcom.pcom_id,
                      });
                      setStep1Open(false);
                    }}
                  >
                    <div className="flex flex-1 flex-col">
                      <span>{pcom.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {pcom.pcom_id}
                      </span>
                    </div>
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading="Accredited companies">
                  {accos.map((a) => (
                    <CommandItem
                      key={a.acco_id}
                      value={`${a.name} ${a.acco_id}`}
                      onSelect={() => {
                        onScopeChange({
                          scope_type: "ACCO",
                          scope_id: a.acco_id,
                        });
                        setStep1Open(false);
                      }}
                    >
                      <div className="flex flex-1 flex-col">
                        <span>{a.name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {a.acco_id}
                        </span>
                      </div>
                      <Badge
                        variant={complianceStatusVariant(a.accreditationStatus)}
                        className="shrink-0"
                      >
                        {a.accreditationStatus}
                      </Badge>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {step2Visible && currentAcco && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-foreground text-background tabular-nums">
              2
            </span>
            Select a site (optional)
          </div>
          <Popover open={step2Open} onOpenChange={setStep2Open}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="w-full inline-flex items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent"
                aria-haspopup="listbox"
                aria-expanded={step2Open}
              >
                <span className="truncate text-left">{step2Label}</span>
                <div className="flex items-center gap-1">
                  {scope.scope_type === "BRCH" && (
                    <ClearButton
                      onClick={() =>
                        onScopeChange({
                          scope_type: "ACCO",
                          scope_id: currentAcco.acco_id,
                        })
                      }
                      label="Clear site selection"
                    />
                  )}
                  <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                </div>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
              <Command>
                <CommandInput placeholder="Filter sites..." />
                <CommandList>
                  <CommandEmpty>No sites found.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="Submit at company level"
                      onSelect={() => {
                        onScopeChange({
                          scope_type: "ACCO",
                          scope_id: currentAcco.acco_id,
                        });
                        setStep2Open(false);
                      }}
                    >
                      <span className="italic text-muted-foreground">
                        Submit at company level
                      </span>
                    </CommandItem>
                  </CommandGroup>
                  {sitesForCurrentAcco.length > 0 && (
                    <CommandGroup heading="Sites">
                      {sitesForCurrentAcco.map((s) => (
                        <CommandItem
                          key={s.brch_id}
                          value={`${s.name} ${s.brch_id} ${s.address.suburb}`}
                          onSelect={() => {
                            onScopeChange({
                              scope_type: "BRCH",
                              scope_id: s.brch_id,
                            });
                            setStep2Open(false);
                          }}
                        >
                          <div className="flex flex-1 flex-col">
                            <span>{s.name}</span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {s.brch_id} · {s.address.suburb},{" "}
                              {s.address.state}
                            </span>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-0.5">
                            <Badge variant="secondary" className="text-xs">
                              {s.operationalStatus}
                            </Badge>
                            <Badge
                              variant={complianceStatusVariant(
                                currentAcco.accreditationStatus,
                              )}
                              className="text-xs"
                            >
                              {currentAcco.accreditationStatus}
                            </Badge>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  );
}

function ClearButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        }
      }}
      className={cn(
        "rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
      aria-label={label}
    >
      <X className="size-3.5" />
    </span>
  );
}

function findSiteAcco(
  accos: AccreditedCompany[],
  brchId: string,
): AccreditedCompany | undefined {
  for (const a of accos) {
    if (listSitesForAcco(a.acco_id).some((s) => s.brch_id === brchId)) {
      return a;
    }
  }
  // Fallback for the unlikely case where the URL/state names a site outside
  // the current PCOM tree. Resolve via the global site lookup.
  const site = findSiteById(brchId);
  if (!site) return undefined;
  const acco = findAccountById(site.parent_acco_id);
  return acco?.recordType === "ACCO" ? (acco as AccreditedCompany) : undefined;
}
