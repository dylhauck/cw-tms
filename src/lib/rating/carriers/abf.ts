import type { Accessorial, CarrierRate, RatingInput } from "../types";

const endpoint = "https://www.abfs.com/xml/aquotexml.asp";
const accessorialCodes: Record<Accessorial, string> = {
  liftgatePickup: "Acc_GRD_PU", liftgateDelivery: "Acc_GRD_DEL",
  insidePickup: "Acc_IPU", insideDelivery: "Acc_IDEL",
  residentialPickup: "Acc_RPU", residentialDelivery: "Acc_RDEL",
  arrivalNotification: "Acc_ARR", freezeProtection: "Acc_FRE", hazmat: "Acc_HAZ",
};

export function buildAbfRequest(input: RatingInput, config: {
  key: string; account?: string; appId?: string; company?: string; billingMode: "shipper" | "third-party";
  billingCity?: string; billingState?: string; billingZip?: string; billingAddress?: string;
}) {
  const [year, month, day] = input.pickupDate.split("-");
  const p = new URLSearchParams({
    DL: "2", ID: config.key,
    ShipCity: input.origin.city, ShipState: input.origin.state, ShipZip: input.origin.zip, ShipCountry: input.origin.country,
    ConsCity: input.destination.city, ConsState: input.destination.state, ConsZip: input.destination.zip, ConsCountry: input.destination.country,
    ShipMonth: month, ShipDay: day, ShipYear: year,
    UnitNo1: String(input.pallets), UnitType1: "PLT", Wgt1: String(input.weightLbs),
    Class1: Number(input.freightClass).toFixed(1), FrtLng1: String(input.lengthIn), FrtWdth1: String(input.widthIn),
    FrtHght1: String(input.heightIn), FrtLWHType: "IN", ClientTimeout: "15000",
  });
  if (input.origin.name) p.set("ShipName", input.origin.name);
  if (input.origin.address) p.set("ShipAddr", input.origin.address);
  if (input.destination.name) p.set("ConsName", input.destination.name);
  if (input.destination.address) p.set("ConsAddr", input.destination.address);
  if (input.description) p.set("Desc1", input.description);
  const nmfc = /^(\d+)(?:[-.](\d+))?$/.exec(input.nmfc);
  if (nmfc) {
    p.set("NMFCItem1", nmfc[1]);
    if (nmfc[2]) p.set("NMFCSub1", nmfc[2]);
  }
  if (config.appId) p.set("APP_ID", config.appId);
  if (config.billingMode === "third-party") {
    if (!config.account) throw new Error("ABF third-party billing account is not configured.");
    p.set("TPBAff", "Y"); p.set("TPBPay", "Y"); p.set("TPBAcct", config.account);
    p.set("TPBName", config.company?.trim() || "CW Worldwide");
    const city = config.billingCity?.trim() || "";
    const state = config.billingState?.trim().toUpperCase() || "";
    const zip = config.billingZip?.trim() || "";
    if ((zip && !/^\d{5}$/.test(zip)) || (state && !/^[A-Z]{2}$/.test(state)) ||
        (!zip && !(city && state))) {
      throw new Error("Configure ABF_BILLING_ZIP (5 digits) or both ABF_BILLING_CITY and ABF_BILLING_STATE for the third-party account.");
    }
    p.set("TPBCountry", "US");
    if (zip) p.set("TPBZip", zip);
    if (city && state) {
      p.set("TPBCity", city);
      p.set("TPBState", state);
    }
    if (config.billingAddress?.trim()) p.set("TPBAddr", config.billingAddress.trim());
  } else {
    p.set("ShipAff", "Y");
    if (config.account) { p.set("ShipPay", "Y"); p.set("ShipAcct", config.account); }
  }
  for (const key of input.accessorials) p.set(accessorialCodes[key], "Y");
  return p;
}

// Narrow, non-expanding parser for the documented ABF XML envelope.
// No DTDs, external entities, HTML pages or unbounded responses are accepted.
function decode(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, entity: string) => {
    const named: Record<string,string> = {amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
    if (entity in named) return named[entity];
    const n = entity.startsWith("#x") ? parseInt(entity.slice(2),16) : Number(entity.slice(1));
    return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  }).trim();
}
function field(xml: string, tag: string) {
  const match = new RegExp("<" + tag + "(?:\\s[^>]*)?>([^<]*)</" + tag + "\\s*>", "i").exec(xml);
  return match ? decode(match[1]) : "";
}
function section(xml: string, tag: string) {
  return new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + "\\s*>", "i").exec(xml)?.[1] || "";
}
function blocks(xml: string, tag: string) {
  return [...xml.matchAll(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + "\\s*>", "gi"))].map(m => m[1]);
}
function money(value: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value))) throw new Error("ABF returned an invalid rate.");
  return Number(value).toFixed(2);
}

