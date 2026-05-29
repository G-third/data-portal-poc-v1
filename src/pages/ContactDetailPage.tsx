import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { AtContactSummary } from "@/components/contacts/AtContactSummary";
import { ContactAssociationsTable } from "@/components/contacts/ContactAssociationsTable";
import { ContactSubmissionsTable } from "@/components/contacts/ContactSubmissionsTable";
import { PersonalInformationAccordion } from "@/components/contacts/PersonalInformationAccordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { findContactById } from "@/lib/data";
import { isDiscontinued } from "@/types";

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const contact = id ? findContactById(id) : undefined;

  if (!contact) return <NotFound id={id} />;

  const discontinued = isDiscontinued(contact);
  const fullName = `${contact.firstName} ${contact.lastName}`;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/contacts">
          <ArrowLeft />
          Back to contacts
        </Link>
      </Button>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Contact</Badge>
          {discontinued && <Badge variant="destructive">Discontinued</Badge>}
          <span className="text-xs text-muted-foreground tabular-nums">
            {contact.contact_id}
          </span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{fullName}</h1>
      </header>

      <PersonalInformationAccordion contact={contact} />
      <AtContactSummary contact={contact} />

      <Tabs defaultValue="associations">
        <TabsList>
          <TabsTrigger value="associations">Associations</TabsTrigger>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
        </TabsList>
        <TabsContent value="associations">
          <ContactAssociationsTable contactId={contact.contact_id} />
        </TabsContent>
        <TabsContent value="submissions">
          <ContactSubmissionsTable contactId={contact.contact_id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function NotFound({ id }: { id: string | undefined }) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/contacts">
          <ArrowLeft />
          Back to contacts
        </Link>
      </Button>
      <h1 className="text-xl font-semibold tracking-tight">Contact not found</h1>
      <p className="text-sm text-muted-foreground">
        No contact matches the id <code className="font-mono">{id}</code>.
      </p>
    </div>
  );
}
