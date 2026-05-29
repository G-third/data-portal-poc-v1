import { AccreditedCompaniesTable } from "@/components/companies/AccreditedCompaniesTable";
import { AffiliatedPartnersTable } from "@/components/companies/AffiliatedPartnersTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Companies list page.
 *
 *   - Two tabs: Accredited / Affiliated.
 *   - Each tab is a filterable table.
 *   - Click a row to open the detail page at /companies/:id.
 */
export function CompaniesPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Companies</h1>
        <p className="text-sm text-muted-foreground">
          Accredited operating companies and affiliated partners that work
          with them.
        </p>
      </header>

      <Tabs defaultValue="accredited">
        <TabsList>
          <TabsTrigger value="accredited">Accredited</TabsTrigger>
          <TabsTrigger value="affiliated">Affiliated</TabsTrigger>
        </TabsList>
        <TabsContent value="accredited">
          <AccreditedCompaniesTable />
        </TabsContent>
        <TabsContent value="affiliated">
          <AffiliatedPartnersTable />
        </TabsContent>
      </Tabs>
    </div>
  );
}
