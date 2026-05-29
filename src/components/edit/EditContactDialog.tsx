import { useState } from "react";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Contact } from "@/types";

export function EditContactDialog({ contact }: { contact: Contact }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil />
          Edit contact
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit contact</DialogTitle>
          <DialogDescription>
            Update {contact.firstName} {contact.lastName}'s details. Saving
            does not yet persist anywhere in the prototype.
          </DialogDescription>
        </DialogHeader>
        <ContactForm contact={contact} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ContactForm({
  contact,
  onClose,
}: {
  contact: Contact;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(contact.title ?? "");
  const [firstName, setFirstName] = useState(contact.firstName);
  const [lastName, setLastName] = useState(contact.lastName);
  const [preferredName, setPreferredName] = useState(contact.preferredName ?? "");
  const [nameEffectiveDate, setNameEffectiveDate] = useState(
    contact.nameEffectiveDate ?? "",
  );
  const [dateOfBirth, setDateOfBirth] = useState(contact.dateOfBirth ?? "");
  const [email, setEmail] = useState(contact.email ?? "");
  const [phone, setPhone] = useState(contact.primary_phone ?? "");
  const [portalEmail, setPortalEmail] = useState(
    contact.portalUserNotificationEmail ?? "",
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Title" htmlFor="title">
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Mr. / Ms. / Dr."
          />
        </Field>
        <Field label="Preferred name" htmlFor="preferredName">
          <Input
            id="preferredName"
            value={preferredName}
            onChange={(e) => setPreferredName(e.target.value)}
          />
        </Field>
        <Field label="First name" htmlFor="firstName">
          <Input
            id="firstName"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </Field>
        <Field label="Last name" htmlFor="lastName">
          <Input
            id="lastName"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </Field>
        <Field label="Name effective from" htmlFor="nameEffectiveDate">
          <Input
            id="nameEffectiveDate"
            type="date"
            value={nameEffectiveDate}
            onChange={(e) => setNameEffectiveDate(e.target.value)}
          />
        </Field>
        <Field label="Date of birth" htmlFor="dateOfBirth">
          <Input
            id="dateOfBirth"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Primary phone" htmlFor="phone">
          <Input
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <Field label="Portal notification email" htmlFor="portalEmail">
          <Input
            id="portalEmail"
            type="email"
            value={portalEmail}
            onChange={(e) => setPortalEmail(e.target.value)}
          />
        </Field>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Save changes</Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
