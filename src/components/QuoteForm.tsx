"use client";

import { additionalReferenceFields, type AdditionalReferences } from "@/lib/shipment-references";

import { useMemo, useState, type ReactNode } from "react";
import {Users, MapPin, Package, ListChecks, CircleDollarSign, type LucideIcon} from "lucide-react";
import SavedCommodityPicker from "./operations/SavedCommodityPicker";
import FreightHazmatFields from "./operations/FreightHazmatFields";
import {catalogFreight,type CatalogCommodity,type CommodityHazmat} from "@/lib/commodity-hazmat";
import { countries } from "@/lib/countries";
import CustomerNotesPanel from "./operations/CustomerNotesPanel";
import StopDetailPanels, { StopContactInformation } from "./operations/StopDetailPanels";
import type { StopDetails } from "@/lib/stop-details";
import LtlRatingPanel from "./LtlRatingPanel";
import SavedLocationPicker from "./operations/SavedLocationPicker";
import {applyLocationHours,applyLocationNotes,locationAccessorialsForSide,locationAllowsSide,type LocationDefaults} from "@/lib/location-defaults";
import {shipmentAccessorialGroups,shipmentAccessorialCatalog,type ShipmentAccessorial} from "@/lib/shipment-accessorials";
import type {ScheduleDetails} from "@/lib/stop-schedule";
import { ratingFieldNames, type RatedOption, type SavedRating } from "@/lib/rating/types";

type CustomerUser = {
  id: string;
  firstName: string;
  lastName: string;
};

type CustomerLocation = LocationDefaults & {
  id: string;
  nickname: string | null;
  companyName: string | null;
  address: string;
  address2: string | null;
  city: string;
  state: string;
  zip: string;
  country: string;
  contactName?:string|null; contactPhone?:string|null; contactEmail?:string|null;
};

type Commodity = CatalogCommodity;

type Customer = {
  id: string;
  name: string;
  customerNotes?: string | null;
  users: CustomerUser[];
  locations: CustomerLocation[];
  commodities: Commodity[];
};

type StaffUser = {
  id: string;
  firstName: string;
  lastName: string;
};

const serviceTypes = [
  { value: "PARCEL", label: "Parcel" },
  { value: "LTL", label: "LTL" },
  { value: "FULL_TRUCKLOAD", label: "FTL" },
  { value: "INTERMODAL", label: "Intermodal" },
  { value: "CARTAGE", label: "Cartage" },
  { value: "AIR", label: "Air" },
  { value: "OCEAN", label: "Ocean" },
  { value: "EXPEDITED", label: "Expedited" },
  { value: "WAREHOUSING", label: "Warehousing" },
];

const pieceTypes = [
  "BAGS",
  "BASKETS",
  "BINS",
  "BOXES",
  "BUNDLES",
  "CANS",
  "CARTS",
  "CARTONS",
  "CASES",
  "CONTAINERS",
  "CRATES",
  "DRUMS",
  "GAYLORDS",
  "JERRYCANS",
  "LOOSE",
  "OTHER",
  "PACKAGES",
  "PAILS",
  "PALLETS",
  "PIECES",
  "ROLLS",
  "TOTES",
  "UNITS",
  "VEHICLES",
];

const freightClasses = [
  "500",
  "400",
  "300",
  "250",
  "200",
  "175",
  "150",
  "125",
  "110",
  "100",
  "92.5",
  "85",
  "77.5",
  "70",
  "65",
  "60",
  "55",
  "50",
];



function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replaceAll("_", " ");
}

type FreightState = {
  commodity: string;
  freightClass: string;
  nmfc: string;
  pieceType: string;
  pallets: string;
  weightLbs: string;
  lengthIn: string;
  widthIn: string;
  heightIn: string;
  cubicFeet: string;
  pcf: string;
};

function getDensityClass(pcf: number) {
  if (pcf < 1) return "500";
  if (pcf < 2) return "300";
  if (pcf < 4) return "250";
  if (pcf < 6) return "175";
  if (pcf < 8) return "125";
  if (pcf < 10) return "100";
  if (pcf < 12) return "92.5";
  if (pcf < 15) return "85";
  if (pcf < 22.5) return "70";
  if (pcf < 30) return "65";
  if (pcf < 35) return "60";
  if (pcf < 50) return "55";
  return "50";
}

