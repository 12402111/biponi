import { describe, expect, it } from "vitest";
import { areaListings, crops, demoYield, heatLevel, quantityTotals } from "../lib/crop-analysis";
import { initialListings } from "../components/mock-data";
import geography from "../data/bangladesh-map.json";

describe("Crop map analysis", () => {
  it("covers all 64 distinct districts including Chapainawabganj", () => {
    expect(new Set(geography.districts.map(d => d.id)).size).toBe(64);
    expect(geography.districts.some(d => d.bn === "চাঁপাইনবাবগঞ্জ")).toBe(true);
    expect(geography.upazilas.every(u => geography.districts.some(d => d.id === u.district))).toBe(true);
  });
  it("provides 11 crops including rice, jute and potatoes", () => {
    expect(crops).toHaveLength(11);
    expect(crops.map(c => c.id)).toEqual(expect.arrayContaining(["rice", "jute", "potato"]));
  });
  it("makes Naogaon rice and potato demo yields the highest", () => {
    expect(demoYield("rice", "Naogaon")).toBe(6.48);
    expect(demoYield("potato", "Naogaon")).toBeGreaterThan(demoYield("potato", "Bogura"));
  });
  it("uses white for no quantity and deep red for the maximum", () => {
    expect(heatLevel(0, 100)).toBe(0);
    expect(heatLevel(100, 100)).toBe(5);
    expect(heatLevel(10, 100)).toBe(1);
  });
  it("matches the marketplace's Bogura potatoes and Bangla district aliases", () => {
    expect(areaListings(initialListings, "potato", "Bogra", "বগুড়া").map(l => l.id)).toEqual(["2", "7"]);
    expect(quantityTotals(areaListings(initialListings, "potato", "Bogura", "বগুড়া"))["ton"]).toBeCloseTo(6.1);
  });
  it("subtracts confirmed offers and keeps pieces separate from tons", () => {
    const cauliflower = initialListings.filter(l => l.id === "5");
    expect(quantityTotals(cauliflower)).toEqual({ piece: 2500 });
    expect(quantityTotals(cauliflower, true)).toEqual({ piece: 500 });
  });
  it("does not invent upazila locations for district-only posts", () => {
    expect(areaListings(initialListings, "potato", "Bogura", "বগুড়া", "শিবগঞ্জ")).toHaveLength(0);
    const listing = initialListings.find(l => l.id === "2");
    if (!listing) throw new Error("Missing potato");
    expect(areaListings([{...listing, upazila:"শিবগঞ্জ", union:"মোকামতলা", village:"নতুন গ্রাম"}], "potato", "Bogura", "বগুড়া", "শিবগঞ্জ", "মোকামতলা", "নতুন")).toHaveLength(1);
  });
});