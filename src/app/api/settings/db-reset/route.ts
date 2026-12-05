import { NextRequest, NextResponse } from "next/server";
import { cleanSeed } from "@/db/seed";

// Wipes all data and re-seeds. The body must carry the typed confirmation.
export async function POST(request: NextRequest) {
  const { confirm } = (await request.json().catch(() => ({}))) as { confirm?: string };
  if (confirm !== "RESET") {
    return NextResponse.json({ error: 'Type "RESET" to confirm' }, { status: 400 });
  }
  try {
    await cleanSeed();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Reset failed" },
      { status: 500 }
    );
  }
}
