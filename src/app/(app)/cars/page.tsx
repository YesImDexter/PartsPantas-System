import { db, schema } from "@/db";
import CarsClient from "./CarsClient";

export const dynamic = "force-dynamic";

export default async function CarsPage() {
  const [makes, models] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels),
  ]);

  return (
    <CarsClient
      rows={makes.map((m) => ({
        id: m.id,
        name: m.name,
        modelCount: models.filter((x) => x.makeId === m.id).length,
      }))}
    />
  );
}