export function parseAbfResponse(xml: string, sensitiveValues: (string | undefined)[] = []): CarrierRate[] {
  if (xml.length > 1000000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || !/^\s*(?:<\?xml[^?]*\?>\s*)?<ABF(?:\s[^>]*)?>[\s\S]*<\/ABF>\s*$/i.test(xml))
    throw new Error("ABF returned an unexpected response.");
  const root = section(xml, "ABF");
  const topLevel = root.replace(/<(SHIP|CONS|TPB)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  const errors = field(topLevel, "NUMERRORS");
  if (errors !== "0") {
    // Return only the documented error fields, not the raw XML or request.
    const messages = blocks(root, "ERROR").slice(0, 5).map(e => {
      const code = field(e, "ERRORCODE");
      let message = field(e, "ERRORMESSAGE");
      for (const value of sensitiveValues) {
        const secret = value?.trim();
        if (!secret) continue;
        for (const variant of new Set([secret, encodeURIComponent(secret)])) {
          message = message.replace(new RegExp(variant.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&"), "gi"), "[redacted]");
        }
      }
      message = message.replace(/[\r\n\t]+/g, " ").slice(0, 300);
      return (/^[a-z0-9_-]{1,20}$/i.test(code) ? "(code " + code + ") " : "") + message;
    }).map(m => m.trim()).filter(Boolean);
    throw new Error("ABF rejected the rate request" + (messages.length ? ": " + messages.join("; ") : ". Check freight, lane and billing configuration."));
  }
  const quoteNumber = field(root, "QUOTEID");
  if (!quoteNumber || quoteNumber.length > 100) throw new Error("ABF did not return a quote reference.");
  const currency = field(root, "CURRENCY");
  if (currency && currency !== "US" && currency !== "USD") throw new Error("ABF returned a non-USD rate.");
  const charges = [...section(root, "ITEMIZEDCHARGES").matchAll(/<ITEM\b((?:"[^"]*"|'[^']*'|[^"'<>])*)\/\s*>/gi)].map(m => {
    const attrs = Object.fromEntries([...m[1].matchAll(/(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a => [a[1], decode(a[2] ?? a[3])]));
    return { code: attrs.FOR || "", description: attrs.DESCRIPTION || "", amount: attrs.AMOUNT || "" };
  });
  const standard: CarrierRate = {
    carrier: "ABF Freight", scac: "ABFS", service: "Standard LTL", quoteNumber,
    buyRate: money(field(root, "CHARGE")), transit: field(root, "ADVERTISEDTRANSIT"),
    deliveryDate: field(root, "ADVERTISEDDUEDATE"), deliveryTime: "",
    expirationDate: field(root, "EXPIRATIONDATE"), currency: "USD",
    charges, notes: blocks(section(root, "NOTES"), "NOTE").map(decode).filter(Boolean),
  };
  const guarantees = blocks(section(root, "GUARANTEEDOPTIONS"), "OPTION").flatMap(option => {
    const time = field(option, "GUARANTEEDBYTIME"), deliveryDate = field(option, "GUARANTEEDDELDATE");
    const amount = field(option, "GUARANTEEDCHARGE");
    if (!time || !deliveryDate || !amount) return [];
    return [{ ...standard, service: "Guaranteed by " + (/^\d{4}$/.test(time) ? time.slice(0, 2) + ":" + time.slice(2) : time), deliveryDate, deliveryTime: time,
      buyRate: money(amount), charges: [], notes: ["Guaranteed service requires the carrier quote reference and delivery commitment on the BOL."] }];
  });
  return [standard, ...guarantees];
}

export async function rateAbf(input: RatingInput): Promise<CarrierRate[]> {
  const key = process.env.ABF_API_KEY?.trim();
  if (!key) throw new Error("ABF rating is not configured. Set ABF_API_KEY on the server.");
  const billingMode = process.env.ABF_BILLING_MODE;
  if (billingMode !== "shipper" && billingMode !== "third-party")
    throw new Error("Set ABF_BILLING_MODE to the billing arrangement confirmed by ABF.");
  const body = buildAbfRequest(input, { key, billingMode, account: process.env.ABF_ACCOUNT_NUMBER,
    company: process.env.ABF_COMPANY_NAME, appId: process.env.ABF_APP_ID,
    billingCity: process.env.ABF_BILLING_CITY, billingState: process.env.ABF_BILLING_STATE,
    billingZip: process.env.ABF_BILLING_ZIP, billingAddress: process.env.ABF_BILLING_ADDRESS });
  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", body, cache: "no-store",
      redirect: "error", signal: AbortSignal.timeout(20000) });
  } catch { throw new Error("ABF connection failed or timed out. Try again."); }
  if (!response.ok) throw new Error("ABF rate service returned HTTP " + response.status + ".");
  return parseAbfResponse(await response.text(), [key, process.env.ABF_ACCOUNT_NUMBER, process.env.ABF_APP_ID]);
}
