// Price parsing from shop replies: prefer "RM" followed by a number
// (RM180, RM 180.50, rm180); otherwise the first standalone number
// between 5 and 50000. Returns price in sen (integer) or null.

export function parsePriceSen(text: string): number | null {
  // RM followed by optional space then a number (integer or decimal,
  // with comma thousands separators like RM10,000 allowed)
  const rmMatch = text.match(/rm\s?(\d+(?:,\d{3})*(?:[.,]\d+)?)/i);
  if (rmMatch) {
    const sen = toSen(rmMatch[1]);
    if (sen !== null && sen > 0) return sen;
  }

  const standalone =
    text.match(/(?<![\w.,])\d+(?:,\d{3})*(?:\.\d+)?(?![\w.,])/g) ?? [];
  for (const candidate of standalone) {
    const value = Number(candidate.replace(/,/g, ""));
    if (value >= 5 && value <= 50000) return toSen(candidate);
  }
  return null;
}

function toSen(raw: string): number | null {
  // "180.50" -> 18050 sen; "180" -> 18000 sen; "180,50" -> 18050 sen;
  // "10,000" -> 1000000 sen (comma + exactly 3 digits = thousands,
  // comma + 1-2 digits = decimal)
  const normalized = /\d,\d{3}(?!\d)/.test(raw) ? raw.replace(/,/g, "") : raw.replace(",", ".");
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

export function formatPrice(sen: number | null): string {
  if (sen === null) return "—";
  return `RM ${(sen / 100).toFixed(2)}`;
}
