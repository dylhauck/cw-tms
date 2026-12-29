export type StopKind = "origin" | "destination";
export type StopAddress = {
  name: string | null; address: string | null; address2: string | null;
  city: string | null; state: string | null; zip: string | null; country: string | null;
};

export function normalizeCountry(country: string | null | undefined) {
  const value = country?.trim().toUpperCase() || "";
  return value === "USA" || value === "UNITED STATES" ? "US" : value;
}

export function formatStopAddress(stop: StopAddress) {
  const country = normalizeCountry(stop.country);
  const place = [stop.city, stop.state, stop.zip, country === "US" ? "USA" : country].filter(Boolean).join(" ");
  return [stop.name, stop.address, stop.address2, place].filter(Boolean).join("\n");
}

export function stopMapAddress(stop: StopAddress) {
  if (!stop.address && !stop.city && !stop.zip) return "";
  return [stop.address, stop.address2, stop.city, stop.state, stop.zip, normalizeCountry(stop.country)].filter(Boolean).join(", ");
}

export function stopMapUrl(stop: StopAddress) {
  const query=stopMapAddress(stop);
  if(!query)return "";
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
}

export function readStopAddress(form: FormData): StopAddress {
  const read = (key: string, max: number) => {
    const raw = form.get(key);
    if (typeof raw !== "string" || raw.trim().length > max) throw new Error("Invalid address field.");
    return raw.trim() || null;
  };
  const country = normalizeCountry(read("country", 80));
  if (country && !/^[A-Z]{2}$/.test(country)) throw new Error("Select a valid country.");
  const state = read("state", 100);
  return {
    name: read("name", 150), address: read("address", 250), address2: read("address2", 250),
    city: read("city", 100), state: country === "US" ? state?.toUpperCase() || null : state,
    zip: read("zip", 30), country: country || null,
  };
}

export function stopUpdateData(kind: StopKind, stop: StopAddress) {
  if (kind === "origin") return {
    originName: stop.name, originAddress: stop.address, originAddress2: stop.address2,
    originCity: stop.city, originState: stop.state, originZip: stop.zip, originCountry: stop.country,
  };
  if (kind === "destination") return {
    destinationName: stop.name, destinationAddress: stop.address, destinationAddress2: stop.address2,
    destinationCity: stop.city, destinationState: stop.state, destinationZip: stop.zip, destinationCountry: stop.country,
  };
  throw new Error("Invalid stop.");
}

type RecordStops = {
  originName: string | null; originAddress: string | null; originAddress2: string | null;
  originCity: string | null; originState: string | null; originZip: string | null; originCountry: string | null;
  destinationName: string | null; destinationAddress: string | null; destinationAddress2: string | null;
  destinationCity: string | null; destinationState: string | null; destinationZip: string | null; destinationCountry: string | null;
};
export function recordStop(record: RecordStops, kind: StopKind): StopAddress {
  if (kind === "origin") return {
    name: record.originName, address: record.originAddress, address2: record.originAddress2,
    city: record.originCity, state: record.originState, zip: record.originZip, country: record.originCountry,
  };
  if (kind === "destination") return {
    name: record.destinationName, address: record.destinationAddress, address2: record.destinationAddress2,
    city: record.destinationCity, state: record.destinationState, zip: record.destinationZip, country: record.destinationCountry,
  };
  throw new Error("Invalid stop.");
}
const comparable = (s: string | null | undefined) => (s || "").trim().replace(/\s+/g, " ").toUpperCase();
export function stopLaneChanged(before: StopAddress, after: StopAddress) {
  return ["city", "state", "zip"].some(key => comparable(before[key as "city" | "state" | "zip"]) !== comparable(after[key as "city" | "state" | "zip"])) ||
    normalizeCountry(before.country) !== normalizeCountry(after.country);
}

type RatedLocation = { name: string; address: string; city: string; state: string; zip: string; country: string };
export function stopMatchesRatedAddress(stop: StopAddress, rated: RatedLocation) {
  return !stopLaneChanged(stop, { ...rated, address2: null }) &&
    comparable([stop.address, stop.address2].filter(Boolean).join(" ")) === comparable(rated.address) &&
    comparable(stop.name) === comparable(rated.name);
}
