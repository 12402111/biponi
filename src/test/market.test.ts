import { describe, expect, it } from "vitest";
import { initialListings } from "../components/mock-data";
import { availableQty, proposeFare, requestPurchase, requestSample, respondFare, respondPurchase, respondSample, useOwnDriver, validMembers, type Listing } from "../lib/market";
const potatoes = (): Listing => {
  const listing = initialListings.find((l) => l.id === "2");
  if (!listing) throw new Error("Missing potatoes");
  return structuredClone(listing);
};
function pending() { return requestPurchase(potatoes(), "B001", 20, 18); }
function approved() {
  const l = pending();
  const o = l.offers[0];
  if (!o) throw new Error("Missing offer");
  return respondPurchase(l, o.id, "F001", true);
}
describe("Biponi trade rules", () => {
  it("keeps a buyer's 18 Tk offer pending until the farmer approves", () => {
    const l = pending();
    expect(l.offers[0]?.status).toBe("pending");
    expect(l.offers[0]?.delivery).toBeUndefined();
    expect(availableQty(l)).toBe(100);
    expect(approved().offers[0]?.status).toBe("accepted");
    expect(approved().offers[0]?.price).toBe(18);
  });
  it("reserves only 20 kg out of 100 kg after approval", () => {
    expect(approved().offers[0]?.qty).toBe(20);
    expect(availableQty(approved())).toBe(80);
    expect(requestPurchase(approved(), "B002", 81, 22).offers).toHaveLength(1);
  });
  it("only the listing's farmer can approve a purchase", () => {
    const l = pending(); const o = l.offers[0]; if (!o) throw new Error("Missing offer");
    expect(respondPurchase(l, o.id, "B001", true).offers[0]?.status).toBe("pending");
    expect(respondPurchase(l, o.id, "F002", true).offers[0]?.status).toBe("pending");
  });
  it("does not oversell when two pending requests compete", () => {
    let l = requestPurchase(pending(), "B002", 90, 22);
    const first = l.offers[0]; const second = l.offers[1]; if (!first || !second) throw new Error("Missing offers");
    l = respondPurchase(l, first.id, "F001", true);
    l = respondPurchase(l, second.id, "F001", true);
    expect(l.offers[1]?.status).toBe("pending");
    expect(availableQty(l)).toBe(80);
  });
  it("keeps a driver's 2500 Tk fare unconfirmed until buyer approval", () => {
    let l = approved(); const o = l.offers[0]; if (!o) throw new Error("Missing offer");
    l = proposeFare(l, o.id, "D001", 2500);
    expect(l.offers[0]?.delivery?.transport).toBe("open");
    expect(l.offers[0]?.delivery?.driverId).toBeUndefined();
    const f = l.offers[0]?.delivery?.fares[0]; if (!f) throw new Error("Missing fare");
    expect(respondFare(l, o.id, f.id, "D001", true).offers[0]?.delivery?.transport).toBe("open");
    l = respondFare(l, o.id, f.id, "B001", true);
    expect(l.offers[0]?.delivery?.transport).toBe("taken");
    expect(l.offers[0]?.delivery?.fare).toBe(2500);
  });
  it("marks the job occupied when the buyer supplies a driver", () => {
    const l = approved(); const o = l.offers[0]; if (!o) throw new Error("Missing offer");
    expect(useOwnDriver(l, o.id, "B001").offers[0]?.delivery?.transport).toBe("own");
    expect(useOwnDriver(l, o.id, "B002").offers[0]?.delivery?.transport).toBe("open");
  });
  it("supports two or three farmers with summed quantities and IDs", () => {
    expect(validMembers([{ id: "F001", qty: 60 }, { id: "F002", qty: 40 }], "farmer", "F001", 100)).toBe(true);
    expect(validMembers([{ id: "F001", qty: 20 }, { id: "F002", qty: 30 }, { id: "F003", qty: 50 }], "farmer", "F001", 100)).toBe(true);
    expect(validMembers([{ id: "F001", qty: 100 }], "farmer", "F001", 100)).toBe(false);
  });
  it("supports a group buying 20 kg as 12 kg plus 8 kg", () => {
    const l = requestPurchase(potatoes(), "B001", 20, 18, [{ id: "B001", qty: 12 }, { id: "B002", qty: 8 }]);
    expect(l.offers[0]?.qty).toBe(20);
    expect(l.offers[0]?.members).toHaveLength(2);
    expect(requestPurchase(potatoes(), "B001", 20, 18, [{ id: "B001", qty: 12 }, { id: "B002", qty: 9 }]).offers).toHaveLength(0);
  });
  it("lets buyers ask for a sample without reserving the full product", () => {
    let l = requestSample(potatoes(), "B001", 1, "Check quality");
    const s = l.samples[0]; if (!s) throw new Error("Missing sample");
    expect(s.status).toBe("pending");
    l = respondSample(l, s.id, "F001", true);
    expect(l.samples[0]?.status).toBe("approved");
    expect(availableQty(l)).toBe(100);
  });
  it("rejects zero, negative and invalid prices or quantities", () => {
    expect(requestPurchase(potatoes(), "B001", 0, 18).offers).toHaveLength(0);
    expect(requestPurchase(potatoes(), "B001", 20, -1).offers).toHaveLength(0);
    expect(requestSample(potatoes(), "B001", NaN, "").samples).toHaveLength(0);
  });
});