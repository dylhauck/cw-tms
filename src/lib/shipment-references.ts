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
