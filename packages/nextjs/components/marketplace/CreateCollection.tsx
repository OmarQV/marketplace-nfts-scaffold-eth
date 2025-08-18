"use client";

import React, { useState } from "react";
import { parseEther } from "viem";
import { formatFileSize, uploadFileToPinata, uploadMetadataToPinata, validateImageFile } from "~~/utils/pinata";

export const CreateCollection = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [formData, setFormData] = useState({
    name: "",
    symbol: "",
    description: "",
    maxSupply: "1000",
    mintPrice: "0.001",
  });
  const [isUploading, setIsUploading] = useState(false);

  // Implementación simulada temporal - se conectará a contratos reales después
  const createCollection = async (args: any) => {
    console.log("Creating collection with args:", args);
    // Simulate contract call
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate transaction time
    return { transactionHash: "0x123456789abcdef" };
  };
  const isMining = false;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = e => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageFile) {
      alert("Por favor selecciona una imagen para tu colección");
      return;
    }

    if (!formData.name || !formData.symbol || !formData.description) {
      alert("Por favor completa todos los campos requeridos");
      return;
    }

    setIsUploading(true);

    try {
      // 1. Upload image to IPFS
      const imageUpload = await uploadFileToPinata(imageFile, {
        name: `${formData.name}-collection-image`,
        keyvalues: {
          type: "collection-image",
          collection: formData.name,
        },
      });

      const imageHash = imageUpload.IpfsHash;
      console.log("Imagen subida a IPFS:", imageHash);

      // 2. Create and upload metadata
      const metadata = {
        name: formData.name,
        description: formData.description,
        image: `ipfs://${imageHash}`,
        external_url: typeof window !== "undefined" ? window.location.origin : "",
        attributes: [
          {
            trait_type: "Tipo",
            value: "Colección NFT",
          },
          {
            trait_type: "Suministro Máximo",
            value: formData.maxSupply,
          },
          {
            trait_type: "Precio de Mint",
            value: `${formData.mintPrice} ETH`,
          },
        ],
      };

      const metadataUpload = await uploadMetadataToPinata(metadata, `${formData.name}-collection-metadata`);
      console.log("Metadatos subidos a IPFS:", metadataUpload.IpfsHash);

      // 3. Create collection contract (mock implementation)
      const collectionArgs = [
        formData.name,
        formData.symbol,
        formData.description,
        `ipfs://${imageHash}`,
        BigInt(formData.maxSupply || "1000"),
        parseEther(formData.mintPrice || "0.001"),
      ];

      const result = await createCollection(collectionArgs);
      console.log("Colección creada:", result);

      alert(`¡Colección "${formData.name}" creada exitosamente! Transacción: ${result.transactionHash}`);

      // Reset form
      setFormData({
        name: "",
        symbol: "",
        description: "",
        maxSupply: "1000",
        mintPrice: "0.001",
      });
      setImageFile(null);
      setImagePreview("");
    } catch (error) {
      console.error("Error creando colección:", error);
      alert("Error creando la colección. Intenta nuevamente.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <h2 className="card-title text-2xl mb-6">Crear Nueva Colección NFT</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Image Upload */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Imagen de la Colección *</span>
              </label>
              <div className="flex items-center space-x-4">
                <div className="w-32 h-32 bg-gray-200 rounded-lg overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="file-input file-input-bordered w-full"
                  />
                  <div className="text-sm text-gray-500 mt-1">
                    PNG, JPG, GIF hasta 10MB
                    {imageFile && (
                      <span className="block">
                        Seleccionado: {imageFile.name} ({formatFileSize(imageFile.size)})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Collection Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Nombre de la Colección *</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Ej: Mi Colección Asombrosa"
                  className="input input-bordered"
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Símbolo *</span>
                </label>
                <input
                  type="text"
                  name="symbol"
                  value={formData.symbol}
                  onChange={handleInputChange}
                  placeholder="Ej: MAC"
                  className="input input-bordered"
                  maxLength={10}
                  required
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Descripción *</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Describe tu colección..."
                className="textarea textarea-bordered h-24"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Suministro Máximo</span>
                </label>
                <input
                  type="number"
                  name="maxSupply"
                  value={formData.maxSupply}
                  onChange={handleInputChange}
                  placeholder="1000"
                  className="input input-bordered"
                  min="1"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Precio de Mint (ETH)</span>
                </label>
                <input
                  type="number"
                  name="mintPrice"
                  value={formData.mintPrice}
                  onChange={handleInputChange}
                  placeholder="0.001"
                  className="input input-bordered"
                  min="0"
                  step="0.001"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="form-control mt-8">
              <button type="submit" className="btn btn-primary btn-lg" disabled={isUploading || isMining || !imageFile}>
                {isUploading ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    Subiendo a IPFS...
                  </>
                ) : isMining ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    Creando Colección...
                  </>
                ) : (
                  "Crear Colección"
                )}
              </button>
            </div>
          </form>

          {/* Info */}
          <div className="alert alert-info mt-6">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              className="stroke-current shrink-0 w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <span>
              Crear una colección desplegará un nuevo contrato ERC-721. Podrás mintear NFTs a esta colección después de
              su creación.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
