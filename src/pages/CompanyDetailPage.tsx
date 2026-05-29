import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { AccountInformationAccordion } from "@/components/companies/AccountInformationAccordion";
import { AtCompanySummary } from "@/components/companies/AtCompanySummary";
import { CompanyAffiliatedPartnersTable } from "@/components/companies/CompanyAffiliatedPartnersTable";
import { CompanyContactsTable } from "@/components/companies/CompanyContactsTable";
import { CompanySitesTable } from "@/components/companies/CompanySitesTable";
import { ContractsWithUsPanel } from "@/components/companies/ContractsWithUsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { findAccountById, findAccountByName } from "@/lib/data";

/**
 * Company detail page.
 *
 *   - ACCO view: information accordion + at-this-company summary + tabbed
 *     inner content (Sites, Affiliated Partners, Contacts).
 *   - AFCO view: information accordion + Contracts-with-us panel + Contacts
 *     tab only.
 *
 * The page reads :id from the URL and resolves to either an ACCO or AFCO. If
 * the same real-world company is both (Type A+B), the URL determines which
 * face you see.
 */
export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const account = id ? findAccountById(id) : undefined;

  if (!account || (account.recordType !== "ACCO" && account.recordType !== "AFCO")) {
    return <NotFound id={id} />;
  }

  const isACCO = account.recordType === "ACCO";

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/companies">
          <ArrowLeft />
          Back to companies
        </Link>
      </Button>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isACCO ? "info" : "secondary"}>
            {isACCO ? "Accredited" : "Affiliated"}
          </Badge>
          {isACCO && isAlsoAffiliated(account.name) && (
            <Badge variant="secondary">Also affiliated</Badge>
          )}
          <span className="text-xs text-muted-foreground tabular-nums">
            {isACCO ? account.acco_id : account.afco_id}
          </span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{account.name}</h1>
      </header>

      <AccountInformationAccordion account={account} />

      {isACCO ? <AtCompanySummary acco={account} /> : (
        <ContractsWithUsPanel afcoId={account.afco_id} />
      )}

      {isACCO ? (
        <Tabs defaultValue="sites">
          <TabsList>
            <TabsTrigger value="sites">Sites</TabsTrigger>
            <TabsTrigger value="affiliated">Affiliated partners</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
          </TabsList>
          <TabsContent value="sites">
            <CompanySitesTable acco={account} />
          </TabsContent>
          <TabsContent value="affiliated">
            <CompanyAffiliatedPartnersTable acco={account} />
          </TabsContent>
          <TabsContent value="contacts">
            <CompanyContactsTable accountId={account.acco_id} />
          </TabsContent>
        </Tabs>
      ) : (
        <Tabs defaultValue="contacts">
          <TabsList>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
          </TabsList>
          <TabsContent value="contacts">
            <CompanyContactsTable accountId={account.afco_id} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

/**
 * True if a company by this name also appears with the opposite Type
 * somewhere in the dataset. Used to surface the "Also Affiliated" badge on
 * an ACCO whose real-world identity also turns up as an AFCO.
 */
function isAlsoAffiliated(name: string): boolean {
  const other = findAccountByName(name, "AFCO");
  return other !== undefined;
}

function NotFound({ id }: { id: string | undefined }) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/companies">
          <ArrowLeft />
          Back to companies
        </Link>
      </Button>
      <h1 className="text-xl font-semibold tracking-tight">Company not found</h1>
      <p className="text-sm text-muted-foreground">
        No account matches the id <code className="font-mono">{id}</code>.
      </p>
    </div>
  );
}
