"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MarketplaceGrid } from "~~/components/marketplace/MarketplaceGrid";
import WithdrawPanel from "~~/components/marketplace/WithdrawPanel";

export default function MarketplacePage() {
  const [activeTab, setActiveTab] = useState<"listings" | "auctions">("listings");

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-4">🎨 Marketplace de NFTs</h1>
        <p className="text-lg text-base-content/70 mb-6">Descubre, colecciona y vende NFTs únicos en tiempo real.</p>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <Link href="/create/collection" className="btn btn-primary">
            Crear Colección
          </Link>
          <Link href="/create/nft" className="btn btn-outline btn-primary">
            Mintear NFT
          </Link>
          <Link href="/profile" className="btn btn-ghost">
            Mi Perfil
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-title">Volumen Total</div>
          <div className="stat-value text-primary">12.4K ETH</div>
          <div className="stat-desc">↗︎ 8% (30d)</div>
        </div>
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-title">Precio Mínimo</div>
          <div className="stat-value text-secondary">0.05 ETH</div>
          <div className="stat-desc">↗︎ 12% (24h)</div>
        </div>
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-title">NFTs Totales</div>
          <div className="stat-value">1,247</div>
          <div className="stat-desc">↗︎ 5 hoy</div>
        </div>
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-title">Usuarios Activos</div>
          <div className="stat-value">892</div>
          <div className="stat-desc">↗︎ 15 ahora</div>
        </div>
      </div>

      {/* Withdraw Panel */}
      <div className="mb-10">
        <WithdrawPanel />
      </div>

      {/* Navigation Tabs */}
      <div className="tabs tabs-boxed mb-6 justify-center">
        <button
          className={`tab ${activeTab === "listings" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("listings")}
        >
          🏷️ Listados
        </button>
        <button
          className={`tab ${activeTab === "auctions" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("auctions")}
        >
          ⏰ Subastas
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6 justify-between items-center">
        <div className="flex flex-wrap gap-2">
          <select className="select select-bordered select-sm">
            <option>All Collections</option>
            <option>Art</option>
            <option>Gaming</option>
            <option>Music</option>
            <option>Photography</option>
          </select>
          <select className="select select-bordered select-sm">
            <option>Price: Low to High</option>
            <option>Price: High to Low</option>
            <option>Recently Listed</option>
            <option>Most Popular</option>
          </select>
          <select className="select select-bordered select-sm">
            <option>All Prices</option>
            <option>Under 0.1 ETH</option>
            <option>0.1 - 1 ETH</option>
            <option>1 - 10 ETH</option>
            <option>Over 10 ETH</option>
          </select>
        </div>

        <div className="form-control">
          <div className="input-group input-group-sm">
            <input type="text" placeholder="Search NFTs..." className="input input-bordered input-sm" />
            <button className="btn btn-square btn-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="m21 21-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mb-8">
        {activeTab === "listings" ? (
          <MarketplaceGrid />
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">⏰</div>
            <h3 className="text-2xl font-bold mb-2">Subastas próximamente</h3>
            <p className="text-base-content/70">Vuelve más tarde para nuevas funcionalidades de pujas.</p>
          </div>
        )}
      </div>

      {/* Featured Collections */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold mb-6">🌟 Colecciones Destacadas</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card bg-base-100 shadow-xl">
              <figure className="h-32 bg-gradient-to-r from-purple-400 to-pink-400"></figure>
              <div className="card-body">
                <h3 className="card-title">Colección {i + 1}</h3>
                <p className="text-sm text-base-content/70">Colección de arte digital</p>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Mínimo: 0.5 ETH</span>
                  <span className="text-sm">Volumen: 12 ETH</span>
                </div>
                <div className="card-actions justify-end">
                  <button className="btn btn-primary btn-sm">Explorar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
