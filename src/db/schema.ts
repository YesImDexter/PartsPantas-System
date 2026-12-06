import {
  pgTable,
  integer,
  text,
  boolean,
  bigint,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull().unique(),
}).enableRLS();

export const carMakes = pgTable("car_makes", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull(),
}).enableRLS();

export const carModels = pgTable("car_models", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  makeId: integer("make_id")
    .notNull()
    .references(() => carMakes.id),
  name: text("name").notNull(),
  yearFrom: integer("year_from").notNull().default(2005),
  yearTo: integer("year_to").notNull().default(2026),
}).enableRLS();

export const parts = pgTable("parts", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  // shop-facing code like "PP-ENG-001", separate from the internal id
  partNumber: text("part_number"), // kept unique by the API
}).enableRLS();

export const shops = pgTable("shops", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  telegramChatId: bigint("telegram_chat_id", { mode: "number" }),
  joinCode: text("join_code").notNull().unique(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const shopCategories = pgTable(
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
).enableRLS();

export const requests = pgTable("requests", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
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
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const requestShops = pgTable("request_shops", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  shopId: integer("shop_id")
    .notNull()
    .references(() => shops.id),
  telegramMessageId: bigint("telegram_message_id", { mode: "number" }),
  // secret link for the web quote form (/quote/<token>); the token is the
  // only access control on that page
  formToken: text("form_token").notNull().unique(),
  status: text("status", {
    enum: ["sent", "opened", "quoted", "form_quoted", "no_stock", "failed"],
  })
    .notNull()
    .default("sent"),
  submittedAt: timestamp("submitted_at", { withTimezone: true, mode: "date" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const quotes = pgTable("quotes", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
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
  isChosen: boolean("is_chosen").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const messages = pgTable("messages", {
  id: integer("id").generatedByDefaultAsIdentity().primaryKey(),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  shopId: integer("shop_id")
    .notNull()
    .references(() => shops.id),
  direction: text("direction", { enum: ["out", "in"] }).notNull(),
  text: text("text").notNull(),
  telegramMessageId: bigint("telegram_message_id", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

// Editable bot wording; a missing row means "use the default" from
// src/lib/templates.ts.
export const messageTemplates = pgTable("message_templates", {
  key: text("key").primaryKey(),
  body: text("body").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
}).enableRLS();

// Small key/value store for app settings (owner alerts, etc.).
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
}).enableRLS();
