import { db, schema } from "@/db";
import ShopsClient, { type ShopWithCategories } from "./ShopsClient";
import { shopImages } from "@/lib/shopImages";
import { botStartLinks } from "@/lib/telegramLinks";

export const dynamic = "force-dynamic";

async function getShops(): Promise<ShopWithCategories[]> {
  const [shops, allCategories, shopCategories] = await Promise.all([
    db.select().from(schema.shops).orderBy(schema.shops.name),
    db.select().from(schema.categories).orderBy(schema.categories.name),
    db.select().from(schema.shopCategories),
  ]);

  const images = shopImages(shops.map((s) => s.name));
  return shops.map((shop) => ({
    ...shop,
    image: images[shop.name] ?? null,
    createdAt: shop.createdAt?.toISOString() ?? null,
    categoryIds: shopCategories
      .filter((sc) => sc.shopId === shop.id)
      .map((sc) => sc.categoryId),
    categoryNames: shopCategories
      .filter((sc) => sc.shopId === shop.id)
      .map(
        (sc) => allCategories.find((c) => c.id === sc.categoryId)?.name ?? "?"
      ),
  }));
}

export default async function ShopsPage() {
  const [shops, categories] = await Promise.all([
    getShops(),
    db.select().from(schema.categories).orderBy(schema.categories.name),
  ]);

  const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "";
  const joinLinks: Record<string, string> = {};
  const qrCodes: Record<string, string> = {};
  const QRCode = (await import("qrcode")).default;
  for (const shop of shops) {
    if (botUsername) {
      const links = botStartLinks(botUsername, shop.joinCode);
      joinLinks[shop.id] = links.web;
      // the QR opens the Telegram app directly; the web link stays as backup
      qrCodes[shop.id] = await QRCode.toDataURL(links.app, {
        width: 220,
        margin: 1,
      });
    }
  }

  return (
    <ShopsClient
      initialShops={shops}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      botUsername={botUsername}
      joinLinks={joinLinks}
      qrCodes={qrCodes}
    />
  );
}
