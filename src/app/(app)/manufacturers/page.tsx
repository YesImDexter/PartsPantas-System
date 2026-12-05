import { db, schema } from "@/db";
import ManufacturersClient from "./ManufacturersClient";

export const dynamic = "force-dynamic";

export default async function ManufacturersPage() {
  const [makes, models] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels),
  ]);

  return (
    <ManufacturersClient
      rows={makes.map((m) => ({
        id: m.id,
        name: m.name,
        modelCount: models.filter((x) => x.makeId === m.id).length,
      }))}
    />
  );
}
