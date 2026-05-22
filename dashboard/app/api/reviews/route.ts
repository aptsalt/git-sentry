import { NextResponse } from "next/server";
import { getReviews } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  const reviews = getReviews(30);
  return NextResponse.json(reviews);
}
