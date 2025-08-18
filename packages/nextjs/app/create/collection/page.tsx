"use client";

import React from "react";
import { CreateCollection } from "~~/components/marketplace/CreateCollection";

export default function CreateCollectionPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">🎨 Crear Colección</h1>
          <p className="text-lg text-gray-600">
            Crea tu propia colección de NFTs y comienza a mintear activos digitales únicos
          </p>
        </div>

        {/* Instructions */}
        <div className="alert alert-info mb-8">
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
          <div>
            <h3 className="font-bold">Cómo crear una colección:</h3>
            <div className="text-xs mt-1">
              1. Sube una imagen para la colección (se almacenará en IPFS vía Pinata)
              <br />
              2. Completa los detalles (nombre, símbolo, descripción)
              <br />
              3. Define el suministro máximo y el precio de mint
              <br />
              4. Paga la tarifa de creación de 0.01 ETH
              <br />
              5. ¡Tu colección se desplegará y estará lista para mintear!
            </div>
          </div>
        </div>

        {/* Create Collection Form */}
        <CreateCollection />

        {/* Additional Info */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="card bg-base-100 shadow-lg">
            <div className="card-body">
              <h3 className="card-title">🚀 Qué obtienes</h3>
              <ul className="space-y-2 text-sm">
                <li>✅ Tu propio contrato inteligente ERC-721</li>
                <li>✅ Regalías personalizables (2.5% por defecto)</li>
                <li>✅ Integración nativa con el marketplace</li>
                <li>✅ Almacenamiento de metadatos en IPFS vía Pinata</li>
                <li>✅ Capacidad de minteo por lotes</li>
                <li>✅ Control total de propiedad</li>
              </ul>
            </div>
          </div>

          <div className="card bg-base-100 shadow-lg">
            <div className="card-body">
              <h3 className="card-title">💡 Mejores prácticas</h3>
              <ul className="space-y-2 text-sm">
                <li>📸 Usa imágenes de alta calidad (relación 1:1)</li>
                <li>📝 Escribe descripciones claras y atractivas</li>
                <li>🎯 Elige un símbolo memorable (3–5 caracteres)</li>
                <li>💰 Establece precios de mint razonables</li>
                <li>🔢 Piensa bien el suministro objetivo</li>
                <li>📈 Planifica la hoja de ruta de tu colección</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
