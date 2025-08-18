"use client";

// Página movida aquí para eliminar duplicado con app/create/nft/page.tsx
// El archivo original fue eliminado. Este es el único /create/nft ahora.
import React, { useState } from "react";
import CreateNFT from "~~/components/marketplace/CreateNFT";

export default function CreateNFTPage() {
	const [selectedCollection, setSelectedCollection] = useState<string>("");

	const mockCollections = [
		{ address: "0x123...", name: "Colección Arte", symbol: "ARTE" },
		{ address: "0x456...", name: "Música", symbol: "MUSIC" },
		{ address: "0x789...", name: "Objetos Gaming", symbol: "GAME" },
	];

	return (
		<div className="container mx-auto px-4 py-8">
			<div className="max-w-4xl mx-auto">
				<div className="text-center mb-8">
					<h1 className="text-4xl font-bold mb-4">🎨 Crear NFT</h1>
					<p className="text-lg text-gray-600">Mintea un NFT único y añádelo a tu colección</p>
				</div>
				<div className="card bg-base-100 shadow-lg mb-8">
					<div className="card-body">
						<h3 className="card-title mb-4">Selecciona Colección</h3>
						<div className="form-control">
							<label className="label">
								<span className="label-text">Elige en qué colección mintear tu NFT:</span>
							</label>
							<select
								className="select select-bordered"
								value={selectedCollection}
								onChange={e => setSelectedCollection(e.target.value)}
							>
								<option value="">Selecciona una colección...</option>
								{mockCollections.map(collection => (
									<option key={collection.address} value={collection.address}>
										{collection.name} ({collection.symbol})
									</option>
								))}
							</select>
							{!selectedCollection && (
								<label className="label">
									<span className="label-text-alt text-warning">
										¿No tienes colección? <a href="/create/collection" className="link">Crea una primero</a>
									</span>
								</label>
							)}
						</div>
					</div>
				</div>
				{selectedCollection ? (
					<CreateNFT
						selectedCollection={selectedCollection}
						onMintSuccess={(tokenId: string) => {
							console.log("NFT created:", { tokenId });
						}}
					/>
				) : (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">🎨</div>
						<h3 className="text-2xl font-bold mb-2">Selecciona una Colección</h3>
						<p className="text-gray-600 mb-6">Elige dónde mintear tu NFT o crea una nueva.</p>
						<a href="/create/collection" className="btn btn-primary">
							Crear Nueva Colección
						</a>
					</div>
				)}
				<div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
					<div className="card bg-base-100 shadow-lg">
						<div className="card-body">
							<h3 className="card-title">📋 Pasos para Crear NFT</h3>
							<ol className="list-decimal list-inside space-y-2 text-sm">
								<li>Selecciona o crea una colección</li>
								<li>Sube tu arte (imagen, video, audio)</li>
								<li>Añade metadata (nombre, descripción, atributos)</li>
								<li>Paga la comisión de minteo (si aplica)</li>
								<li>Tu NFT se mintea y se guarda en IPFS</li>
								<li>Listéalo a la venta o consérvalo</li>
							</ol>
						</div>
					</div>
					<div className="card bg-base-100 shadow-lg">
						<div className="card-body">
							<h3 className="card-title">💎 Consejos</h3>
							<ul className="space-y-2 text-sm">
								<li>🎨 Usa arte original y de calidad</li>
								<li>📝 Redacta descripciones atractivas</li>
								<li>🏷️ Añade atributos con sentido</li>
								<li>🔗 Incluye enlaces externos relevantes</li>
								<li>📏 Optimiza el tamaño del archivo</li>
								<li>🎯 Considera rareza y unicidad</li>
							</ul>
						</div>
					</div>
				</div>
				<div className="alert alert-info mt-8">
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
						<h3 className="font-bold">Formatos soportados:</h3>
						<div className="text-xs mt-1">
							Imágenes: JPG, PNG, GIF, WebP (máx 10MB)
							<br />
							Videos: MP4 (máx 10MB)
							<br />
							Audio: MP3 (máx 10MB)
							<br />
							Todos los archivos se suben a IPFS vía Pinata.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
