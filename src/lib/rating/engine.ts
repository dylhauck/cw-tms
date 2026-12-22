import { createHmac, timingSafeEqual } from "node:crypto";
import { rateAbf } from "./carriers/abf";
import { savedRatingSchema, type RatingInput, type SavedRating, type CarrierRate } from "./types";

const adapters = [{ name: "ABF Freight", rate: rateAbf }];
export async function getLtlRates(input: RatingInput) {
  const settled = await Promise.allSettled(adapters.map(adapter => adapter.rate(input)));
  const rates: CarrierRate[] = [];
  const errors: string[] = [];
  settled.forEach((result, i) => {
    if (result.status === "fulfilled") rates.push(...result.value);
    else errors.push(adapters[i].name + ": " + (result.reason instanceof Error ? result.reason.message : "Rate unavailable."));
  });
  return { rates: rates.sort((a, b) => Number(a.buyRate) - Number(b.buyRate)), errors };
}

function signature(payload: string) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw new Error("Server authentication secret is not configured.");
  return createHmac("sha256", secret).update("cw-rating-v1:" + payload).digest();
}
export function signRate(input: RatingInput, rate: CarrierRate, userId: string) {
  const payload = Buffer.from(JSON.stringify({ input, rate, userId, expires: Date.now() + 30 * 60 * 1000 })).toString("base64url");
  return payload + "." + signature(payload).toString("base64url");
}
export function verifyRate(token: string, input: RatingInput, userId: string): SavedRating {
  if (token.length > 100000) throw new Error("Invalid rate selection.");
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined) throw new Error("Invalid rate selection.");
  const expected = signature(payload), actual = Buffer.from(mac, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) throw new Error("Invalid rate selection.");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  const saved = savedRatingSchema.parse(decoded);
  if (decoded.userId !== userId || typeof decoded.expires !== "number" || decoded.expires < Date.now() ||
      JSON.stringify(saved.input) !== JSON.stringify(input)) throw new Error("Rate expired or freight details changed. Request new rates.");
  return saved;
}
