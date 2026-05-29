import { SitesListTable } from "@/components/sites/SitesListTable";

export function SitesPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Sites</h1>
        <p className="text-sm text-muted-foreground">
          Physical locations of the accredited operating companies in your
          group. Compliance status is inherited from the parent company.
        </p>
      </header>
      <SitesListTable />
    </div>
  );
}
