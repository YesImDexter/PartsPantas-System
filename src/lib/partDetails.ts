import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";

export type PartDetailsInput = {
  partNumber?: string | null;
};

type Details = Partial<Pick<typeof schema.parts.$inferInsert, "partNumber">>;

// Returns the column updates, or an error message.
export async function parsePartDetails(
  body: PartDetailsInput,
  excludeId?: number
): Promise<{ details: Details } | { error: string }> {
  const details: Details = {};

  if (body.partNumber !== undefined) {
    const partNumber = body.partNumber?.trim().toUpperCase() || null;
    if (partNumber) {
      const clash = await db
        .select({ id: schema.parts.id })
        .from(schema.parts)
        .where(
          excludeId
            ? and(eq(schema.parts.partNumber, partNumber), ne(schema.parts.id, excludeId))
            : eq(schema.parts.partNumber, partNumber)
        );
      if (clash.length > 0) return { error: `Part number ${partNumber} is already used` };
    }
    details.partNumber = partNumber;
  }

  return { details };
}
