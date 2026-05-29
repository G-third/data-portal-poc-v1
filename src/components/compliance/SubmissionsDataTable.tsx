import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, MapPin, Network } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { findContactById, listSubmissionsForPcom } from "@/lib/data";
import {
  formatDate,
  submissionStatusVariant,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  SUBMISSION_STATUSES,
  SUBMISSION_TYPES,
  type SubmissionScope,
  type SubmissionStatus,
  type SubmissionType,
} from "@/types";

const SCOPE_ICONS: Record<SubmissionScope, React.ComponentType<{ className?: string }>> = {
  PCOM: Network,
  ACCO: Building2,
  BRCH: MapPin,
};

const SCOPES: SubmissionScope[] = ["PCOM", "ACCO", "BRCH"];

/**
 * Bottom zone of the Compliance & accreditation page.
 *
 * Independent from the cascading selector at the top. Lists every submission
 * in the current PCOM's tree, with multi-select filter chips and a free-text
 * input that matches subject, ID, scope ID, and submitter name.
 *
 * Default sort: last_updated desc.
 */
export function SubmissionsDataTable() {
  const { pcom } = useCurrentPcom();
  const navigate = useNavigate();
  const all = useMemo(
    () => listSubmissionsForPcom(pcom.pcom_id),
    [pcom.pcom_id],
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Set<SubmissionStatus>>(
    () => new Set(),
  );
  const [typeFilter, setTypeFilter] = useState<Set<SubmissionType>>(
    () => new Set(),
  );
  const [scopeFilter, setScopeFilter] = useState<Set<SubmissionScope>>(
    () => new Set(),
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const submitterNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of all) {
      if (m.has(s.submitted_by_contact_id)) continue;
      const c = findContactById(s.submitted_by_contact_id);
      m.set(
        s.submitted_by_contact_id,
        c ? `${c.firstName} ${c.lastName}` : s.submitted_by_contact_id,
      );
    }
    return m;
  }, [all]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...all]
      .filter((s) => {
        if (statusFilter.size > 0 && !statusFilter.has(s.status)) return false;
        if (typeFilter.size > 0 && !typeFilter.has(s.submission_type)) return false;
        if (scopeFilter.size > 0 && !scopeFilter.has(s.scope_type)) return false;
        if (dateFrom && s.date_submitted < dateFrom) return false;
        if (dateTo && s.date_submitted > dateTo) return false;
        if (!q) return true;
        const submitter = submitterNameById.get(s.submitted_by_contact_id) ?? "";
        return (
          s.subject.toLowerCase().includes(q) ||
          s.submission_id.toLowerCase().includes(q) ||
          s.scope_id.toLowerCase().includes(q) ||
          submitter.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.last_updated < b.last_updated ? 1 : -1));
  }, [
    all,
    search,
    statusFilter,
    typeFilter,
    scopeFilter,
    dateFrom,
    dateTo,
    submitterNameById,
  ]);

  const toggle = <T,>(set: Set<T>, val: T): Set<T> => {
    const next = new Set(set);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    return next;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by subject, ID, scope ID, or submitter..."
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">From</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-40"
            />
            <span className="text-xs text-muted-foreground">To</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-40"
            />
          </div>
        </div>

        <MultiChipRow
          label="Status"
          options={SUBMISSION_STATUSES}
          selected={statusFilter}
          onToggle={(v) => setStatusFilter((s) => toggle(s, v))}
          countFor={(v) => all.filter((s) => s.status === v).length}
        />

        <MultiChipRow
          label="Type"
          options={SUBMISSION_TYPES}
          selected={typeFilter}
          onToggle={(v) => setTypeFilter((s) => toggle(s, v))}
          countFor={(v) => all.filter((s) => s.submission_type === v).length}
        />

        <MultiChipRow
          label="Scope"
          options={SCOPES}
          selected={scopeFilter}
          onToggle={(v) => setScopeFilter((s) => toggle(s, v))}
          countFor={(v) => all.filter((s) => s.scope_type === v).length}
        />
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px]">Submission</TableHead>
              <TableHead className="w-[170px]">Type</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead className="w-[160px]">Scope</TableHead>
              <TableHead className="w-[170px]">Submitted by</TableHead>
              <TableHead className="w-[120px]">Submitted</TableHead>
              <TableHead className="w-[120px]">Updated</TableHead>
              <TableHead className="w-[160px]">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-24 text-center text-muted-foreground"
                >
                  No submissions match your filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s) => {
                const ScopeIcon = SCOPE_ICONS[s.scope_type];
                return (
                  <TableRow
                    key={s.submission_id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/submissions/${s.submission_id}`)}
                  >
                    <TableCell className="font-mono text-xs tabular-nums">
                      {s.submission_id}
                    </TableCell>
                    <TableCell className="text-sm">
                      {s.submission_type}
                    </TableCell>
                    <TableCell>{s.subject}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <ScopeIcon className="size-3.5 text-muted-foreground" />
                        <span className="tabular-nums">{s.scope_id}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {submitterNameById.get(s.submitted_by_contact_id) ??
                        s.submitted_by_contact_id}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground tabular-nums">
                      {formatDate(s.date_submitted)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground tabular-nums">
                      {formatDate(s.last_updated)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={submissionStatusVariant(s.status)}>
                        {s.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {all.length} submissions, sorted by most
        recently updated.
      </p>
    </div>
  );
}

function MultiChipRow<T extends string>({
  label,
  options,
  selected,
  onToggle,
  countFor,
}: {
  label: string;
  options: ReadonlyArray<T>;
  selected: Set<T>;
  onToggle: (val: T) => void;
  countFor: (v: T) => number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-xs text-muted-foreground">{label}</span>
      {options.map((opt) => {
        const active = selected.has(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background text-muted-foreground hover:bg-accent",
            )}
          >
            {opt} <span className="tabular-nums">{countFor(opt)}</span>
          </button>
        );
      })}
    </div>
  );
}
