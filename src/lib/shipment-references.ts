const referenceKeys = ["shipperReference", "poNumber", "loadReleaseNumber"] as const;

export function readReference(form: FormData, key: string): string | null {
  const raw = form.get(key);
  if (raw === null) return null;
  if (typeof raw !== "string") throw new Error("Invalid reference value.");
  const value = raw.trim();
  if (value.length > 150) throw new Error("Reference numbers cannot exceed 150 characters.");
  return value || null;
}

export function readCustomerReferences(form: FormData) {
  return {
    shipperReference: readReference(form, referenceKeys[0]),
    poNumber: readReference(form, referenceKeys[1]),
    loadReleaseNumber: readReference(form, referenceKeys[2]),
  };
}


// Null means use the original API reference. An empty string is an explicit
// manual clearing; never mutate the original signed carrier rate data.
export function readCarrierReferenceOverrides(form: FormData) {
  const number = readReference(form, "carrierQuoteNumber");
  const expiration = readReference(form, "carrierQuoteExpiration");
  if (expiration) {
    const date = new Date(expiration + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiration) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== expiration) throw new Error("Enter a valid quote expiration date.");
  }
  return { carrierQuoteNumberOverride: number || "", carrierQuoteExpirationOverride: expiration || "" };
}

export function effectiveCarrierReference(override: string | null | undefined, original: string | null | undefined) {
  return override ?? original ?? "";
}


export function readLinehaulPickupReference(form: FormData) {
  return form.has("linehaulPickupNumber") ? { linehaulPickupNumber: readReference(form,"linehaulPickupNumber") } : {};
}

export function carrierDisplayName(record: { carrierNameOverride?: string | null; carrier?: { name: string } | null }) {
  return record.carrierNameOverride ?? record.carrier?.name ?? "";
}

type CarrierChoice = { id: string; name: string };
/** A manual name is not a new master carrier or a verified API identity. */
export function chooseCarrier(name: string, current: CarrierChoice | null, matches: CarrierChoice[]) {
  if (!name) return { carrierId: null, carrierNameOverride: "" };
  if (current && current.name.toLowerCase() === name.toLowerCase()) return { carrierId: current.id, carrierNameOverride: null };
  if (matches.length === 1) return { carrierId: matches[0].id, carrierNameOverride: null };
  return { carrierId: null, carrierNameOverride: name };
}

export function readDeclaredValue(form: FormData) {
 if (!form.has("declaredValue")) return {};
 const value = form.get("declaredValue");
 if (typeof value !== "string" || (value !== "" && !/^\d{1,10}(\.\d{1,2})?$/.test(value))) throw new Error("Enter a valid declared value.");
 return {declaredValue: value || null};
}
