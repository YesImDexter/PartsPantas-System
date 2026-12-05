import { NextRequest, NextResponse } from "next/server";

export type IdParams = { params: Promise<{ id: string }> };

export async function parseId(params: IdParams["params"]) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function readJson<T>(request: NextRequest): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function isYear(v: unknown): v is number {
  return Number.isInteger(v) && (v as number) >= 1950 && (v as number) <= 2100;
}
