import { NextResponse } from "next/server";

// Soportar tanto par key/secret como JWT y variable mal nombrada PINATA_API_SECRET
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY || process.env.PINATA_API_SECRET;
const PINATA_JWT = process.env.PINATA_JWT;

export async function GET() {
  if (!PINATA_JWT && (!PINATA_API_KEY || !PINATA_SECRET_API_KEY)) {
    return NextResponse.json(
      { ok: false, error: "Faltan credenciales Pinata (JWT o API key/secret)", code: "PINATA_KEYS_MISSING" },
      { status: 400 },
    );
  }
  try {
    const headers: Record<string, string> = PINATA_JWT
      ? { Authorization: `Bearer ${PINATA_JWT}` }
      : { pinata_api_key: PINATA_API_KEY!, pinata_secret_api_key: PINATA_SECRET_API_KEY! };
    const res = await fetch("https://api.pinata.cloud/data/testAuthentication", { headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ ok: false, error: "Auth fallida", detail: data }, { status: res.status });
    }
    return NextResponse.json({ ok: true, message: data.message || "Autenticación correcta" });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: "Error interno", detail: e?.message }, { status: 500 });
  }
}
