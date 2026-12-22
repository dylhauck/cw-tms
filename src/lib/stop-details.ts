import type { StopKind } from "./stop-address";

export const stopDetailSections = {
  contact: [
    { suffix: "ContactName", label: "Contact Name", max: 150, type: "text" },
    { suffix: "ContactPhone", label: "Phone", max: 80, type: "tel" },
    { suffix: "ContactEmail", label: "Email", max: 254, type: "email" },
  ],
  internal: [{ suffix: "InternalNotes", label: "Internal Location Notes", max: 10000, type: "textarea" }],
  instructions: [{ suffix: "Instructions", label: "Instructions", max: 10000, type: "textarea" }],
} as const;
export type StopDetailSection = keyof typeof stopDetailSections;
export type StopDetailKey = `${StopKind}${(typeof stopDetailSections)[StopDetailSection][number]['suffix']}`;
export type StopDetails = Partial<Record<StopDetailKey, string | null>>;

export function stopDetailTitle(kind: StopKind, section: StopDetailSection) {
  if (section === "contact") return "Contact Information";
  if (section === "internal") return "Internal Location Notes";
  return kind === "origin" ? "Pickup Instructions" : "Delivery Instructions";
}

export function stopDetailFields(kind: StopKind, section: StopDetailSection) {
  if (kind !== "origin" && kind !== "destination") throw new Error("Invalid stop.");
  if (!Object.hasOwn(stopDetailSections, section)) throw new Error("Invalid section.");
  return stopDetailSections[section].map(field => ({ ...field, key: (kind + field.suffix) as StopDetailKey }));
}

export function readStopDetailSection(form: FormData, kind: StopKind, section: StopDetailSection): StopDetails {
  const result: StopDetails = {};
  for (const field of stopDetailFields(kind, section)) {
    const raw = form.get(field.key);
    // An omitted field is not a request to clear a stored value.
    if (raw === null) continue;
    if (typeof raw !== "string") throw new Error("Invalid location detail.");
    const value = raw.trim();
    if (value.length > field.max) throw new Error(field.label + " is too long.");
    if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("Invalid contact email.");
    result[field.key] = value || null;
  }
  return result;
}

export function readStopDetails(form: FormData): StopDetails {
  return Object.assign({}, ...(["origin","destination"] as const).flatMap(kind =>
    (Object.keys(stopDetailSections) as StopDetailSection[]).map(section => readStopDetailSection(form, kind, section))));
}

export function pickStopDetails(record: StopDetails): StopDetails {
  const result: StopDetails = {};
  for (const kind of ["origin","destination"] as const) {
    for (const section of Object.keys(stopDetailSections) as StopDetailSection[]) {
      for (const field of stopDetailFields(kind, section)) result[field.key] = record[field.key] ?? null;
    }
  }
  return result;
}


/** The notes box edits both note fields together, without modifying contacts or the other stop. */
export function readStopNotes(form: FormData, kind: StopKind): StopDetails {
  return {
    ...readStopDetailSection(form, kind, "internal"),
    ...readStopDetailSection(form, kind, "instructions"),
  };
}
