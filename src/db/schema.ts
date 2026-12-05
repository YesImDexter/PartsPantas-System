import { sql } from "drizzle-orm";
import { sqliteTable, integer, text, primaryKey } from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});

export const carMakes = sqliteTable("car_makes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
});

export const carModels = sqliteTable("car_models", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  makeId: integer("make_id")
    .notNull()
    .references(() => carMakes.id),
  name: text("name").notNull(),
  yearFrom: integer("year_from").notNull().default(2005),
  yearTo: integer("year_to").notNull().default(2026),
});

export const parts = sqliteTable("parts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  // shop-facing code like "PP-ENG-001", separate from the internal id
  partNumber: text("part_number"), // kept unique by the API
  brand: text("brand"),
  // usual market price in sen, a guide for judging quotes
  typicalPriceSen: integer("typical_price_sen"),
});

export const shops = sqliteTable("shops", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone"),
  telegramChatId: integer("telegram_chat_id"),
  joinCode: text("join_code").notNull().unique(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const shopCategories = sqliteTable(
  "shop_categories",
  {
    shopId: integer("shop_id")
      .notNull()
      .references(() => shops.id),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
  },
  (t) => [primaryKey({ columns: [t.shopId, t.categoryId] })]
);

export const requests = sqliteTable("requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  makeName: text("make_name").notNull(),
  modelName: text("model_name").notNull(),
  year: integer("year").notNull(),
  partId: integer("part_id"),
  partText: text("part_text"),
  categoryId: integer("category_id").references(() => categories.id),
  note: text("note"),
  pickupDate: text("pickup_date"), // "YYYY-MM-DD", set when ordering
  pickupTime: text("pickup_time"), // "HH:MM"
  status: text("status", { enum: ["open", "ordered", "closed"] })
    .notNull()
    .default("open"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const requestShops = sqliteTable("request_shops", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  shopId: integer("shop_id")
    .notNull()
    .references(() => shops.id),
  telegramMessageId: integer("telegram_message_id"),
  // secret link for the web quote form (/quote/<token>); the token is the
  // only access control on that page
  formToken: text("form_token").notNull().unique(),
  status: text("status", {
    enum: ["sent", "opened", "quoted", "form_quoted", "no_stock", "failed"],
  })
    .notNull()
    .default("sent"),
  submittedAt: integer("submitted_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const quotes = sqliteTable("quotes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  shopId: integer("shop_id")
    .notNull()
    .references(() => shops.id),
  priceSen: integer("price_sen"),
  rawText: text("raw_text").notNull(),
  // web form extras (null for chat quotes)
  conditionNote: text("condition_note"),
  pickupNote: text("pickup_note"),
  isChosen: integer("is_chosen", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  shopId: integer("shop_id")
    .notNull()
    .references(() => shops.id),
  direction: text("direction", { enum: ["out", "in"] }).notNull(),
  text: text("text").notNull(),
  telegramMessageId: integer("telegram_message_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Editable bot wording; a missing row means "use the default" from
// src/lib/templates.ts.
export const messageTemplates = sqliteTable("message_templates", {
  key: text("key").primaryKey(),
  body: text("body").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Small key/value store for app settings (owner alerts, etc.).
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
