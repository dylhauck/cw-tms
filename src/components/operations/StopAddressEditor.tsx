"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { countries } from "@/lib/countries";
import { normalizeCountry, type StopAddress } from "@/lib/stop-address";
import { Panel, StopCard, StopMapLink } from "./RecordView";
import { StopContactInformation } from "./StopDetailPanels";
import type { StopDetails } from "@/lib/stop-details";
import type { StopKind } from "@/lib/stop-address";

type Props = StopAddress & { title: string; kind: StopKind; details: StopDetails; saveAction?: (formData: FormData) => Promise<void> };

export default function StopAddressEditor({ title, kind, details, saveAction, ...stop }: Props) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggleEditing() {
    setError("");
    setEditing(value => !value);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saveAction || pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        await saveAction(data);
        setEditing(false);
      } catch {
        setError("Unable to save the address and contact information. Check the fields and try again.");
      }
    });
  }
  const pencil = saveAction ? <button type="button" className="cw-customer-edit cw-reference-pencil"
    aria-label={editing ? "Cancel editing " + title : "Edit " + title}
    title={editing ? "Cancel editing" : "Edit address"} aria-expanded={editing}
    onClick={toggleEditing} disabled={pending}><Pencil size={15} aria-hidden="true" /></button> : null;

  if (!editing || !saveAction) return <StopCard title={title} {...stop} action={pencil}><StopContactInformation kind={kind} details={details}/></StopCard>;
  const country = normalizeCountry(stop.country);
  return <Panel title={title} icon="stop" titleAside={<StopMapLink stop={stop} />} action={pencil}>
    <form className="cw-reference-inline-form" onSubmit={submit}>
      <fieldset disabled={pending}>
        <div className="cw-reference-inputs cw-stop-inputs">
          <label className="cw-stop-wide">Company Name<input name="name" maxLength={150} defaultValue={stop.name || ""} /></label>
          <label>Address<input name="address" maxLength={250} defaultValue={stop.address || ""} /></label>
          <label>Address 2<input name="address2" maxLength={250} defaultValue={stop.address2 || ""} /></label>
          <label>City<input name="city" maxLength={100} defaultValue={stop.city || ""} /></label>
          <label>State / Province<input name="state" maxLength={100} defaultValue={stop.state || ""} /></label>
          <label>ZIP / Postal Code<input name="zip" maxLength={30} defaultValue={stop.zip || ""} /></label>
          <label>Country<select name="country" defaultValue={country}>
            <option value="">Select country</option>
            {country && !countries.some(c => c.value === country) && <option value={country}>{country}</option>}
            {countries.map(c => <option key={c.value} value={c.value}>{c.value === "US" ? "USA" : c.label}</option>)}
          </select></label>
        </div>
        <StopContactInformation kind={kind} details={details} editing/>
        <p className="cw-muted cw-pricing-note">Address changes may affect mileage and carrier pricing.</p>
        {error && <p className="cw-alert" role="alert">{error}</p>}
        <div className="cw-reference-inline-actions">
          <button type="button" className="cw-secondary" onClick={toggleEditing}>Cancel</button>
          <button type="submit" className="cw-primary">{pending ? "Saving..." : "Save"}</button>
        </div>
      </fieldset>
    </form>
  </Panel>;
}
