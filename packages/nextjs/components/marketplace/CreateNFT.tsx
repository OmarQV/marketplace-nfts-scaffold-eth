"use client";

import React, { useState } from "react";
import { useAccount, useWriteContract, useChainId, useWaitForTransactionReceipt } from "wagmi";
import deployedContracts from "~~/contracts/deployedContracts";
import { testConnection as testPinataService } from "~~/services/pinata/client";
import { uploadFileToPinata, uploadMetadataToPinata } from "~~/utils/pinata";

interface Step {
  id: number;
  titulo: string;
}
const steps: Step[] = [
  { id: 1, titulo: "Imagen" },
  { id: 2, titulo: "Metadata" },
  { id: 3, titulo: "Confirmar & Mint" },
];

interface CreateNFTProps {
  selectedCollection?: string; // dirección colección (no usado aún si contrato fijo)
  onMintSuccess?: (tokenId: string, txHash: string) => void;
}

export default function CreateNFT({ onMintSuccess }: CreateNFTProps) {
  const { address } = useAccount();
  const { writeContract, isPending } = useWriteContract();
  const [currentStep, setCurrentStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [attributes, setAttributes] = useState<{ trait_type: string; value: string }[]>([]);
  const [newTrait, setNewTrait] = useState("");
  const [newValue, setNewValue] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageCid, setImageCid] = useState("");
  const [metadataCid, setMetadataCid] = useState("");
  const [txHash, setTxHash] = useState("");
  const [mintedTokenId, setMintedTokenId] = useState<string>("");
  const [error, setError] = useState("");

  // Obtener chainId activo; fallback a Sepolia (11155111)
  const activeChainId = useChainId();
  const chainId = activeChainId || 11155111;
  const contractInfo = (deployedContracts as any)?.[chainId]?.MyToken;
  if (!contractInfo) {
    console.warn("CreateNFT: contrato MyToken no encontrado para chainId", chainId);
  }
  const contractAddress = contractInfo?.address as `0x${string}` | undefined;
  const contractAbi = contractInfo?.abi;

  const onSelectFile = (f: File) => {
    setFile(f);
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onSelectFile(f);
  };
  const addAttribute = () => {
    if (newTrait && newValue) {
      setAttributes(p => [...p, { trait_type: newTrait, value: newValue }]);
      setNewTrait("");
      setNewValue("");
    }
  };
  const removeAttribute = (i: number) => setAttributes(p => p.filter((_, idx) => idx !== i));

  const [pinataTest, setPinataTest] = useState<string>("");

  const testPinata = async () => {
    setPinataTest("Probando...");
    const r = await testPinataService();
    setPinataTest(r.ok ? "✅ " + (r.message || "OK") : "❌ " + (r.error || "Error"));
  };

  const uploadImage = async () => {
    if (!file) return setError("Selecciona una imagen");
    setError("");
    setUploading(true);
    try {
      const res = await uploadFileToPinata(file);
      setImageCid(res.IpfsHash);
      setCurrentStep(2);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const uploadMetadata = async () => {
    if (!name) return setError("Nombre requerido");
    setError("");
    setUploading(true);
    try {
      const metadata = { name, description, image: imageCid ? `ipfs://${imageCid}` : "", attributes };
      const res = await uploadMetadataToPinata(metadata);
      setMetadataCid(res.IpfsHash);
      setCurrentStep(3);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const mint = async () => {
    if (!address) return setError("Conecta tu wallet");
    if (!metadataCid) return setError("Metadata no subida");
    if (!contractAddress || !contractAbi) return setError("Contrato no disponible");
    setError("");
    try {
      writeContract(
        { address: contractAddress, abi: contractAbi, functionName: "mintToSelf", args: [`ipfs://${metadataCid}`] },
        {
          onSuccess: hash => {
            setTxHash(hash as string);
          },
          onError: err => setError(err.message),
        },
      );
    } catch (e: any) {
      setError(e.message);
    }
  };

  // Esperar receipt y extraer tokenId del evento TokenMinted
  const { data: receipt } = useWaitForTransactionReceipt({ hash: txHash as `0x${string}` });
  React.useEffect(() => {
    if (receipt && !mintedTokenId) {
      const ifaceEvent = contractAbi?.find((f: any) => f.type === "event" && f.name === "TokenMinted");
      if (ifaceEvent) {
        // Buscar log con topics matching (to, tokenId)
  // keccak hash precomputado sería mejor; para simplicidad parseamos heurísticamente
        const log = receipt.logs.find(l => l.address.toLowerCase() === contractAddress?.toLowerCase());
        if (log) {
          try {
            // tokenId suele ser segundo topic
            const tokenIdHex = log.topics?.[2];
            if (tokenIdHex) {
              const id = parseInt(tokenIdHex, 16).toString();
              setMintedTokenId(id);
              onMintSuccess?.(id, txHash);
            }
          } catch {}
        }
      }
    }
  }, [receipt, mintedTokenId, contractAbi, contractAddress, onMintSuccess, txHash]);

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Crear NFT</h1>
      <div className="flex gap-2">
        {steps.map(s => (
          <div
            key={s.id}
            className={`flex-1 h-2 rounded ${currentStep >= s.id ? "bg-indigo-500" : "bg-gray-300 dark:bg-gray-700"}`}
          ></div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <button type="button" onClick={testPinata} className="btn btn-xs btn-outline">
          Test Pinata
        </button>
        {pinataTest && <span className="opacity-80">{pinataTest}</span>}
      </div>
      {error && <div className="alert alert-error text-sm">{error}</div>}
      {currentStep === 1 && (
        <div className="space-y-4">
          <p className="text-sm opacity-80">Sube la imagen de tu NFT</p>
          {preview && (
            <div className="relative w-64 h-64 border rounded overflow-hidden">
              <img src={preview} alt="preview" className="object-cover w-full h-full" />
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            className="file-input file-input-bordered w-full max-w-xs"
            onChange={handleFileChange}
          />
          <button disabled={uploading || !file} onClick={uploadImage} className="btn btn-primary">
            {uploading ? "Subiendo..." : "Subir imagen"}
          </button>
        </div>
      )}
      {currentStep === 2 && (
        <div className="space-y-4">
          <div>
            <label className="label text-sm">Nombre</label>
            <input value={name} onChange={e => setName(e.target.value)} className="input input-bordered w-full" />
          </div>
          <div>
            <label className="label text-sm">Descripción</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="textarea textarea-bordered w-full"
            />
          </div>
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={newTrait}
                placeholder="Rasgo"
                onChange={e => setNewTrait(e.target.value)}
                className="input input-bordered flex-1"
              />
              <input
                value={newValue}
                placeholder="Valor"
                onChange={e => setNewValue(e.target.value)}
                className="input input-bordered flex-1"
              />
              <button type="button" onClick={addAttribute} className="btn btn-secondary">
                Añadir
              </button>
            </div>
            <ul className="space-y-1">
              {attributes.map((a, i) => (
                <li key={i} className="flex items-center justify-between bg-base-200 px-2 py-1 rounded text-sm">
                  <span>
                    {a.trait_type}: {a.value}
                  </span>
                  <button onClick={() => removeAttribute(i)} className="btn btn-xs btn-outline">
                    x
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setCurrentStep(1)} className="btn btn-ghost">
              Volver
            </button>
            <button disabled={uploading || !name} onClick={uploadMetadata} className="btn btn-primary">
              {uploading ? "Subiendo..." : "Guardar metadata"}
            </button>
          </div>
        </div>
      )}
      {currentStep === 3 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Revisar</h2>
          <div className="flex gap-4">
            {preview && (
              <div className="w-48 h-48 border rounded overflow-hidden">
                <img src={preview} alt="preview" className="object-cover w-full h-full" />
              </div>
            )}
            <div className="space-y-2 text-sm">
              <p>
                <strong>Nombre:</strong> {name}
              </p>
              <p>
                <strong>Descripción:</strong> {description}
              </p>
              <p>
                <strong>Imagen CID:</strong> {imageCid}
              </p>
              <p>
                <strong>Metadata CID:</strong> {metadataCid}
              </p>
              <div>
                <strong>Atributos:</strong>
                <ul className="list-disc ml-4">
                  {attributes.map((a, i) => (
                    <li key={i}>
                      {a.trait_type}: {a.value}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          {!txHash && (
            <button disabled={isPending} onClick={mint} className="btn btn-primary">
              {isPending ? "Firmando..." : "Mint NFT"}
            </button>
          )}
          {txHash && <div className="alert alert-success text-sm break-all">NFT minteado. Tx: {txHash}</div>}
          <div className="flex gap-2">
            <button onClick={() => setCurrentStep(2)} className="btn btn-ghost">
              Atrás
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
