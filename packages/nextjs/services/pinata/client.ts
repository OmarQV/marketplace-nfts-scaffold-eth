export interface PinataTestResult {
  ok: boolean;
  message?: string;
  error?: string;
}

export async function testConnection(): Promise<PinataTestResult> {
  try {
    const res = await fetch("/api/pinata/test-auth");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || "Fallo test" };
    return { ok: true, message: data.message || "Conexión OK" };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

export interface UploadResult {
  ipfsHash: string;
  url: string;
}

export async function uploadImageToPinata(file: File, name?: string): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  if (name) {
    form.append("pinataMetadata", JSON.stringify({ name }));
  }
  const res = await fetch("/api/pinata/upload-file", { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Error subida imagen");
  }
  const hash = data.IpfsHash;
  return { ipfsHash: hash, url: `ipfs://${hash}` };
}

export async function uploadMetadataJson(metadata: any, name?: string): Promise<UploadResult> {
  const res = await fetch("/api/pinata/upload-metadata", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metadata, name: name || metadata.name }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Error subida metadata");
  }
  const hash = data.IpfsHash;
  return { ipfsHash: hash, url: `ipfs://${hash}` };
}

export async function createCompleteNFT(
  meta: { name: string; description: string; externalUrl?: string; attributes?: any[] },
  file: File,
) {
  const image = await uploadImageToPinata(file, meta.name + "-image");
  const metadata = await uploadMetadataJson(
    {
      name: meta.name,
      description: meta.description,
      external_url: meta.externalUrl,
      image: image.url,
      attributes: meta.attributes || [],
    },
    meta.name + "-metadata",
  );
  return { image, metadata, tokenURI: metadata.url };
}
