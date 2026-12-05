// Bot message templates. Pure module (no db) so the editor can preview in
// the browser with the same renderer the server uses.
//
// Syntax:
//   {name}         replaced by that value
//   [[ ... ]]      optional block: kept only if every {name} inside it has a
//                  value, otherwise dropped entirely (e.g. a pickup line)

export type TemplateKey =
  | "request"
  | "no_stock_button"
  | "no_stock_thanks"
  | "order_confirm"
  | "shop_joined"
  | "invalid_join"
  | "not_partner"
  | "unmatched_reply"
  | "form_confirm"
  | "owner_connected"
  | "owner_quote"
  | "owner_reply"
  | "owner_no_stock"
  | "owner_order";

export type TemplateDef = {
  key: TemplateKey;
  label: string;
  description: string;
  placeholders: string[];
  body: string; // default wording
};

export const PLACEHOLDER_HELP: Record<string, string> = {
  car: "Manufacturer, e.g. Perodua",
  model: "Model, e.g. Myvi",
  year: "Year, e.g. 2018",
  part: "Part name, e.g. brake pads",
  note: "Note added to the request",
  shop: "Shop name",
  price: "Chosen price, e.g. RM180.00",
  pickup: "Pickup date and/or time, e.g. Sun, 6 Dec 2026 at 2:30 pm",
  pickup_date: "Pickup date only, e.g. Sun, 6 Dec 2026",
  pickup_time: "Pickup time only, e.g. 2:30 pm",
  form_url: "Link to the web quote form",
  reply: "The shop's message, word for word",
  link: "Link to the request in the app (needs APP_URL)",
  owner: "Owner's Telegram name",
};

export const TEMPLATE_DEFS: TemplateDef[] = [
  {
    key: "request",
    label: "Price request",
    description: "Sent to each shop when you send a new request.",
    placeholders: ["car", "model", "year", "part", "note", "shop"],
    body: "Salam boss. {car} {model} {year}, {part}. Ada stok? Berapa harga? Reply to this message with your price.[[\nOr submit it here: {form_url}]][[\nNote: {note}]]",
  },
  {
    key: "no_stock_button",
    label: "No stock button",
    description: "Label of the button under the price request.",
    placeholders: [],
    body: "Tiada stok / No stock",
  },
  {
    key: "no_stock_thanks",
    label: "No stock thanks",
    description: "Reply after a shop presses the no stock button.",
    placeholders: ["shop"],
    body: "Noted, terima kasih.",
  },
  {
    key: "order_confirm",
    label: "Order confirmation",
    description: "Sent to the chosen shop when you place the order.",
    placeholders: ["car", "model", "year", "part", "price", "shop", "pickup", "pickup_date", "pickup_time"],
    body: "Order confirmed: {car} {model} {year}, {part} at {price}.[[\nPickup: {pickup}]]\nTerima kasih!",
  },
  {
    key: "shop_joined",
    label: "Shop joined",
    description: "Sent when a shop opens its join link and presses Start.",
    placeholders: ["shop"],
    body: "Terima kasih! {shop} is now connected.",
  },
  {
    key: "invalid_join",
    label: "Invalid join link",
    description: "Sent when someone uses a join link that doesn't exist.",
    placeholders: [],
    body: "Sorry, this join link is not valid. Please ask PartsPantas for a new link.",
  },
  {
    key: "not_partner",
    label: "Not a partner shop",
    description: "Sent when someone who hasn't joined messages the bot.",
    placeholders: [],
    body: "Sorry, this bot is for PartsPantas partner shops only. If you are a partner shop, please use your personal join link.",
  },
  {
    key: "unmatched_reply",
    label: "Reply not matched",
    description: "Sent when a shop's reply can't be matched to an open request.",
    placeholders: ["shop"],
    body: "Noted, terima kasih. But I could not match this to an open request — please use Reply on the request message, or wait for a new request.",
  },
  {
    key: "form_confirm",
    label: "Form submission received",
    description: "Sent to a shop after it submits the web quote form.",
    placeholders: ["shop", "price", "car", "model", "year", "part"],
    body: "Terima kasih {shop}! Your price of {price} for {car} {model} {year}, {part} has been received.",
  },
  {
    key: "owner_connected",
    label: "Owner: connected",
    description: "Sent to the owner when they open the owner link and press Start.",
    placeholders: ["owner"],
    body: "Hi {owner}! You'll now get PartsPantas alerts here when shops reply and when orders are confirmed.",
  },
  {
    key: "owner_quote",
    label: "Owner: shop sent a price",
    description: "Alert to the owner when a shop's reply contains a price.",
    placeholders: ["shop", "car", "model", "year", "part", "price", "reply", "link"],
    body: "💰 {shop} quoted {price}\n{car} {model} {year}, {part}\n\"{reply}\"[[\n{link}]]",
  },
  {
    key: "owner_reply",
    label: "Owner: shop replied",
    description: "Alert to the owner when a shop replies without a price (a chat message).",
    placeholders: ["shop", "car", "model", "year", "part", "reply", "link"],
    body: "💬 {shop} replied about {car} {model} {year}, {part}:\n\"{reply}\"[[\n{link}]]",
  },
  {
    key: "owner_no_stock",
    label: "Owner: shop has no stock",
    description: "Alert to the owner when a shop presses the no stock button.",
    placeholders: ["shop", "car", "model", "year", "part", "link"],
    body: "❌ {shop} has no stock for {car} {model} {year}, {part}.[[\n{link}]]",
  },
  {
    key: "owner_order",
    label: "Owner: order confirmed",
    description: "Alert to the owner when an order is placed with a shop.",
    placeholders: ["shop", "car", "model", "year", "part", "price", "pickup", "pickup_date", "pickup_time", "link"],
    body: "✅ Order confirmed with {shop}: {car} {model} {year}, {part} at {price}.[[\nPickup: {pickup}]][[\n{link}]]",
  },
];

