/** Customer-wide notes are versioned in the existing customer activity metadata.
 * This keeps account defaults separate from shipment and invoice notes, without a schema change.
 */
export const customerNotesHistory = {
  where: { quoteId: null, shipmentId: null, metadata: { path: ["kind"], equals: "customer-notes" } },
  orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
  take: 1,
  select: { metadata: true },
};
export function storedCustomerNotes(logs: readonly { metadata: unknown }[]): string | null {
  const metadata = logs[0]?.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const record = metadata as Record<string, unknown>;
  return record.kind === "customer-notes" && typeof record.notes === "string" ? record.notes : null;
}
export function readCustomerNotes(form: FormData): string | undefined {
  const value = form.get("customerNotes");
  if (value === null) return undefined;
  if (typeof value !== "string" || value.trim().length > 10000) throw new Error("Customer notes must be text of at most 10,000 characters.");
  return value.trim();
}
export function customerNotesActivity(notes: string, userId: string) {
  return { action: "UPDATED" as const, message: "Updated customer notes.", userId, metadata: { kind: "customer-notes", notes } };
}
/** Offer an existing shipment note for review, rather than silently sharing it across the account. */
export function suggestedCustomerNotes(shipments: readonly { notes: string | null; updatedAt: Date }[]): string {
  return [...shipments].sort((a,b)=>b.updatedAt.getTime()-a.updatedAt.getTime()).find(shipment=>shipment.notes?.trim())?.notes?.trim() ?? "";
}
