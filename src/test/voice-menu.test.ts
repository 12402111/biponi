import { describe, expect, it } from "vitest";
import { getVoiceService, parseVoiceChoice, voiceMenus } from "../lib/voice-menu";

describe("Bangla voice assistant menus", () => {
  it("gives each role exactly five numbered services", () => {
    for (const menu of Object.values(voiceMenus)) {
      expect(menu).toHaveLength(5);
      expect(menu.map((service) => service.id)).toEqual([1, 2, 3, 4, 5]);
    }
  });
  it("understands spoken and written Bangla numbers from one to five", () => {
    expect(parseVoiceChoice("বাজার জানতে এক চাপুন")).toBe(1);
    expect(parseVoiceChoice("দুই নম্বর")).toBe(2);
    expect(parseVoiceChoice("৩")).toBe(3);
    expect(parseVoiceChoice("চার")).toBe(4);
    expect(parseVoiceChoice("৫ চাপুন")).toBe(5);
    expect(parseVoiceChoice("ছয়")).toBeNull();
  });
  it("keeps farmer crop analysis as option three, not a buyer option", () => {
    expect(getVoiceService("farmer", 3)?.label).toBe("গত বছরের ফসল বিশ্লেষণ");
    expect(getVoiceService("buyer", 3)?.label).toBe("পছন্দের ফসল খুঁজুন");
  });
  it("asks district and ID for driver location, but only district for crop analysis", () => {
    expect(getVoiceService("farmer", 2)).toMatchObject({ needsDistrict: true, needsId: true });
    expect(getVoiceService("farmer", 3)).toMatchObject({ needsDistrict: true });
    expect(getVoiceService("farmer", 3)?.needsId).toBeUndefined();
    expect(getVoiceService("farmer", 1)?.needsDistrict).toBeUndefined();
  });
});
