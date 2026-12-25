import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const OLLAMA_URL = "http://localhost:11434";

// Asks the local Ollama server whether it is up, so the sidebar shows a real status.
export async function GET() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(1500),
      cache: "no-store",
    });
    return NextResponse.json({ online: res.ok });
  } catch {
    return NextResponse.json({ online: false });
  }
}
