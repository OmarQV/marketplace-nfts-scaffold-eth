"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  const goToMarketplace = () => {
    router.push("/marketplace");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-secondary/10 to-accent/20">
      <div className="mx-auto max-w-7xl px-4 py-16">
        {/* Hero */}
        <section className="text-center mb-20">
          <h1 className="text-5xl md:text-6xl font-black leading-tight mb-6 bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent drop-shadow">
            Marketplace de NFTs
          </h1>
          <p className="text-lg md:text-xl text-base-content/70 max-w-3xl mx-auto mb-10">
            Crea, mintea, lista, subasta y adquiere NFTs únicos. Plataforma ligera sobre contratos verificados en
            Sepolia.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button onClick={goToMarketplace} className="btn btn-primary btn-lg shadow-lg shadow-primary/30">
              Explorar Marketplace
            </button>
            <Link href="/create/collection" className="btn btn-outline btn-secondary btn-lg">
              Crear Colección
            </Link>
          </div>
        </section>

        {/* Características */}
        <section className="grid gap-8 md:grid-cols-3 mb-20">
          {[
            {
              icon: "🎨",
              titulo: "Mint Rápido",
              texto: "Sube metadata a IPFS y mintea tu NFT en segundos.",
            },
            { icon: "🛒", titulo: "Compra & Venta", texto: "Listados a precio fijo y subastas temporizadas." },
            { icon: "⚡", titulo: "Eventos en Vivo", texto: "Actualizaciones en tiempo real vía logs on-chain." },
          ].map(f => (
            <div
              key={f.titulo}
              className="card bg-base-100/80 backdrop-blur shadow-xl hover:shadow-2xl transition-all border border-base-300/40"
            >
              <div className="card-body items-center text-center">
                <div className="text-5xl mb-4 select-none">{f.icon}</div>
                <h3 className="card-title mb-2 text-primary-content bg-primary px-4 py-1 rounded-full text-sm font-semibold tracking-wide">
                  {f.titulo}
                </h3>
                <p className="text-base-content/70 text-sm max-w-[220px]">{f.texto}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Métricas (placeholder) */}
        <section className="mb-20">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { label: "NFTs", value: "—" },
              { label: "Listados", value: "—" },
              { label: "Volumen", value: "—" },
              { label: "Usuarios", value: "—" },
            ].map(m => (
              <div
                key={m.label}
                className="stat bg-base-100/70 backdrop-blur rounded-xl border border-base-300/40 shadow"
              >
                <div className="stat-title text-xs tracking-wide uppercase text-base-content/60">{m.label}</div>
                <div className="stat-value text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pasos */}
        <section className="mb-24">
          <h2 className="text-3xl font-bold text-center mb-10">¿Cómo empezar?</h2>
          <div className="grid gap-10 md:grid-cols-4">
            {[
              { n: 1, t: "Conecta tu wallet", d: "Compatible con múltiples proveedores y testnet." },
              { n: 2, t: "Mintea tu NFT", d: "Carga imagen/JSON a IPFS (Pinata) y acuña." },
              { n: 3, t: "Lista o subasta", d: "Precio fijo o subasta con pujas consecutivas." },
              { n: 4, t: "Gestiona ingresos", d: "Retira fondos acumulados y gestiona ofertas." },
            ].map(p => (
              <div
                key={p.n}
                className="group relative p-6 rounded-2xl bg-base-100/70 backdrop-blur border border-base-300/50 hover:border-primary transition-colors shadow"
              >
                <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content text-2xl font-black mb-4 shadow-inner">
                  {p.n}
                </div>
                <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">{p.t}</h3>
                <p className="text-sm text-base-content/70 leading-relaxed">{p.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="text-center bg-base-100/80 backdrop-blur border border-base-300/40 rounded-3xl p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_30%,theme(colors.primary)_0,transparent_60%),radial-gradient(circle_at_70%_70%,theme(colors.secondary)_0,transparent_60%)]" />
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-extrabold mb-6">Construye hoy tu presencia digital</h2>
            <p className="text-base-content/70 max-w-2xl mx-auto mb-8">
              Código abierto, componentes minimalistas y contratos auditables. Empieza a experimentar con propiedad
              digital descentralizada.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/marketplace" className="btn btn-primary btn-wide shadow-lg shadow-primary/30">
                Ir al Marketplace
              </Link>
              <Link href="/create/collection" className="btn btn-outline btn-secondary btn-wide">
                Crear Colección
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
