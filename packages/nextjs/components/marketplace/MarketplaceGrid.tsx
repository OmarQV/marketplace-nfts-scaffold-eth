"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  buyItem,
  fetchActiveListings,
  fetchListingWithMetadata,
  watchMarketplaceEvents,
} from "../../services/web3/marketplaceClient";
import { formatEther } from "viem";
import { notification } from "~~/utils/scaffold-eth/notification";
import NFTModal from "./NFTModal";

interface ListingUI {
  id: `0x${string}`;
  tokenId: bigint;
  nftContract: string;
  seller: string;
  price: bigint;
  active: boolean;
  metadata?: { name?: string; image?: string; description?: string };
}

const chainId = 11155111; // Sepolia

export const MarketplaceGrid: React.FC = () => {
  const [listings, setListings] = useState<ListingUI[]>([]);
  const [loading, setLoading] = useState(false);
  const [txPending, setTxPending] = useState<string | null>(null);
  const pageSize = 12;
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedToken, setSelectedToken] = useState<{
    tokenId: bigint;
    nftContract: string;
    listing?: { id: `0x${string}`; price: bigint; seller: string };
  } | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await fetchActiveListings(chainId);
      const enriched: ListingUI[] = await Promise.all(
        raw.map(async (r: any) => {
          // Cache local simple
          const cacheKey = `meta:${chainId}:${r.nftContract}:${r.tokenId}`;
          let metaObj: any | undefined;
          try {
            const cached = typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null;
            if (cached) metaObj = JSON.parse(cached);
          } catch {}
          if (!metaObj) {
            try {
              const withMeta = await fetchListingWithMetadata(chainId, r);
              if (withMeta.metadata) {
                metaObj = withMeta.metadata;
                try {
                  localStorage.setItem(cacheKey, JSON.stringify(metaObj));
                } catch {}
              }
            } catch {}
          }
          return { ...r, id: r.id, metadata: metaObj };
        }),
      );
      setListings(enriched);
      // Ajustar visibilidad sin perder progreso; si es primera carga usar pageSize
      setVisibleCount(prev => {
        if (prev === 0) return pageSize;
        if (enriched.length < prev) return enriched.length; // shrink
        return prev; // mantener
      });
    } catch (e) {
      console.error("Error loading listings", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
    const iv = setInterval(() => {
      loadListings();
    }, 30000); // polling fallback cada 30s
    const unwatch = watchMarketplaceEvents({
      chainId,
      onLogs: logs => {
        // Si ocurre un evento relevante refrescamos rápido
        if (logs.length) {
          loadListings();
        }
      },
    });
    return () => {
      clearInterval(iv);
      unwatch?.();
    };
  }, [loadListings]);

  const handleBuy = async (listing: ListingUI) => {
    try {
      setTxPending(listing.id);
      notification.loading("Enviando compra...");
      await buyItem({ chainId, listingId: listing.id, valueEth: formatEther(listing.price) });
      notification.success("Compra enviada");
      await loadListings();
    } catch (e: any) {
      console.error("Buy failed", e);
      notification.error(e?.message || "Fallo en compra");
    } finally {
      setTxPending(null);
    }
  };

  const handleLoadMore = () => {
    setVisibleCount(vc => Math.min(vc + pageSize, listings.length));
  };

  // Infinite scroll (IntersectionObserver)
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setVisibleCount(vc => (vc < listings.length ? Math.min(vc + pageSize, listings.length) : vc));
          }
        });
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [listings.length]);

  return (
    <div className="space-y-6">
      {loading && (
        <div className="text-center">
          <span className="loading loading-spinner"></span> Loading listings...
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {listings.slice(0, visibleCount).map(listing => (
          <div
            key={listing.id}
            className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer"
            onClick={() => {
              setSelectedToken({
                tokenId: listing.tokenId,
                nftContract: listing.nftContract,
                listing: { id: listing.id, price: listing.price, seller: listing.seller },
              });
              setModalOpen(true);
            }}
          >
            <figure className="relative h-48 overflow-hidden">
              {listing.metadata?.image ? (
                <img
                  src={listing.metadata.image}
                  alt={listing.metadata.name || "NFT"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">No preview</div>
              )}
              <div className="absolute top-2 right-2 badge badge-primary">#{Number(listing.tokenId)}</div>
            </figure>
            <div className="card-body p-4">
              <h3 className="card-title text-lg truncate">
                {listing.metadata?.name || "NFT #" + Number(listing.tokenId)}
              </h3>
              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                {listing.metadata?.description || "No description"}
              </p>
              <div className="flex justify-between items-center mb-3">
                <div>
                  <p className="text-xs text-gray-500">Price</p>
                  <p className="text-xl font-bold">{formatEther(listing.price)} ETH</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Seller</p>
                  <p className="text-xs font-mono">
                    {listing.seller.slice(0, 6)}...{listing.seller.slice(-4)}
                  </p>
                </div>
              </div>
              <div className="card-actions justify-end">
                <Link href={`/marketplace/nft/${listing.nftContract}/${listing.tokenId}`} className="btn btn-sm btn-outline" onClick={(e)=>e.stopPropagation()}>
                  Detalle
                </Link>
                <button
                  onClick={() => handleBuy(listing)}
                  className="btn btn-sm btn-primary"
                  disabled={txPending === listing.id}
                >
                  {txPending === listing.id ? <span className="loading loading-spinner loading-xs" /> : "Buy"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Info de paginación */}
      {listings.length > 0 && (
        <div className="text-center text-sm opacity-70 mt-2">
          Mostrando {Math.min(visibleCount, listings.length)} de {listings.length} listings
        </div>
      )}
      {/* Botón cargar más */}
      {visibleCount < listings.length && (
        <div className="flex justify-center mt-4">
          <button onClick={handleLoadMore} className="btn btn-outline">
            Cargar más
          </button>
        </div>
      )}
      {/* Sentinel invisible para infinite scroll */}
      <div ref={sentinelRef} style={{ height: 1 }} />
      {!loading && listings.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🎨</div>
          <h3 className="text-2xl font-bold mb-2">No NFTs Listed</h3>
          <p className="text-gray-600 mb-6">¡Sé el primero en listar o subastar un NFT!</p>
          <div className="flex gap-4 justify-center">
            <Link href="/create/nft" className="btn btn-primary">
              Crear NFT
            </Link>
            <Link href="/marketplace/list" className="btn btn-outline">
              Listar / Subastar
            </Link>
          </div>
        </div>
      )}
      <NFTModal
        open={modalOpen && !!selectedToken}
        onClose={() => setModalOpen(false)}
        tokenId={selectedToken?.tokenId || 0n}
        nftContract={selectedToken?.nftContract}
        initialListing={selectedToken?.listing}
        refresh={loadListings}
      />
    </div>
  );
};
