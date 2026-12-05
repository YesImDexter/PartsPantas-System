import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parsePriceSen, formatPrice } from "../src/lib/price";

describe("parsePriceSen", () => {
  const cases: [string, number | null][] = [
    // thousands separator: comma + exactly 3 digits
    ["RM10,000", 1000000],
    ["Ada stok RM10,000 boss", 1000000],
    ["rm 2,500 ori", 250000],
    // decimal comma: comma + 1-2 digits
    ["RM180,50", 18050],
    ["harga RM180,5 boleh", 18050],
    // plain formats
    ["RM180", 18000],
    ["RM 180.5", 18050],
    ["rm180 ori", 18000],
    ["180", 18000],
    ["Ada 180 boleh ambil", 18000],
    ["tiada stok", null],
    ["nanti saya cek dulu", null],
  ];

  for (const [text, expected] of cases) {
    it(`parses "${text}"`, () => {
      assert.equal(parsePriceSen(text), expected);
    });
  }
});

describe("formatPrice", () => {
  it("formats sen as RM with 2 decimals", () => {
    assert.equal(formatPrice(1000000), "RM 10000.00");
    assert.equal(formatPrice(18050), "RM 180.50");
  });

  it("shows a dash for null", () => {
    assert.equal(formatPrice(null), "—");
  });
});
