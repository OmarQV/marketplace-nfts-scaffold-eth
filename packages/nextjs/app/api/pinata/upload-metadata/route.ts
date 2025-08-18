import { NextRequest, NextResponse } from "next/server";

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY || process.env.PINATA_API_SECRET;
const PINATA_JWT = process.env.PINATA_JWT;

export async function POST(request: NextRequest) {
  try {
    if (!PINATA_JWT && (!PINATA_API_KEY || !PINATA_SECRET_API_KEY)) {
      return NextResponse.json({ error: "Faltan credenciales Pinata", code: "PINATA_KEYS_MISSING" }, { status: 400 });
    }

    const { metadata, name } = await request.json();

    if (!metadata) {
      return NextResponse.json({ error: "Metadata ausente" }, { status: 400 });
    }

    // Prepare the JSON data for Pinata
    const pinataBody = {
      pinataContent: metadata,
      pinataMetadata: {
        name: name || "NFT Metadata",
        keyvalues: {
          type: "nft-metadata",
          timestamp: new Date().toISOString(),
        },
      },
    };

    // Upload JSON to Pinata
    const headers: Record<string, string> = PINATA_JWT
      ? { "Content-Type": "application/json", Authorization: `Bearer ${PINATA_JWT}` }
      : {
          "Content-Type": "application/json",
          pinata_api_key: PINATA_API_KEY as string,
          pinata_secret_api_key: PINATA_SECRET_API_KEY as string,
        };

    const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers,
      body: JSON.stringify(pinataBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Pinata metadata upload error:", errorText);
      return NextResponse.json(
        { error: "Fallo subiendo metadata a Pinata", detail: errorText },
        { status: response.status },
      );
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
    console.error("Error uploading metadata to Pinata:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
