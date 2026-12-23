import { redirect } from "next/navigation";
export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect("/dashboard/shipments/" + encodeURIComponent(id));
}
