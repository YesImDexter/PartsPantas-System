import fs from "node:fs";
import path from "node:path";

// Shop photos live in public/shops/, named after the shop:
//   "Kedai Spare Part Abu (Naim)" -> public/shops/kedai-spare-part-abu.jpg
// The "(Contact)" suffix is ignored. jpg, jpeg, png and webp all work.
const EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export function shopSlug(name: string) {
  return name
    .replace(/\s*\([^)]*\)\s*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Map of shop name -> "/shops/<file>" for the shops that have a photo.
export function shopImages(names: string[]): Record<string, string> {
  const dir = path.join(process.cwd(), "public", "shops");
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return {};
  }
  const out: Record<string, string> = {};
  for (const name of names) {
    const slug = shopSlug(name);
    const file = EXTENSIONS.map((ext) => slug + ext).find((f) => files.includes(f));
    if (file) out[name] = `/shops/${file}`;
  }
  return out;
}
