import { z } from "zod";

export const accessorials = {
  liftgatePickup: "Liftgate pickup",
  liftgateDelivery: "Liftgate delivery",
  insidePickup: "Inside pickup",
  insideDelivery: "Inside delivery",
  residentialPickup: "Residential pickup",
  residentialDelivery: "Residential delivery",
  arrivalNotification: "Arrival notification",
  freezeProtection: "Freeze protection",
  hazmat: "Hazardous materials",
} as const;
export type Accessorial = keyof typeof accessorials;

const positive = z.coerce.number().finite().positive().max(1000000);
const location = z.object({
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().toUpperCase().length(2),
  zip: z.string().trim().regex(/^\d{5}$/),
  country: z.literal("US"),
  name: z.string().trim().max(150),
  address: z.string().trim().max(250),
});
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Invalid pickup date");

export const ratingInputSchema = z.object({
  customerId: z.string().min(1).max(100),
  serviceType: z.literal("LTL"),
  origin: location,
  destination: location,
  pickupDate: date,
  pallets: positive.int().max(100),
  weightLbs: positive,
  lengthIn: positive,
  widthIn: positive,
  heightIn: positive,
  freightClass: z.enum(["50","55","60","65","70","77.5","85","92.5","100","110","125","150","175","200","250","300","400","500"]),
  description: z.string().trim().max(250),
  nmfc: z.string().trim().max(50),
  accessorials: z.array(z.enum(Object.keys(accessorials) as [Accessorial, ...Accessorial[]])).max(9),
});
export type RatingInput = z.infer<typeof ratingInputSchema>;

export function readRatingInput(form: FormData) {
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const place = (prefix: string) => ({
    city: get(prefix + "City"), state: get(prefix + "State"), zip: get(prefix + "Zip"),
    country: get(prefix + "Country"), name: get(prefix + "Name"),
    address: [get(prefix + "Address"), get(prefix + "Address2")].filter(Boolean).join(" "),
  });
  return ratingInputSchema.safeParse({
    customerId: get("customerId"), serviceType: get("serviceType"),
    origin: place("origin"), destination: place("destination"),
    pickupDate: get("ratingPickupDate"), pallets: get("pallets"),
    weightLbs: get("weightLbs"), lengthIn: get("lengthIn"), widthIn: get("widthIn"), heightIn: get("heightIn"),
    freightClass: get("freightClass"), description: get("description"), nmfc: get("nmfc"),
    accessorials: form.has("shipmentAccessorialsPresent") ? Object.keys(accessorials).filter(key=>form.getAll("accessorial").includes(key)) : Object.keys(accessorials).filter(key => form.has("rating_" + key)),
  });
}

export const rateSchema = z.object({
  carrier: z.string(), scac: z.string(), service: z.string(),
  quoteNumber: z.string(), buyRate: z.string().regex(/^\d+\.\d{2}$/),
  transit: z.string(), deliveryDate: z.string(), deliveryTime: z.string(),
  expirationDate: z.string(), currency: z.literal("USD"),
  charges: z.array(z.object({ code: z.string(), description: z.string(), amount: z.string() })),
  notes: z.array(z.string()),
});
export type CarrierRate = z.infer<typeof rateSchema>;
export const savedRatingSchema = z.object({ input: ratingInputSchema, rate: rateSchema });
export type SavedRating = z.infer<typeof savedRatingSchema>;
export type RatedOption = CarrierRate & { token: string };
export type RatingResponse = { rates: RatedOption[]; errors: string[] };

export const ratingFieldNames = new Set([
  "customerId","serviceType","originName","originAddress","originAddress2","originCity","originState","originZip","originCountry",
  "destinationName","destinationAddress","destinationAddress2","destinationCity","destinationState","destinationZip","destinationCountry",
  "ratingPickupDate","pallets","pieces","pieceType","weightLbs","lengthIn","widthIn","heightIn","freightClass","description","nmfc",
  ...Object.keys(accessorials).map(key => "rating_" + key),
]);
