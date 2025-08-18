import { NextRequest, NextResponse } from "next/server";

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ hash: string }> }) {
  try {
    if (!PINATA_API_KEY || !PINATA_SECRET_API_KEY) {
      return NextResponse.json({ error: "Pinata API keys not configured" }, { status: 500 });
    }

    const { hash } = await params;

    if (!hash) {
      return NextResponse.json({ error: "Hash parameter is required" }, { status: 400 });
    }

    // Delete from Pinata
    const response = await fetch(`https://api.pinata.cloud/pinning/unpin/${hash}`, {
      method: "DELETE",
      headers: {
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET_API_KEY,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Pinata delete error:", errorText);
      return NextResponse.json({ error: "Failed to delete from Pinata" }, { status: response.status });
    }

    return NextResponse.json({ success: true, message: "File deleted successfully" });
  } catch (error) {
    console.error("Error deleting file from Pinata:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
