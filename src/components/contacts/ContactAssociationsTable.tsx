import { Link } from "react-router-dom";
import { Building2, MapPin, Network, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  findAccountById,
  findSiteById,
  listRelationsForContact,
} from "@/lib/data";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AccountContactRelation } from "@/types";

/**
 * Inner tab on the Contact detail page: Associations.
 * One row per (contact, entity) tuple. Ended relations stay visible, greyed,
 * so the audit trail is always in front of the user (locked behaviour).
 */
export function ContactAssociationsTable({
  contactId,
}: {
  contactId: string;
}) {
  const relations = listRelationsForContact(contactId);

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[120px]">Entity type</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Operational role</TableHead>
            <TableHead>Compliance designations</TableHead>
            <TableHead className="w-[60px]" />
            <TableHead className="w-[120px]">Start</TableHead>
            <TableHead className="w-[120px]">End</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {relations.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="h-20 text-center text-muted-foreground"
              >
                No associations.
              </TableCell>
            </TableRow>
          ) : (
            relations.map((r) => <RelationRow key={r.account_id} relation={r} />)
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function RelationRow({ relation }: { relation: AccountContactRelation }) {
  const { entityKind, entityName, href } = resolveEntity(relation.account_id);
  const ended = relation.end_date !== null;
  const Icon = ENTITY_ICONS[entityKind];

  return (
    <TableRow className={cn(ended && "text-muted-foreground")}>
      <TableCell>
        <span className="inline-flex items-center gap-1.5 text-xs">
          <Icon className="size-3.5 text-muted-foreground" />
          {entityKind}
        </span>
      </TableCell>
      <TableCell>
        <div className="flex flex-col">
          {href ? (
            <Link to={href} className="font-medium hover:underline">
              {entityName ?? "(unknown)"}
            </Link>
          ) : (
            <span className="font-medium">{entityName ?? "(unknown)"}</span>
          )}
          <span className="text-xs text-muted-foreground tabular-nums">
            {relation.account_id}
          </span>
        </div>
      </TableCell>
      <TableCell className="text-sm">{relation.operational_role}</TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {relation.compliance_designations.length === 0 ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            relation.compliance_designations.map((d) => (
              <Badge
                key={d}
                variant={d === "Primary contact" ? "info" : "secondary"}
                className="text-xs"
              >
                {d}
              </Badge>
            ))
          )}
        </div>
      </TableCell>
      <TableCell>
        {relation.is_primary_employer && (
          <Star
            className="size-3.5 fill-current text-muted-foreground"
            aria-label="Primary employer"
          />
        )}
      </TableCell>
      <TableCell className="text-sm tabular-nums">
        {formatDate(relation.start_date)}
      </TableCell>
      <TableCell
        className={cn(
          "text-sm tabular-nums",
          ended ? "text-muted-foreground" : "text-muted-foreground/50",
        )}
      >
        {relation.end_date ? formatDate(relation.end_date) : "Active"}
      </TableCell>
    </TableRow>
  );
}

const ENTITY_ICONS: Record<EntityKind, React.ComponentType<{ className?: string }>> = {
  PCOM: Network,
  ACCO: Building2,
  AFCO: Building2,
  Site: MapPin,
  Unknown: Network,
};

type EntityKind = "PCOM" | "ACCO" | "AFCO" | "Site" | "Unknown";

function resolveEntity(accountId: string): {
  entityKind: EntityKind;
  entityName: string | undefined;
  href: string | undefined;
} {
  const account = findAccountById(accountId);
  if (account) {
    if (account.recordType === "PCOM") {
      return { entityKind: "PCOM", entityName: account.name, href: undefined };
    }
    if (account.recordType === "ACCO") {
      return {
        entityKind: "ACCO",
        entityName: account.name,
        href: `/companies/${account.acco_id}`,
      };
    }
    return {
      entityKind: "AFCO",
      entityName: account.name,
      href: `/companies/${account.afco_id}`,
    };
  }
  const site = findSiteById(accountId);
  if (site) {
    return {
      entityKind: "Site",
      entityName: site.name,
      href: `/sites/${site.brch_id}`,
    };
  }
  return { entityKind: "Unknown", entityName: undefined, href: undefined };
}