function calculateDensity(nextFreight: FreightState) {
  const pallets = Number(nextFreight.pallets || 0);
  const weight = Number(nextFreight.weightLbs || 0);
  const length = Number(nextFreight.lengthIn || 0);
  const width = Number(nextFreight.widthIn || 0);
  const height = Number(nextFreight.heightIn || 0);

  if (!pallets || !weight || !length || !width || !height) {
    return {
      ...nextFreight,
      cubicFeet: "",
      pcf: "",
    };
  }

  const cubicFeet = (length * width * height * pallets) / 1728;
  const pcf = weight / cubicFeet;

  return {
    ...nextFreight,
    cubicFeet: cubicFeet.toFixed(2),
    pcf: pcf.toFixed(2),
    freightClass: getDensityClass(pcf),
  };
}

type QuoteFormQuote = {
  id: string;
  customerId: string;
  requestedById: string | null;
  assignedToId: string | null;
  serviceType: string;

  originName: string | null;
  originAddress: string | null;
  originAddress2: string | null;
  originCity: string | null;
  originState: string | null;
  originZip: string | null;
  originCountry: string | null;

  destinationName: string | null;
  destinationAddress: string | null;
  destinationAddress2: string | null;
  destinationCity: string | null;
  destinationState: string | null;
  destinationZip: string | null;
  destinationCountry: string | null;

  pieces: number | null;
  pallets: number | null;
  pieceType: string | null;

  weightLbs: string | null;
  lengthIn: string | null;
  widthIn: string | null;
  heightIn: string | null;

  freightClass: string | null;
  nmfc: string | null;
  description: string | null;

  buyRate: string | null;
  sellRate: string | null;
  savedRating?: SavedRating | null;
  stopDetails?: StopDetails;
  scheduleDetails?:ScheduleDetails;
  accessorials?:ShipmentAccessorial[];
  shipperReference?: string | null;
  poNumber?: string | null;
  loadReleaseNumber?: string | null;
  additionalReferences?:AdditionalReferences;

  hazmat?:CommodityHazmat|null;
  notes: string | null;
  miles: number | null;
};

function EntrySection({enabled,title,description,Icon,children,id}:{enabled:boolean;title:string;description:string;Icon:LucideIcon;children:ReactNode;id?:string}){
  if(!enabled)return <>{children}</>;
  return <section id={id} className="cw-command-section cw-entry-section"><header className="cw-command-section-heading"><div><h2><Icon size={19} aria-hidden="true"/>{title}</h2><p>{description}</p></div></header><div className="cw-entry-content">{children}</div></section>;
}

