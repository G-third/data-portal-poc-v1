import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  ChevronRight,
  MapPin,
  Network,
  UserRound,
} from "lucide-react";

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
  findSiteById,
  listContactsForPcom,
  listRelationsForContact,
} from "@/lib/data";
import { cn } from "@/lib/utils";
import { COMPLIANCE_DESIGNATIONS, isDiscontinued } from "@/types";
import type {
  AccountContactRelation,
  ComplianceDesignation,
  Contact,
} from "@/types";

type ComplianceFilter = "all" | ComplianceDesignation;

const COMPLIANCE_FILTERS: ComplianceFilter[] = ["all", ...COMPLIANCE_DESIGNATIONS];

export function ContactsListTable() {
  const { pcom } = useCurrentPcom();
  const contactsForPcom = listContactsForPcom(pcom.pcom_id);
  const navigate = useNavigate();

  const [filter, setFilter] = useState("");
  const [compliance, setCompliance] = useState<ComplianceFilter>("all");
  const [includeDiscontinued, setIncludeDiscontinued] = useState(false);

  // Pre-compute the relations for every contact once.
  const relationsMap = useMemo(() => {
    const m = new Map<string, AccountContactRelation[]>();
    for (const c of contactsForPcom) {
      m.set(c.contact_id, listRelationsForContact(c.contact_id));
    }
    return m;
  }, [contactsForPcom]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return contactsForPcom.filter((c) => {
      if (!includeDiscontinued && isDiscontinued(c)) return false;

      if (compliance !== "all") {
        const rels = relationsMap.get(c.contact_id) ?? [];
        const hasDesignation = rels.some((r) =>
          r.compliance_designations.includes(compliance),
        );
        if (!hasDesignation) return false;
      }

      if (!q) return true;
      const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        c.contact_id.toLowerCase().includes(q) ||
        (c.email?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [contactsForPcom, filter, compliance, includeDiscontinued, relationsMap]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name, ID, or email..."
            className="max-w-sm"
          />
          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={includeDiscontinued}
              onChange={(e) => setIncludeDiscontinued(e.target.checked)}
              className="size-3.5"
            />
            Include discontinued
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Compliance</span>
          {COMPLIANCE_FILTERS.map((opt) => {
            const count =
              opt === "all"
                ? filtered.length
                : contactsForPcom.filter((c) => {
                    if (!includeDiscontinued && isDiscontinued(c)) return false;
                    const rels = relationsMap.get(c.contact_id) ?? [];
                    return rels.some((r) =>
                      r.compliance_designations.includes(opt),
                    );
                  }).length;
            const active = compliance === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setCompliance(opt)}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-input bg-background text-muted-foreground hover:bg-accent",
                )}
              >
                {opt === "all" ? "All" : opt}{" "}
                <span className="tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[110px]">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Position</TableHead>
              <TableHead>Operational roles</TableHead>
              <TableHead>Compliance</TableHead>
              <TableHead>Primary employer</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-24 text-center text-muted-foreground"
                >
                  No contacts match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <ContactRow
                  key={c.contact_id}
                  contact={c}
                  relations={relationsMap.get(c.contact_id) ?? []}
                  onOpen={() => navigate(`/contacts/${c.contact_id}`)}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {contactsForPcom.length} contacts.
      </p>
    </div>
  );
}

function ContactRow({
  contact,
  relations,
  onOpen,
}: {
  contact: Contact;
  relations: AccountContactRelation[];
  onOpen: () => void;
}) {
  const discontinued = isDiscontinued(contact);
  const primary = relations.find((r) => r.is_primary_employer);
  const primaryEntity = primary ? findAccountById(primary.account_id) : undefined;
  const primarySite =
    !primaryEntity && primary
      ? findSiteById(primary.account_id)
      : undefined;
  const primaryName = primaryEntity?.name ?? primarySite?.name;
  const primaryIcon = entityIcon(primary?.account_id);

  // Distinct operational roles across all relations.
  const operationalRoles = Array.from(
    new Set(relations.map((r) => r.operational_role).filter(Boolean)),
  );
  // Distinct compliance designations across all relations.
  const complianceDesignations = Array.from(
    new Set(relations.flatMap((r) => r.compliance_designations)),
  );

  return (
    <TableRow
      className={cn("cursor-pointer", discontinued && "text-muted-foreground")}
      onClick={onOpen}
    >
      <TableCell className="font-mono text-xs tabular-nums">
        {contact.contact_id}
      </TableCell>
      <TableCell className="font-medium">
        <div className="flex items-center gap-2">
          <span>
            {contact.firstName} {contact.lastName}
          </span>
          {discontinued && (
            <Badge variant="destructive" className="text-xs">
              Discontinued
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm">
        {primary?.operational_role ?? "—"}
      </TableCell>
      <TableCell>
        <ChipList items={operationalRoles} max={3} variant="secondary" />
      </TableCell>
      <TableCell>
        <ChipList
          items={complianceDesignations}
          max={3}
          variant="info"
          fallback="—"
        />
      </TableCell>
      <TableCell className="text-sm">
        {primaryName ? (
          <span className="inline-flex items-center gap-1">
            {primaryIcon}
            <span>{primaryName}</span>
          </span>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground tabular-nums">
        {contact.email ?? "—"}
      </TableCell>
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          aria-label="Open contact"
        >
          <ChevronRight />
        </Button>
      </TableCell>
    </TableRow>
  );
}

function ChipList({
  items,
  max,
  variant,
  fallback = "—",
}: {
  items: string[];
  max: number;
  variant: "secondary" | "info";
  fallback?: string;
}) {
  if (items.length === 0) {
    return <span className="text-xs text-muted-foreground">{fallback}</span>;
  }
  const shown = items.slice(0, max);
  const extra = items.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((it) => (
        <Badge key={it} variant={variant} className="text-xs">
          {it}
        </Badge>
      ))}
      {extra > 0 && (
        <Badge variant="outline" className="text-xs">
          +{extra}
        </Badge>
      )}
    </div>
  );
}

function entityIcon(accountId: string | undefined) {
  if (!accountId) return null;
  if (accountId.startsWith("PCOM")) {
    return <Network className="size-3.5 text-muted-foreground" />;
  }
  if (accountId.startsWith("ACCO") || accountId.startsWith("AFCO")) {
    return <Building2 className="size-3.5 text-muted-foreground" />;
  }
  if (accountId.startsWith("BRCH")) {
    return <MapPin className="size-3.5 text-muted-foreground" />;
  }
  return <UserRound className="size-3.5 text-muted-foreground" />;
}
