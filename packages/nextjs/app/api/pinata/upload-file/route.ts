import { NextRequest, NextResponse } from "next/server";

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY || process.env.PINATA_API_SECRET;
const PINATA_JWT = process.env.PINATA_JWT;

if (!PINATA_JWT && (!PINATA_API_KEY || !PINATA_SECRET_API_KEY)) {
  console.warn(
    "⚠️ Credenciales Pinata no configuradas. Añade PINATA_JWT o PINATA_API_KEY y PINATA_SECRET_API_KEY en .env.local (solo servidor)",
  );
}

export async function POST(request: NextRequest) {
  try {
    if (!PINATA_JWT && (!PINATA_API_KEY || !PINATA_SECRET_API_KEY)) {
      return NextResponse.json({ error: "Faltan credenciales Pinata", code: "PINATA_KEYS_MISSING" }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "video/mp4", "audio/mpeg"];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Tipo de archivo inválido" }, { status: 400 });
    }

    if (file.size > maxSize) {
      return NextResponse.json({ error: "Archivo demasiado grande (máx 10MB)" }, { status: 400 });
    }

    // Prepare form data for Pinata
    const pinataFormData = new FormData();
    pinataFormData.append("file", file);

    // Add metadata if provided
    const metadataString = formData.get("pinataMetadata") as string;
    if (metadataString) {
      pinataFormData.append("pinataMetadata", metadataString);
    }

    // Upload to Pinata
    const headers: Record<string, string> = PINATA_JWT
      ? { Authorization: `Bearer ${PINATA_JWT}` }
      : { pinata_api_key: PINATA_API_KEY as string, pinata_secret_api_key: PINATA_SECRET_API_KEY as string };

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers,
      body: pinataFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Pinata upload error:", errorText);
      return NextResponse.json({ error: "Fallo subiendo a Pinata", detail: errorText }, { status: response.status });
    }

    const result = await response.json();

    return NextResponse.json({
      IpfsHash: result.IpfsHash,
      PinSize: result.PinSize,
      Timestamp: result.Timestamp,
      ipfsUrl: `ipfs://${result.IpfsHash}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
    });
  } catch (error) {
    console.error("Error uploading file to Pinata:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
