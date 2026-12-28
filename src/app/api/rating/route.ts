import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { accessorials, readRatingInput } from "@/lib/rating/types";
import { shipmentRatingInput } from "@/lib/rating/shipment-input";
import { hasConfiguredRatingCarriers, getLtlRates, signRate } from "@/lib/rating/engine";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" ||
      user.staffPermissions.some(p => !p.enabled && (p.key === "VIEW_BUY_RATES" || p.key === "MANAGE_QUOTES")))
    return NextResponse.json({ error: "Rating access denied." }, { status: 403 });
  if (request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  try {
    const form=await request.formData();
    const shipmentId=form.get("shipmentId");
    let parsed:ReturnType<typeof readRatingInput>;
    if(shipmentId!==null){
      if(typeof shipmentId!=="string"||!shipmentId||shipmentId.length>100)return NextResponse.json({error:"Invalid shipment."},{status:400});
      const shipment=await prisma.shipment.findUnique({where:{id:shipmentId},include:{quote:{select:{carrierRateDetails:true}}}});
      if(!shipment||shipment.status==="CANCELLED")return NextResponse.json({error:"Shipment is unavailable for rating."},{status:404});
      if(!hasConfiguredRatingCarriers())return NextResponse.json({rates:[],errors:["No carrier rating integrations are configured."]},{headers:{"Cache-Control":"no-store"}});
      const input=shipmentRatingInput(shipment);
      if("error" in input)return NextResponse.json({error:input.error},{status:400});
      parsed=input.parsed;
    }else {
      if(form.has("shipmentAccessorialsPresent")&&form.getAll("accessorial").some(key=>typeof key!=="string"||!Object.hasOwn(accessorials,key)))return NextResponse.json({error:"One or more selected accessorials are not supported by the current rating adapter. Use manual quoting."},{status:400});
      parsed=readRatingInput(form);
    }
    if (!parsed.success) return NextResponse.json({ error: "Enter a customer, US origin and destination, pickup date, pallet count, total weight, all three per-pallet dimensions and freight class." }, { status: 400 });
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const part = (name: string) => parts.find(p => p.type === name)?.value;
    const today = [part("year"), part("month"), part("day")].join("-");
    if (parsed.data.pickupDate < today) return NextResponse.json({ error: "Pickup date cannot be in the past." }, { status: 400 });
    const result = await getLtlRates(parsed.data);
    return NextResponse.json({ rates: result.rates.map(rate => ({ ...rate, token: signRate(parsed.data, rate, session.user.id) })), errors: result.errors }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Rating request failed. Check server configuration and try again." }, { status: 500 });
  }
}
