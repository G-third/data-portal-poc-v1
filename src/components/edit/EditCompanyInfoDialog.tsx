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
import { Textarea } from "@/components/ui/textarea";
import { AUSTRALIAN_STATES, OPERATIONAL_STATUSES } from "@/types";
import type {
  AccreditedCompany,
  AffiliatedPartner,
  ParentCompany,
} from "@/types";

type Account = AccreditedCompany | AffiliatedPartner | ParentCompany;

/**
 * Edit company info dialog. Renders the registration block as an editable
 * form. Save is a no-op stub: the entity data lives in static JSON, so
 * changes are local to the dialog. Pressing Save closes the dialog.
 */
export function EditCompanyInfoDialog({ account }: { account: Account }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil />
          Edit company info
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit company info</DialogTitle>
          <DialogDescription>
            Update {account.name}'s registration details. Saving does not yet
            persist anywhere in the prototype.
          </DialogDescription>
        </DialogHeader>
        <CompanyInfoForm account={account} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CompanyInfoForm({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const [description, setDescription] = useState(account.description ?? "");
  const [abn, setAbn] = useState(account.abn ?? "");
  const [acn, setAcn] = useState(account.acn ?? "");
  const [businessContact, setBusinessContact] = useState(
    account.business_contact ?? "",
  );
  const [emergencyContact, setEmergencyContact] = useState(
    account.emergency_contact ?? "",
  );
  const [email, setEmail] = useState(account.email ?? "");
  const [website, setWebsite] = useState(account.website ?? "");
  const [operationalStatus, setOperationalStatus] = useState(
    account.operationalStatus,
  );
  const [street, setStreet] = useState(account.address?.street ?? "");
  const [suburb, setSuburb] = useState(account.address?.suburb ?? "");
  const [state, setState] = useState(account.address?.state ?? "NSW");
  const [postcode, setPostcode] = useState(account.address?.postcode ?? "");
  const [country, setCountry] = useState(account.address?.country ?? "Australia");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Operational status" htmlFor="operationalStatus">
          <SelectInput
            id="operationalStatus"
            value={operationalStatus}
            onChange={(v) => setOperationalStatus(v as typeof operationalStatus)}
            options={OPERATIONAL_STATUSES}
          />
        </Field>
        <Field label="ABN" htmlFor="abn">
          <Input id="abn" value={abn} onChange={(e) => setAbn(e.target.value)} />
        </Field>
        <Field label="ACN" htmlFor="acn">
          <Input id="acn" value={acn} onChange={(e) => setAcn(e.target.value)} />
        </Field>
        <Field label="Business contact" htmlFor="businessContact">
          <Input
            id="businessContact"
            value={businessContact}
            onChange={(e) => setBusinessContact(e.target.value)}
          />
        </Field>
        <Field label="Emergency contact" htmlFor="emergencyContact">
          <Input
            id="emergencyContact"
            value={emergencyContact}
            onChange={(e) => setEmergencyContact(e.target.value)}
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
        <Field label="Website" htmlFor="website">
          <Input
            id="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-md border border-border p-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">
          Registered address
        </legend>
        <Field label="Street" htmlFor="street">
          <Input
            id="street"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Suburb" htmlFor="suburb">
            <Input
              id="suburb"
              value={suburb}
              onChange={(e) => setSuburb(e.target.value)}
            />
          </Field>
          <Field label="State" htmlFor="state">
            <SelectInput
              id="state"
              value={state}
              onChange={(v) => setState(v as typeof state)}
              options={AUSTRALIAN_STATES}
            />
          </Field>
          <Field label="Postcode" htmlFor="postcode">
            <Input
              id="postcode"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
            />
          </Field>
          <Field label="Country" htmlFor="country">
            <Input
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </Field>
        </div>
      </fieldset>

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

function SelectInput<T extends string>({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<T>;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
