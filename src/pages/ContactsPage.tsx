import { ContactsListTable } from "@/components/contacts/ContactsListTable";

export function ContactsPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Contacts</h1>
        <p className="text-sm text-muted-foreground">
          People associated with the entities in your group. Operational roles
          come from the employing entity; compliance designations are
          NBIR-defined.
        </p>
      </header>
      <ContactsListTable />
    </div>
  );
}