export const SAMPLE_VALUES: Record<string, string> = {
  car: "Perodua",
  model: "Myvi",
  year: "2018",
  part: "brake pads",
  note: "Need original (ori) only",
  shop: "Kedai Spare Part Abu",
  price: "RM180.00",
  pickup: "Sun, 6 Dec 2026 at 2:30 pm",
  pickup_date: "Sun, 6 Dec 2026",
  pickup_time: "2:30 pm",
  form_url: "https://your-app.vercel.app/quote/a1b2c3d4",
  reply: "Ada boss, RM180 ori. Boleh ambil esok.",
  link: "https://your-app.vercel.app/requests/12",
  owner: "Pak Ali",
};

export function templateDef(key: TemplateKey): TemplateDef {
  return TEMPLATE_DEFS.find((t) => t.key === key)!;
}

export function isTemplateKey(key: string): key is TemplateKey {
  return TEMPLATE_DEFS.some((t) => t.key === key);
}

type Vars = Record<string, string | null | undefined>;

function fill(text: string, vars: Vars) {
  return text.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in vars ? (vars[name] ?? "") : m
  );
}

export function renderTemplate(body: string, vars: Vars): string {
  const withBlocks = body.replace(/\[\[([\s\S]*?)\]\]/g, (_m, inner: string) => {
    const names = [...inner.matchAll(/\{(\w+)\}/g)].map((x) => x[1]);
    const allSet = names.every((n) => (vars[n] ?? "").toString().trim() !== "");
    return allSet ? fill(inner, vars) : "";
  });
  return fill(withBlocks, vars).trim();
}

// "2026-12-06" -> "Sat, 6 Dec 2026"; "14:30" -> "2:30 pm"
export function formatPickupDate(date: string | null | undefined) {
  if (!date) return "";
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatPickupTime(time: string | null | undefined) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return time;
  const suffix = h >= 12 ? "pm" : "am";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Both, either, or "" when no pickup was chosen.
export function formatPickup(date: string | null | undefined, time: string | null | undefined) {
  return [formatPickupDate(date), formatPickupTime(time)].filter(Boolean).join(" at ");
}
