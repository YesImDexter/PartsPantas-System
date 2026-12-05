import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export type SettingKey =
  | "owner_chat_id"
  | "owner_name"
  | "owner_phone"
  | "owner_link_code"
  | "alert_shop_reply"
  | "alert_order";

export async function getSettings<K extends SettingKey>(
  keys: K[]
): Promise<Partial<Record<K, string>>> {
  try {
    const rows = await db
      .select()
      .from(schema.settings)
      .where(inArray(schema.settings.key, keys));
    return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<Record<K, string>>;
  } catch (e) {
    // table missing (migration not run yet): behave as "nothing set"
    console.error("settings lookup failed:", e);
    return {};
  }
}

export async function setSetting(key: SettingKey, value: string | null) {
  if (value === null || value === "") {
    await db.delete(schema.settings).where(eq(schema.settings.key, key));
    return;
  }
  await db
    .insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
}
