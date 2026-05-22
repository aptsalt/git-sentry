import { NextResponse } from "next/server";
import { getStats, getWeeklyActivity } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  const stats = getStats();
  const weekly = getWeeklyActivity();
  return NextResponse.json({ stats, weekly });
}
