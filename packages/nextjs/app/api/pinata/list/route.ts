import { NextRequest, NextResponse } from "next/server";

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const pageLimit = searchParams.get("pageLimit") || "10";
  const pageOffset = searchParams.get("pageOffset") || "0";
  const status = searchParams.get("status") || "pinned";
  const metadataName = searchParams.get("metadataName") || undefined;

  if (!PINATA_API_KEY || !PINATA_SECRET_API_KEY) {
    return NextResponse.json(
      { ok: false, error: "Faltan claves Pinata", code: "PINATA_KEYS_MISSING" },
      { status: 400 },
    );
  }

  const query: Record<string, string> = { status, pageLimit, pageOffset };
  // Pinata permite filtrar por nombre usando metadata[name]
  if (metadataName) {
    query["metadata[name]"] = metadataName;
  }

  try {
    const qs = new URLSearchParams(query).toString();
    const url = `https://api.pinata.cloud/data/pinList?${qs}`;
    const res = await fetch(url, {
      headers: { pinata_api_key: PINATA_API_KEY!, pinata_secret_api_key: PINATA_SECRET_API_KEY! },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ ok: false, error: "Error listando archivos", detail: data }, { status: res.status });
    }
    return NextResponse.json({ ok: true, count: data.count, rows: data.rows });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: "Error interno", detail: e?.message }, { status: 500 });
  }
}
