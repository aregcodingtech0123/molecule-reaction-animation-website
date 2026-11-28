/**
 * PubChem Phase 1: input validation and X-Throttling-Control parsing (pure, no network).
 */
import { describe, expect, it } from "vitest";
import { validateCid, validateCidList, validateCompoundName } from "@/lib/pubchem/validate";
import { isThrottleBlocked, parseThrottlingControl, throttleForbidsRetry } from "@/lib/pubchem/throttle";
import { LIVE_THROTTLE_HEADER, THROTTLE_BLACK, THROTTLE_GREEN, THROTTLE_RED } from "../../fixtures/pubchem/responses";

describe("validateCompoundName", () => {
  it.each([
    ["aspirin", "aspirin"],
    ["  caffeine  ", "caffeine"],
    ["acetic\t acid\n", "acetic acid"],
    ["(+)-limonene", "(+)-limonene"],
    ["2,4/6-x #1 & y?", "2,4/6-x #1 & y?"],
    ["β-carotene", "β-carotene"],
  ])("accepts %j as %j", (input, expected) => {
    expect(validateCompoundName(input)).toEqual({ ok: true, value: expected });
  });

  it("normalises to NFC", () => {
    const decomposed = "Caféine";
    const result = validateCompoundName(decomposed);
    expect(result).toEqual({ ok: true, value: "Caféine" });
  });

  it.each([
    ["not a string", 42],
    ["null", null],
    ["empty", ""],
    ["whitespace only", "   \t "],
    ["NUL byte", "asp\u0000irin"],
    ["escape character", "asp\u001birin"],
    ["bidi override", "asp‮irin"],
    ["lone surrogate", "asp\ud800irin"],
    ["too long", "a".repeat(201)],
  ])("rejects %s", (_label, input) => {
    expect(validateCompoundName(input).ok).toBe(false);
  });

  it("counts characters, not UTF-16 units, against the 200 limit", () => {
    expect(validateCompoundName("😀".repeat(200)).ok).toBe(true);
    expect(validateCompoundName("😀".repeat(201)).ok).toBe(false);
  });
});

describe("validateCid", () => {
  it.each([
    [2244, 2244],
    ["2244", 2244],
    [1, 1],
    [2_147_483_647, 2_147_483_647],
  ])("accepts %j", (input, expected) => {
    expect(validateCid(input)).toEqual({ ok: true, value: expected });
  });

  it.each([0, -1, 1.5, Number.NaN, Infinity, 2_147_483_648, "0", "02244", "22 44", "2244abc", "1e3", "", "../2244", null, undefined, {}])(
    "rejects %j",
    (input) => {
      expect(validateCid(input).ok).toBe(false);
    },
  );
});

describe("validateCidList", () => {
  it("dedupes and keeps order", () => {
    expect(validateCidList([5793, "2244", 5793])).toEqual({ ok: true, value: [5793, 2244] });
  });

  it("rejects an empty list, a non-array, a bad member and more than 10 CIDs", () => {
    expect(validateCidList([]).ok).toBe(false);
    expect(validateCidList("2244").ok).toBe(false);
    expect(validateCidList([2244, "x"]).ok).toBe(false);
    expect(validateCidList(Array.from({ length: 11 }, (_, i) => i + 1)).ok).toBe(false);
    expect(validateCidList(Array.from({ length: 10 }, (_, i) => i + 1)).ok).toBe(true);
  });
});

describe("parseThrottlingControl", () => {
  it("parses the documented example header", () => {
    expect(parseThrottlingControl(THROTTLE_GREEN)).toEqual({
      requestCount: { level: "Green", percent: 0 },
      requestTime: { level: "Green", percent: 0 },
      service: { level: "Green", percent: 20 },
    });
  });

  it("parses the header exactly as the live API sent it (2026-11-27)", () => {
    expect(parseThrottlingControl(LIVE_THROTTLE_HEADER)).toEqual({
      requestCount: { level: "Green", percent: 1 },
      requestTime: { level: "Green", percent: 0 },
      service: { level: "Green", percent: 20 },
    });
  });

  it("returns null for a missing or unrecognisable header", () => {
    expect(parseThrottlingControl(null)).toBeNull();
    expect(parseThrottlingControl("")).toBeNull();
    expect(parseThrottlingControl("something else entirely")).toBeNull();
  });

  it("keeps the indicators it recognises and ignores unknown words", () => {
    expect(parseThrottlingControl("Request Count status: Yellow (55%), Service status: Busy (70%)")).toEqual({
      requestCount: { level: "Yellow", percent: 55 },
    });
  });

  it("Red forbids a retry; Black also pauses sending; Green and Yellow do neither", () => {
    const green = parseThrottlingControl(THROTTLE_GREEN);
    const red = parseThrottlingControl(THROTTLE_RED);
    const black = parseThrottlingControl(THROTTLE_BLACK);
    expect([throttleForbidsRetry(green), isThrottleBlocked(green)]).toEqual([false, false]);
    expect([throttleForbidsRetry(red), isThrottleBlocked(red)]).toEqual([true, false]);
    expect([throttleForbidsRetry(black), isThrottleBlocked(black)]).toEqual([true, true]);
    expect(throttleForbidsRetry(null)).toBe(false);
  });
});
