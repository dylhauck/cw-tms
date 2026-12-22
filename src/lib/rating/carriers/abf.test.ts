import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAbfResponse, buildAbfRequest } from "./abf";
import type { RatingInput } from "../types";

const sample = '<ABF><QUOTEID>TEST-QUOTE</QUOTEID><CHARGE>332.24</CHARGE><CURRENCY>US</CURRENCY><ADVERTISEDTRANSIT>1 Day</ADVERTISEDTRANSIT><ADVERTISEDDUEDATE>2026-12-23</ADVERTISEDDUEDATE><GUARANTEEDOPTIONS><NUMOPTIONS>2</NUMOPTIONS><OPTION><GUARANTEEDCHARGE>658.27</GUARANTEEDCHARGE><GUARANTEEDDELDATE>2026-12-23</GUARANTEEDDELDATE><GUARANTEEDBYTIME>1200</GUARANTEEDBYTIME></OPTION><OPTION><GUARANTEEDCHARGE>598.43</GUARANTEEDCHARGE><GUARANTEEDDELDATE>2026-12-23</GUARANTEEDDELDATE><GUARANTEEDBYTIME>1700</GUARANTEEDBYTIME></OPTION></GUARANTEEDOPTIONS><ITEMIZEDCHARGES><ITEM TYPE="CHARGE" FOR="FREIGHT" AMOUNT="139.88" DESCRIPTION="Freight"/><ITEM TYPE="DISCOUNT" FOR="SHIPPER" AMOUNT="-98.06" DESCRIPTION="Discount"/><ITEM TYPE="CHARGE" FOR="MCADJ" AMOUNT="188.58" DESCRIPTION="Cubic minimum"/><ITEM TYPE="CHARGE" FOR="FSC" AMOUNT="101.84" DESCRIPTION="Fuel"/></ITEMIZEDCHARGES><NUMERRORS>0</NUMERRORS></ABF>';
test("parses standard and guaranteed rates without double counting fuel", () => {
  const rates = parseAbfResponse(sample);
  assert.deepEqual(rates.map(r => r.buyRate), ["332.24", "658.27", "598.43"]);
  assert.equal(rates[0].quoteNumber, "TEST-QUOTE");
  assert.equal(rates[0].charges.reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0), 33224);
});
test("rejects carrier errors and non-XML or entity declarations", () => {
  assert.throws(() => parseAbfResponse("<ABF><NUMERRORS>1</NUMERRORS></ABF>"));
  assert.throws(() => parseAbfResponse("<html>error</html>"));
  assert.throws(() => parseAbfResponse("<!DOCTYPE ABF>" + sample));
});
test("maps total weight and per-pallet dimensions, including billing and accessorials", () => {
  const input: RatingInput = { customerId:"test",serviceType:"LTL", origin:{city:"Dallas",state:"TX",zip:"75201",country:"US",name:"",address:""}, destination:{city:"Tulsa",state:"OK",zip:"74104",country:"US",name:"",address:""}, pickupDate:"2026-12-22",pallets:3,weightLbs:400,lengthIn:48,widthIn:48,heightIn:48,freightClass:"50",description:"",nmfc:"",accessorials:["liftgateDelivery"] };
  const p = buildAbfRequest(input,{key:"test",account:"test",billingMode:"third-party",billingCity:"Chicago",billingState:"il",billingZip:"60601",billingAddress:"123 Test Street"});
  assert.equal(p.get("Wgt1"),"400");
  assert.equal(p.get("UnitNo1"),"3");
  assert.equal(p.get("FrtLng1"),"48");
  assert.equal(p.get("Class1"),"50.0");
  assert.equal(p.get("TPBPay"),"Y");
  assert.equal(p.get("TPBCity"),"Chicago");
  assert.equal(p.get("TPBState"),"IL");
  assert.equal(p.get("TPBZip"),"60601");
  assert.equal(p.get("TPBCountry"),"US");
  assert.equal(p.get("TPBAddr"),"123 Test Street");
  assert.equal(p.get("Acc_GRD_DEL"),"Y");
  const config = { key: "test", account: "test", billingMode: "third-party" as const };
  assert.throws(() => buildAbfRequest(input, config), /ABF_BILLING_ZIP/);
  assert.throws(() => buildAbfRequest(input, { ...config, billingZip: "bad" }), /ABF_BILLING_ZIP/);
  const zipOnly = buildAbfRequest(input, { ...config, billingZip: "00501" });
  assert.equal(zipOnly.get("TPBZip"), "00501");
  assert.equal(zipOnly.has("TPBCity"), false);
  const cityStateOnly = buildAbfRequest(input, { ...config, billingCity: "Chicago", billingState: "IL" });
  assert.equal(cityStateOnly.get("TPBCity"), "Chicago");
  assert.equal(cityStateOnly.get("TPBState"), "IL");
  const shipper = buildAbfRequest(input, { key: "test", billingMode: "shipper" });
  assert.equal(shipper.get("ShipAff"), "Y");
  assert.equal(shipper.has("TPBZip"), false);
});

test("surfaces carrier error details without exposing configured credentials", () => {
  const xml = '<ABF><NUMERRORS>1</NUMERRORS><ERROR><ERRORCODE>17</ERRORCODE><ERRORMESSAGE>Example billing validation failure for account ACCT-123 and key KEY-456.</ERRORMESSAGE></ERROR></ABF>';
  assert.throws(() => parseAbfResponse(xml, ["ACCT-123", "KEY-456"]), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.match(error.message, /code 17/);
    assert.match(error.message, /Example billing validation failure/);
    assert.doesNotMatch(error.message, /ACCT-123|KEY-456/);
    return true;
  });
});
