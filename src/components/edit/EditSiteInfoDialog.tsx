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
import type { Site } from "@/types";

export function EditSiteInfoDialog({ site }: { site: Site }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil />
          Edit site info
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit site info</DialogTitle>
          <DialogDescription>
            Update {site.name}'s registration details. Saving does not yet
            persist anywhere in the prototype.
          </DialogDescription>
        </DialogHeader>
        <SiteInfoForm site={site} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SiteInfoForm({ site, onClose }: { site: Site; onClose: () => void }) {
  const [description, setDescription] = useState(site.description ?? "");
  const [accountType, setAccountType] = useState(site.account_type ?? "");
  const [assetTransferStatus, setAssetTransferStatus] = useState(
    site.asset_transfer_status ?? "",
  );
  const [operationalStatus, setOperationalStatus] = useState(
    site.operationalStatus,
  );
  const [businessContact, setBusinessContact] = useState(
    site.business_contact ?? "",
  );
  const [alternatePhone, setAlternatePhone] = useState(
    site.alternate_phone ?? "",
  );
  const [emergencyContact, setEmergencyContact] = useState(
    site.emergency_contact ?? "",
  );
  const [email, setEmail] = useState(site.email ?? "");
  const [website, setWebsite] = useState(site.website ?? "");
  const [street, setStreet] = useState(site.address.street);
  const [suburb, setSuburb] = useState(site.address.suburb);
  const [state, setState] = useState(site.address.state);
  const [postcode, setPostcode] = useState(site.address.postcode);
  const [country, setCountry] = useState(site.address.country);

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
        <Field label="Account type" htmlFor="accountType">
          <Input
            id="accountType"
            value={accountType}
            onChange={(e) => setAccountType(e.target.value)}
          />
        </Field>
        <Field label="Asset transfer status" htmlFor="assetTransferStatus">
          <Input
            id="assetTransferStatus"
            value={assetTransferStatus}
            onChange={(e) => setAssetTransferStatus(e.target.value)}
          />
        </Field>
        <Field label="Business contact" htmlFor="businessContact">
          <Input
            id="businessContact"
            value={businessContact}
            onChange={(e) => setBusinessContact(e.target.value)}
          />
        </Field>
        <Field label="Alternate phone" htmlFor="alternatePhone">
          <Input
            id="alternatePhone"
            value={alternatePhone}
            onChange={(e) => setAlternatePhone(e.target.value)}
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
          Site address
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
