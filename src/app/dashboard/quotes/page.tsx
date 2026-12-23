import { redirect } from "next/navigation";
export default async function QuotesPage() {
  redirect("/dashboard/shipments");
}
