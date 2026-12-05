import { db, schema } from "@/db";
import ModelsClient from "./ModelsClient";

export const dynamic = "force-dynamic";

export default async function ModelsPage({
  searchParams,
}: {
  searchParams: Promise<{ make?: string }>;
}) {
  const { make } = await searchParams;
  const [makes, models] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels).orderBy(schema.carModels.name),
  ]);
  const makeName = new Map(makes.map((m) => [m.id, m.name]));

  return (
    <ModelsClient
      makes={makes.map((m) => ({ value: m.id, label: m.name }))}
      initialMakeId={make ? Number(make) : null}
      rows={models
        .map((m) => ({
          id: m.id,
          name: m.name,
          makeId: m.makeId,
          makeName: makeName.get(m.makeId) ?? "?",
          yearFrom: m.yearFrom,
          yearTo: m.yearTo,
        }))
        .sort((a, b) => a.makeName.localeCompare(b.makeName) || a.name.localeCompare(b.name))}
    />
  );
}
