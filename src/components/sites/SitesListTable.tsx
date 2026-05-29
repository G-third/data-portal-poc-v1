import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import {
  findAccountById,
  listAccosForPcom,
  listSitesForPcom,
} from "@/lib/data";
import { complianceStatusVariant } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AccreditedCompany,
  AustralianState,
  ComplianceStatus,
  OperationalStatus,
} from "@/types";
import { AUSTRALIAN_STATES } from "@/types";

type OpFilter = "all" | OperationalStatus;
type ComplianceFilter = "all" | ComplianceStatus;
type StateFilter = "all" | AustralianState;

const OPERATIONAL_FILTERS: OpFilter[] = [
  "all",
  "Operational",
  "Inactive",
  "Decommissioned",
];

const COMPLIANCE_FILTERS: ComplianceFilter[] = [
  "all",
  "Accredited",
  "Suspended",
  "Lapsed",
  "Revoked",
];

/**
 * Single-table sites list, scoped to the current PCOM's group.
 * Filters: operational status, compliance status (inherited), state, parent
 * ACCO, plus a name/ID text filter.
 */
export function SitesListTable() {
  const { pcom } = useCurrentPcom();
  const sites = listSitesForPcom(pcom.pcom_id);
  const accos = listAccosForPcom(pcom.pcom_id);
  const navigate = useNavigate();

  const accoLookup = useMemo(
    () => new Map<string, AccreditedCompany>(accos.map((a) => [a.acco_id, a])),
    [accos],
  );

  const [filter, setFilter] = useState("");
  const [opStatus, setOpStatus] = useState<OpFilter>("all");
  const [compliance, setCompliance] = useState<ComplianceFilter>("all");
  const [stateFilter, setStateFilter] = useState<StateFilter>("all");
  const [parentAcco, setParentAcco] = useState<"all" | string>("all");

  // Distinct list of states present in this PCOM's sites, for chips.
  const statesPresent = useMemo(() => {
    const set = new Set<AustralianState>();
    for (const s of sites) set.add(s.address.state);
    return AUSTRALIAN_STATES.filter((st) => set.has(st));
  }, [sites]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return sites.filter((s) => {
      if (opStatus !== "all" && s.operationalStatus !== opStatus) return false;
      if (stateFilter !== "all" && s.address.state !== stateFilter) return false;
      if (parentAcco !== "all" && s.parent_acco_id !== parentAcco) return false;
      if (compliance !== "all") {
        const parent = accoLookup.get(s.parent_acco_id);
        const inherited = parent?.accreditationStatus ?? "Not Accredited";
        if (inherited !== compliance) return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.brch_id.toLowerCase().includes(q) ||
        s.address.suburb.toLowerCase().includes(q)
      );
    });
  }, [
    sites,
    filter,
    opStatus,
    compliance,
    stateFilter,
    parentAcco,
    accoLookup,
  ]);

  const countBy = <T extends string>(
    arr: T[],
    pick: (v: T) => boolean,
  ): number => arr.filter(pick).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name, ID, or suburb..."
            className="max-w-sm"
          />
          <select
            value={parentAcco}
            onChange={(e) => setParentAcco(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="all">All parent companies</option>
            {accos.map((a) => (
              <option key={a.acco_id} value={a.acco_id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <FilterChipRow
          label="Operational"
          options={OPERATIONAL_FILTERS}
          value={opStatus}
          onChange={setOpStatus}
          countFor={(v) =>
            v === "all"
              ? sites.length
              : sites.filter((s) => s.operationalStatus === v).length
          }
        />

        <FilterChipRow
          label="Compliance"
          options={COMPLIANCE_FILTERS}
          value={compliance}
          onChange={setCompliance}
          countFor={(v) =>
            v === "all"
              ? sites.length
              : countBy(
                  sites.map((s) => {
                    const parent = accoLookup.get(s.parent_acco_id);
                    return parent?.accreditationStatus ?? "Not Accredited";
                  }) as ComplianceStatus[],
                  (st) => st === v,
                )
          }
        />

        {statesPresent.length > 1 && (
          <FilterChipRow
            label="State"
            options={["all", ...statesPresent] as StateFilter[]}
            value={stateFilter}
            onChange={setStateFilter}
            countFor={(v) =>
              v === "all"
                ? sites.length
                : sites.filter((s) => s.address.state === v).length
            }
          />
        )}
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[130px]">ID</TableHead>
              <TableHead>Site name</TableHead>
              <TableHead>Parent ACCO</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="w-[140px]">Operational</TableHead>
              <TableHead className="w-[140px]">Compliance</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  No sites match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s) => {
                const parent = accoLookup.get(s.parent_acco_id);
                const inherited =
                  parent?.accreditationStatus ?? "Not Accredited";
                return (
                  <TableRow
                    key={s.brch_id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/sites/${s.brch_id}`)}
                  >
                    <TableCell className="font-mono text-xs tabular-nums">
                      {s.brch_id}
                    </TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {parent?.name ?? findAccountById(s.parent_acco_id)?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {s.address.suburb}, {s.address.state}
                    </TableCell>
                    <TableCell>{s.operationalStatus}</TableCell>
                    <TableCell>
                      <Badge variant={complianceStatusVariant(inherited)}>
                        {inherited}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/sites/${s.brch_id}`);
                        }}
                        aria-label="Open site"
                      >
                        <ChevronRight />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {sites.length} sites.
      </p>
    </div>
  );
}

function FilterChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
  countFor,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  countFor: (v: T) => number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-xs text-muted-foreground">{label}</span>
      {options.map((opt) => {
        const isActive = opt === value;
        const display = opt === "all" ? "All" : opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs",
              isActive
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background text-muted-foreground hover:bg-accent",
            )}
          >
            {display}{" "}
            <span className="tabular-nums">{countFor(opt)}</span>
          </button>
        );
      })}
    </div>
  );
}
