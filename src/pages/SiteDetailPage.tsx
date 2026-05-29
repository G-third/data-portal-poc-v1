import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";

import { CompanyContactsTable } from "@/components/companies/CompanyContactsTable";
import { AtSiteSummary } from "@/components/sites/AtSiteSummary";
import { SiteInformationAccordion } from "@/components/sites/SiteInformationAccordion";
import { SiteSubmissionsTable } from "@/components/sites/SiteSubmissionsTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { findAccountById, findSiteById } from "@/lib/data";
import type { AccreditedCompany } from "@/types";

/**
 * Site detail page. Same vertical shape as Company detail:
 *   - back link
 *   - header (badge + breadcrumb pill + site name)
 *   - SiteInformationAccordion (collapsed)
 *   - AtSiteSummary (3 derived cards)
 *   - Tabs: Submissions, Contacts
 */
export function SiteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const site = id ? findSiteById(id) : undefined;

  if (!site) return <NotFound id={id} />;

  const parent = findAccountById(site.parent_acco_id);
  const parentAcco =
    parent?.recordType === "ACCO" ? (parent as AccreditedCompany) : null;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/sites">
          <ArrowLeft />
          Back to sites
        </Link>
      </Button>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Site</Badge>
          <span className="text-xs text-muted-foreground tabular-nums">
            {site.brch_id}
          </span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{site.name}</h1>
        {parentAcco && (
          <div className="inline-flex items-center gap-1 rounded-md border bg-muted/30 px-2.5 py-1 text-xs">
            <Link
              to={`/companies/${parentAcco.acco_id}`}
              className="font-medium hover:underline"
            >
              {parentAcco.name}
            </Link>
            <ChevronRight className="size-3 text-muted-foreground" />
            <span>{site.name}</span>
            <span className="text-muted-foreground">
              · {site.address.suburb}, {site.address.state}
            </span>
          </div>
        )}
      </header>

      <SiteInformationAccordion site={site} />
      <AtSiteSummary site={site} />

      <Tabs defaultValue="submissions">
        <TabsList>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
        </TabsList>
        <TabsContent value="submissions">
          <SiteSubmissionsTable brchId={site.brch_id} />
        </TabsContent>
        <TabsContent value="contacts">
          <CompanyContactsTable accountId={site.brch_id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function NotFound({ id }: { id: string | undefined }) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/sites">
          <ArrowLeft />
          Back to sites
        </Link>
      </Button>
      <h1 className="text-xl font-semibold tracking-tight">Site not found</h1>
      <p className="text-sm text-muted-foreground">
        No site matches the id <code className="font-mono">{id}</code>.
      </p>
    </div>
  );
}