export default function QuoteForm({
  customers,
  staffUsers,
  action,
  quote,
  initialServiceType,
  workspace=false,
}: {
  customers: Customer[];
  staffUsers: StaffUser[];
  action: (formData: FormData) => void;
  quote?: QuoteFormQuote;
  initialServiceType?: string;
  workspace?: boolean;
}) {
  const [serviceType, setServiceType] = useState(quote?.serviceType || initialServiceType || "");
  const [buyRate, setBuyRate] = useState(quote?.buyRate || "");
  const [selectedRate, setSelectedRate] = useState<RatedOption | null>(null);
  const [ratingChanges, setRatingChanges] = useState(0);
  const [savedRating, setSavedRating] = useState(quote?.savedRating || null);
  function invalidateRating() {
    setRatingChanges(value => value + 1);
    if (selectedRate || savedRating) setBuyRate("");
    setSelectedRate(null);
    setSavedRating(null);
  }
  const [customerId, setCustomerId] = useState(quote?.customerId || "");
  const [miles, setMiles] = useState(quote?.miles ? String(quote.miles) : "");
  const [schedule,setSchedule]=useState<ScheduleDetails>(quote?.scheduleDetails??{});
  const [contacts,setContacts]=useState<StopDetails>(quote?.stopDetails??{});
  const [contactRevision,setContactRevision]=useState({origin:0,destination:0});
  const [defaults,setDefaults]=useState<{pickup:ShipmentAccessorial[];delivery:ShipmentAccessorial[]}>({pickup:[],delivery:[]});
  const [hazmat,setHazmat]=useState<CommodityHazmat|null>(quote?.hazmat??null);
  const [manual,setManual]=useState<Partial<Record<ShipmentAccessorial,boolean>>>(()=>Object.fromEntries((quote?.accessorials??quote?.savedRating?.input.accessorials??[]).filter(key=>key!=="hazmat"||!quote?.hazmat).map(key=>[key,true])));
  const selectedAccessorials=shipmentAccessorialGroups().flatMap(group=>group.keys).filter(key=>(key==="hazmat"&&!!hazmat)||(manual[key]??(defaults.pickup.includes(key)||defaults.delivery.includes(key))));
  function applyDefaults(location:CustomerLocation,kind:"origin"|"destination"){
    const side=kind==="origin"?"pickup":"delivery";
    setSchedule(old=>applyLocationHours(old,side,location));
    setDefaults(old=>({...old,[side]:locationAccessorialsForSide(location,side)}));
    setManual(old=>Object.fromEntries(Object.entries(old).filter(([key])=>shipmentAccessorialCatalog[key as ShipmentAccessorial].group!==side)));
    setContacts(old=>applyLocationNotes({...old,[kind+"ContactName"]:location.contactName??"",[kind+"ContactPhone"]:location.contactPhone??"",[kind+"ContactEmail"]:location.contactEmail??""},kind,location));
    setContactRevision(old=>({...old,[kind]:old[kind]+1}));
    invalidateRating();
  }

  const [origin, setOrigin] = useState({
  name: quote?.originName || "",
  address: quote?.originAddress || "",
  address2: quote?.originAddress2 || "",
  city: quote?.originCity || "",
  state: quote?.originState || "",
  zip: quote?.originZip || "",
  country: quote?.originCountry || "US",
});

  const [destination, setDestination] = useState({
  name: quote?.destinationName || "",
  address: quote?.destinationAddress || "",
  address2: quote?.destinationAddress2 || "",
  city: quote?.destinationCity || "",
  state: quote?.destinationState || "",
  zip: quote?.destinationZip || "",
  country: quote?.destinationCountry || "US",
});

  const [freight, setFreight] = useState<FreightState>(
  {
  ...calculateDensity({
    commodity: quote?.description || "",
    freightClass: quote?.freightClass || "",
    nmfc: quote?.nmfc || "",
    pieceType: quote?.pieceType || "",
    pallets: quote?.pallets ? String(quote.pallets) : "",
    weightLbs: quote?.weightLbs || "",
    lengthIn: quote?.lengthIn || "",
    widthIn: quote?.widthIn || "",
    heightIn: quote?.heightIn || "",
    cubicFeet: "",
    pcf: "",
  }),
  ...(quote?.freightClass ? { freightClass: quote.freightClass } : {}),
  }
);

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId),
    [customers, customerId]
  );

  async function lookupZip(zip: string, country: string) {
    if (country !== "US") return null;
    if (zip.trim().length !== 5) return null;

    const response = await fetch(`/api/zip/${zip.trim()}`);
    if (!response.ok) return null;

    return response.json() as Promise<{
      city: string;
      state: string;
      zip: string;
    }>;
  }

  async function calculateMiles({
    originZip,
    destinationZip,
    originCountry,
    destinationCountry,
  }: {
    originZip: string;
    destinationZip: string;
    originCountry: string;
    destinationCountry: string;
  }) {
    if (
      originCountry !== "US" ||
      destinationCountry !== "US" ||
      originZip.trim().length !== 5 ||
      destinationZip.trim().length !== 5
    ) {
      setMiles("");
      return;
    }

    const response = await fetch(
      `/api/miles?originZip=${originZip.trim()}&destinationZip=${destinationZip.trim()}&originCountry=${originCountry}&destinationCountry=${destinationCountry}`
    );

    if (!response.ok) {
      setMiles("");
      return;
    }

    const data = (await response.json()) as { miles: number };
    setMiles(String(data.miles));
  }

  async function handleOriginZipChange(zip: string) {
    setOrigin((current) => ({ ...current, zip }));

    const result = await lookupZip(zip, origin.country);

    if (result) {
      setOrigin((current) => ({
        ...current,
        city: result.city,
        state: result.state,
        zip: result.zip,
      }));
    }

    await calculateMiles({
      originZip: zip,
      destinationZip: destination.zip,
      originCountry: origin.country,
      destinationCountry: destination.country,
    });
  }

  async function handleDestinationZipChange(zip: string) {
    setDestination((current) => ({ ...current, zip }));

    const result = await lookupZip(zip, destination.country);

    if (result) {
      setDestination((current) => ({
        ...current,
        city: result.city,
        state: result.state,
        zip: result.zip,
      }));
    }

    await calculateMiles({
      originZip: origin.zip,
      destinationZip: zip,
      originCountry: origin.country,
      destinationCountry: destination.country,
    });
  }

  async function handleOriginCountryChange(country: string) {
    setOrigin((current) => ({ ...current, country }));

    await calculateMiles({
      originZip: origin.zip,
      destinationZip: destination.zip,
      originCountry: country,
      destinationCountry: destination.country,
    });
  }

  async function handleDestinationCountryChange(country: string) {
    setDestination((current) => ({ ...current, country }));

    await calculateMiles({
      originZip: origin.zip,
      destinationZip: destination.zip,
      originCountry: origin.country,
      destinationCountry: country,
    });
  }

  function applyCommodity(item:CatalogCommodity) {
    const {description,...values}=catalogFreight(item);
    setFreight(old=>({...calculateDensity({...old,...values,commodity:description}),...(values.freightClass?{freightClass:values.freightClass}:{})}));
    setHazmat(item.hazmat);
    invalidateRating();
  }
  function updateFreightField(field: keyof FreightState, value: string) {
    const nextFreight = {
      ...freight,
      [field]: value,
    };

    setFreight(["pallets", "weightLbs", "lengthIn", "widthIn", "heightIn"].includes(field) ? calculateDensity(nextFreight) : nextFreight);
  }

  function applyOrigin(locationId: string) {
    const location = selectedCustomer?.locations.find(
      (item) => item.id === locationId
    );

    if (!location || !locationAllowsSide(location.locationRole,"origin")) return;
    applyDefaults(location,"origin");

    setOrigin({
      name: location.companyName || location.nickname || "",
      address: location.address,
      address2: location.address2 || "",
      city: location.city,
      state: location.state,
      zip: location.zip,
      country: location.country || "US",
    });

    void calculateMiles({
      originZip: location.zip,
      destinationZip: destination.zip,
      originCountry: location.country || "US",
      destinationCountry: destination.country,
    });
  }

  function applyDestination(locationId: string) {
    const location = selectedCustomer?.locations.find(
      (item) => item.id === locationId
    );

    if (!location || !locationAllowsSide(location.locationRole,"destination")) return;
    applyDefaults(location,"destination");

    setDestination({
      name: location.companyName || location.nickname || "",
      address: location.address,
      address2: location.address2 || "",
      city: location.city,
      state: location.state,
      zip: location.zip,
      country: location.country || "US",
    });

    void calculateMiles({
      originZip: origin.zip,
      destinationZip: location.zip,
      originCountry: origin.country,
      destinationCountry: location.country || "US",
    });
  }

  return (
    <form action={action} className={"grid gap-4 cw-quote-form"+(workspace?" cw-entry-form":"")} onChange={event => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return;
      if (ratingFieldNames.has(target.name) || (target.tagName === "SELECT" && !target.name)) invalidateRating();
      if (target.name === "buyRate") { setSelectedRate(null); setSavedRating(null); }
    }}>
      <input type="hidden" name="ratingToken" value={selectedRate?.token || ""} />
      <EntrySection enabled={workspace} title="Customer & Shipment Details" description="Choose the customer, assigned employee, service and shipment references." Icon={Users}>
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
      >
        <div>
          <label className="block text-sm font-bold text-[#111111]">
            Customer
          </label>
          <select
            name="customerId"
            required
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3"
          >
            <option value="">Select Customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-[#111111]">
            Customer Contact
          </label>
          <select
  name="requestedById"
  defaultValue={quote?.requestedById || ""}
  className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3"
>
            <option value="">Select Contact</option>
            {selectedCustomer?.users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-[#111111]">
            Assigned CW Employee
          </label>
          <select
  name="assignedToId"
  defaultValue={quote?.assignedToId || ""}
  className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3"
>
            <option value="">Unassigned</option>
            {staffUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-[#111111]">
          Service Type
        </label>
        <select
  name="serviceType"
  required
  value={serviceType}
  onChange={(event) => setServiceType(event.target.value)}
  className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3"
>
          <option value="">Select Service Type</option>
          {serviceTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      {selectedCustomer && <CustomerNotesPanel notes={selectedCustomer.customerNotes??null}/>}

      <section id="shipment-references" className="cw-panel">
        <header className="cw-panel-header"><h2>Shipment References</h2></header>
        <div className="cw-panel-body cw-reference-inputs">
          <label>Shipper Reference<input name="shipperReference" maxLength={150} defaultValue={quote?.shipperReference || ""} /></label>
          <label>Purchase Order<input name="poNumber" maxLength={150} defaultValue={quote?.poNumber || ""} /></label>
          <label>Load Release Number<input name="loadReleaseNumber" maxLength={150} defaultValue={quote?.loadReleaseNumber || ""} /></label>
          {additionalReferenceFields.filter(({key})=>key!=="tariff").map(({key,label})=><label key={key}>{label}<input name={key} maxLength={150} defaultValue={quote?.additionalReferences?.[key]??""}/></label>)}
        </div>
      </section>

      </EntrySection>
      <EntrySection enabled={workspace} title="Route & Schedule" description="Enter the origin, destination, contacts, instructions and operating hours." Icon={MapPin}>
      <div className="grid gap-6 border-t border-[#D8DCD8] pt-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#D8DCD8] bg-[#FBFCFB] p-5">
          <h2 className="text-xl font-bold text-[#111111]">Origin</h2>

          <div className="mt-5 grid gap-4">
            <SavedLocationPicker name="originName" value={origin.name} placeholder="Origin Company (type to find saved locations)" locations={(selectedCustomer?.locations??[]).filter(location=>locationAllowsSide(location.locationRole,"origin"))} onChange={value=>{setOrigin(old=>({...old,name:value}));}} onSelect={applyOrigin}/>

            <input
              name="originAddress"
              value={origin.address}
              onChange={(event) =>
                setOrigin({ ...origin, address: event.target.value })
              }
              placeholder="Origin Street Address"
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            />

            <input
              name="originAddress2"
              value={origin.address2}
              onChange={(event) =>
                setOrigin({ ...origin, address2: event.target.value })
              }
              placeholder="Origin Street Address (Cont.)"
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            />

            <div className="grid gap-4 md:grid-cols-4">
              <input
                name="originZip"
                value={origin.zip}
                onChange={(event) => handleOriginZipChange(event.target.value)}
                placeholder={origin.country === "US" ? "ZIP" : "Postal Code"}
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
              />

              <input
                name="originCity"
                value={origin.city}
                onChange={(event) =>
                  setOrigin({ ...origin, city: event.target.value })
                }
                placeholder="City"
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3 md:col-span-2"
              />

              <input
                name="originState"
                value={origin.state}
                onChange={(event) =>
                  setOrigin({ ...origin, state: event.target.value })
                }
                placeholder={
                  origin.country === "US" ? "State" : "State / Province"
                }
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
              />
            </div>

            <select
              name="originCountry"
              required
              value={origin.country}
              onChange={(event) => handleOriginCountryChange(event.target.value)}
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            >
              {countries.map((country) => (
                <option key={country.value} value={country.value}>
                  {country.label}
                </option>
              ))}
            </select>
          </div>
          <StopContactInformation key={contactRevision.origin} kind="origin" details={contacts} editing/>
        </div>

        <div className="rounded-2xl border border-[#D8DCD8] bg-[#FBFCFB] p-5">
          <h2 className="text-xl font-bold text-[#111111]">Destination</h2>

          <div className="mt-5 grid gap-4">
            <SavedLocationPicker name="destinationName" value={destination.name} placeholder="Destination Company (type to find saved locations)" locations={(selectedCustomer?.locations??[]).filter(location=>locationAllowsSide(location.locationRole,"destination"))} onChange={value=>{setDestination(old=>({...old,name:value}));}} onSelect={applyDestination}/>

            <input
              name="destinationAddress"
              value={destination.address}
              onChange={(event) =>
                setDestination({
                  ...destination,
                  address: event.target.value,
                })
              }
              placeholder="Destination Street Address"
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            />

            <input
              name="destinationAddress2"
              value={destination.address2}
              onChange={(event) =>
                setDestination({
                  ...destination,
                  address2: event.target.value,
                })
              }
              placeholder="Destination Street Address (Cont.)"
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            />

            <div className="grid gap-4 md:grid-cols-4">
              <input
                name="destinationZip"
                value={destination.zip}
                onChange={(event) =>
                  handleDestinationZipChange(event.target.value)
                }
                placeholder={
                  destination.country === "US" ? "ZIP" : "Postal Code"
                }
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
              />

              <input
                name="destinationCity"
                value={destination.city}
                onChange={(event) =>
                  setDestination({
                    ...destination,
                    city: event.target.value,
                  })
                }
                placeholder="City"
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3 md:col-span-2"
              />

              <input
                name="destinationState"
                value={destination.state}
                onChange={(event) =>
                  setDestination({
                    ...destination,
                    state: event.target.value,
                  })
                }
                placeholder={
                  destination.country === "US" ? "State" : "State / Province"
                }
                className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
              />
            </div>

            <select
              name="destinationCountry"
              required
              value={destination.country}
              onChange={(event) =>
                handleDestinationCountryChange(event.target.value)
              }
              className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3"
            >
              {countries.map((country) => (
                <option key={country.value} value={country.value}>
                  {country.label}
                </option>
              ))}
            </select>
          </div>
          <StopContactInformation key={contactRevision.destination} kind="destination" details={contacts} editing/>
        </div>
      </div>

      <StopDetailPanels details={contacts} revision={contactRevision} fullEdit />
      <div className="cw-grid-two">{(["pickup","delivery"] as const).map(side=><section key={side} className="cw-panel"><div className="cw-panel-header"><h2>{side==="pickup"?"Pickup":"Delivery"} Hours</h2></div><div className="cw-panel-body cw-reference-inputs">
        {(["ReadyTime","CloseTime"] as const).map(suffix=>{const key=side+suffix as "pickupReadyTime"|"pickupCloseTime"|"deliveryReadyTime"|"deliveryCloseTime";return <label key={key}>{suffix==="ReadyTime"?"Ready Time":"Close Time"}<input type="time" name={key} value={schedule[key]??""} onChange={e=>setSchedule(old=>({...old,[key]:e.target.value}))}/></label>})}
      </div></section>)}</div>
      </EntrySection>
      <EntrySection enabled={workspace} title="Accessorials & Handling" description="Select any additional services required for this shipment." Icon={ListChecks}>
      <input type="hidden" name="shipmentAccessorialsPresent" value="1"/>
      <div className="cw-grid-three">{shipmentAccessorialGroups().map(group=><section key={group.group} className="cw-panel"><div className="cw-panel-header"><h2>{group.title}</h2></div><div className="cw-panel-body cw-location-default-accessorials">{group.keys.map(key=><label key={key}><input type="checkbox" name="accessorial" value={key} checked={selectedAccessorials.includes(key)} aria-disabled={key==="hazmat"&&!!hazmat} onChange={e=>{const checked=e.target.checked;if(key==="hazmat"&&hazmat)return;setManual(old=>({...old,[key]:checked}));invalidateRating();}}/>{shipmentAccessorialCatalog[key].label}</label>)}</div></section>)}</div>

      </EntrySection>
      <EntrySection enabled={workspace} title="Freight Details" description="Enter commodity information, weight, dimensions and hazmat details." Icon={Package}>
      <input name="miles" type="hidden" value={miles} />

      <div className="rounded-2xl border border-[#D8DCD8] bg-[#EEF7F1] p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#0F6B31]">
              Estimated Miles
            </p>
            <p className="mt-1 text-sm text-[#5F6B66]">
              Auto-calculates once origin and destination ZIPs are entered.
            </p>
          </div>

          <p className="text-3xl font-bold text-[#0F6B31]">
            {miles ? `${miles} mi` : "—"}
          </p>
        </div>
      </div>

      {!workspace&&<div className="border-t border-[#D8DCD8] pt-6"><h2 className="text-xl font-bold text-[#111111]">Freight Details</h2></div>}

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
      >
        <input
          name="pallets"
          type="number"
          value={freight.pallets}
          onChange={(event) => updateFreightField("pallets", event.target.value)}
          placeholder="Pallet Count"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />

        <input
  name="pieces"
  type="number"
  defaultValue={quote?.pieces || ""}
  placeholder="Piece Count"
  className="rounded-xl border border-[#D8DCD8] px-4 py-3"
/>

        <select
          name="pieceType"
          value={freight.pieceType}
          onChange={(event) =>
            updateFreightField("pieceType", event.target.value)
          }
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        >
          <option value="">Piece Type</option>
          {pieceTypes.map((type) => (
            <option key={type} value={type}>
              {formatEnumLabel(type)}
            </option>
          ))}
        </select>
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
      >
        <input
          name="weightLbs"
          value={freight.weightLbs}
          onChange={(event) =>
            updateFreightField("weightLbs", event.target.value)
          }
          type="number"
          step="0.01"
          placeholder="Weight(lbs)"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />

        <input
          name="lengthIn"
          value={freight.lengthIn}
          onChange={(event) =>
            updateFreightField("lengthIn", event.target.value)
          }
          type="number"
          step="0.01"
          placeholder="Length(in)"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />

        <input
          name="widthIn"
          value={freight.widthIn}
          onChange={(event) => updateFreightField("widthIn", event.target.value)}
          type="number"
          step="0.01"
          placeholder="Width(in)"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />

        <input
          name="heightIn"
          value={freight.heightIn}
          onChange={(event) =>
            updateFreightField("heightIn", event.target.value)
          }
          type="number"
          step="0.01"
          placeholder="Height(in)"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
      >
        <input
          value={freight.cubicFeet}
          readOnly
          placeholder="Cubic Feet"
          className="rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] px-4 py-3"
        />

        <input
          value={freight.pcf}
          readOnly
          placeholder="PCF / Density"
          className="rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] px-4 py-3"
        />
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
      >
        <SavedCommodityPicker name="description" value={freight.commodity} items={selectedCustomer?.commodities??[]} onChange={value=>{updateFreightField("commodity",value);invalidateRating();}} onSelect={applyCommodity}/>

        <select
          name="freightClass"
          value={freight.freightClass}
          onChange={(event) =>
            updateFreightField("freightClass", event.target.value)
          }
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        >
          <option value="">Class</option>

          {freight.freightClass && !freightClasses.includes(freight.freightClass) && <option value={freight.freightClass}>{freight.freightClass}</option>}
          {freightClasses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <input
          name="nmfc"
          value={freight.nmfc}
          onChange={(event) => updateFreightField("nmfc", event.target.value)}
          placeholder="NMFC #"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />
      </div>

      <FreightHazmatFields named value={hazmat} onChange={value=>{setHazmat(value);invalidateRating();}}/>

      </EntrySection>
      <EntrySection enabled={workspace} id="entry-carrier-pricing" title="Carrier & Pricing" description="Review available rates, tariff information and shipment pricing." Icon={CircleDollarSign}>
      {(workspace || serviceType === "LTL") && <LtlRatingPanel workspaceActions={workspace} serviceType={serviceType} revision={JSON.stringify([serviceType, ratingChanges, customerId, origin, destination, freight])} initialRating={quote?.savedRating} initialPickupDate={schedule.pickupDate} useShipmentAccessorials saved={savedRating} selected={selectedRate} onSelect={rate => { setSelectedRate(rate); setSavedRating(null); setBuyRate(rate.buyRate); }} />}

      <div id="rating-pricing" className="border-t border-[#D8DCD8] pt-6">
        <h2 className="text-xl font-bold text-[#111111]">Pricing</h2>
        <label className="cw-tariff-pricing-field">CW Worldwide, Inc. — Tariff<input name="tariff" maxLength={150} defaultValue={quote?.additionalReferences?.tariff??""} placeholder="Tariff"/></label>
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
      >
        <input
          name="buyRate"
          type="number"
          step="0.01"
          value={buyRate}
          onChange={(event) => setBuyRate(event.target.value)}
          placeholder="Buy Rate"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />

        <input
          name="sellRate"
          type="number"
          step="0.01"
          defaultValue={quote?.sellRate || ""}
          placeholder="Sell Rate"
          className="rounded-xl border border-[#D8DCD8] px-4 py-3"
        />
      </div>

      <textarea
        name="notes"
        rows={4}
        defaultValue={quote?.notes || ""}
        placeholder="Invoice Notes"
        className="rounded-xl border border-[#D8DCD8] px-4 py-3"
      />

      </EntrySection>
      <div className={workspace?"cw-command-section cw-account-form-footer":"flex justify-end gap-3 border-t border-[#D8DCD8] pt-6"}>
        <a
          href="/dashboard/quotes"
          className={workspace?"cw-secondary":"rounded-xl border border-[#D8DCD8] px-5 py-3 text-sm font-bold"}
        >
          Cancel
        </a>

        <button
          type="submit"
          className={workspace?"cw-primary":"rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white"}
        >
          {quote?.id ? "Save Changes" : "Create Quote"}
        </button>
      </div>
    </form>
  );
}