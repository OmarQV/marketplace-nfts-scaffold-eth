"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  acceptOffer,
  cancelListingWithId,
  endAuction,
  fetchActiveAuctions,
  fetchActiveListings,
  fetchListingWithMetadata,
  getOffers,
  makeOffer,
  ownerOfToken,
  placeBid,
  watchMarketplaceEvents,
} from "../../../../../services/web3/marketplaceClient";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { notification } from "~~/utils/scaffold-eth/notification";

const chainId = 11155111;

interface ListingInfo {
  id: `0x${string}`;
  tokenId: bigint;
  nftContract: string;
  seller: string;
  price: bigint;
  active: boolean;
  metadata?: any;
  tokenUri?: string;
}

export default function NFTDetailPage() {
  const params = useParams();
  const contract = params?.contract as string;
  const tokenIdParam = params?.tokenId as string;
  const tokenId = BigInt(tokenIdParam || "0");

  const [listing, setListing] = useState<ListingInfo | null>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [auctions, setAuctions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [offerValue, setOfferValue] = useState("0.001");
  const [bidValue, setBidValue] = useState("0.001");
  const [txPending, setTxPending] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const { address } = useAccount();
  const [now, setNow] = useState<number>(Date.now() / 1000);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => clearInterval(iv);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const activeListings = await fetchActiveListings(chainId);
      const found = activeListings.find(
        (l: any) => l.nftContract.toLowerCase() === contract.toLowerCase() && l.tokenId === tokenId,
      );
      if (found) {
        const enriched = await fetchListingWithMetadata(chainId, found);
        setListing(enriched);
      } else {
        setListing(null);
      }
      const off = await getOffers({ chainId, nftContract: contract as any, tokenId });
      setOffers(off as any);
      const auc = await fetchActiveAuctions(chainId);
      setAuctions(
        auc.filter((a: any) => a.nftContract.toLowerCase() === contract.toLowerCase() && a.tokenId === tokenId),
      );
      // Ownership check
      if (found && address) {
        try {
          const owner = await ownerOfToken({ chainId, nftContract: found.nftContract, tokenId: found.tokenId });
          setIsOwner(owner.toLowerCase() === address.toLowerCase());
        } catch {
          setIsOwner(false);
        }
      } else {
        setIsOwner(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [contract, tokenId, address]);

  useEffect(() => {
    if (contract && tokenIdParam) loadData();
  }, [contract, tokenIdParam, loadData]);
  useEffect(() => {
    const unwatch = watchMarketplaceEvents({ chainId, onLogs: () => loadData() });
    return () => {
      unwatch?.();
    };
  }, [loadData]);

  const handleMakeOffer = async () => {
    if (!listing) return;
    try {
      setTxPending("offer");
      notification.loading("Creando oferta");
      await makeOffer({
        chainId,
        nftContract: listing.nftContract as any,
        tokenId: listing.tokenId,
        amountEth: offerValue,
        expiration: BigInt(Math.floor(Date.now() / 1000) + 86400),
      });
      notification.success("Oferta enviada");
      await loadData();
    } catch (e: any) {
      console.error(e);
      notification.error(e?.message || "Fallo oferta");
    } finally {
      setTxPending(null);
    }
  };
  const handleAcceptOffer = async (index: number) => {
    if (!listing) return;
    try {
      setTxPending("accept" + index);
      notification.loading("Aceptando oferta");
      await acceptOffer({
        chainId,
        nftContract: listing.nftContract as any,
        tokenId: listing.tokenId,
        offerIndex: index,
      });
      notification.success("Oferta aceptada");
      await loadData();
    } catch (e: any) {
      console.error(e);
      notification.error(e?.message || "Fallo aceptar");
    } finally {
      setTxPending(null);
    }
  };
  const handleBid = async () => {
    const auc = auctions[0];
    if (!auc) return;
    try {
      setTxPending("bid");
      notification.loading("Enviando puja");
      await placeBid({ chainId, auctionId: auc.id, amountEth: bidValue });
      notification.success("Puja enviada");
      await loadData();
    } catch (e: any) {
      console.error(e);
      notification.error(e?.message || "Fallo puja");
    } finally {
      setTxPending(null);
    }
  };
  const handleEndAuction = async () => {
    const auc = auctions[0];
    if (!auc) return;
    try {
      setTxPending("end");
      notification.loading("Finalizando subasta");
      await endAuction({ chainId, auctionId: auc.id });
      notification.success("Subasta finalizada");
      await loadData();
    } catch (e: any) {
      console.error(e);
      notification.error(e?.message || "Fallo fin subasta");
    } finally {
      setTxPending(null);
    }
  };
  const handleCancelListing = async () => {
    if (!listing) return;
    try {
      setTxPending("cancel");
      notification.loading("Cancelando listing");
      await cancelListingWithId({ chainId, listingId: listing.id });
      notification.success("Listing cancelado");
      await loadData();
    } catch (e: any) {
      console.error(e);
      notification.error(e?.message || "Fallo cancelación");
    } finally {
      setTxPending(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      <div className="breadcrumbs text-sm">
        <ul>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/marketplace">Marketplace</Link>
          </li>
          <li>{tokenIdParam}</li>
        </ul>
      </div>
      {loading && (
        <div className="text-center">
          <span className="loading loading-spinner"></span> Loading...
        </div>
      )}
      {!loading && !listing && <div className="alert alert-warning">Listing not found or inactive.</div>}
      {listing && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="rounded-xl overflow-hidden border bg-base-200 aspect-square flex items-center justify-center">
              {listing.metadata?.image ? (
                <img
                  src={listing.metadata.image}
                  alt={listing.metadata?.name || "NFT"}
                  className="object-cover w-full h-full"
                />
              ) : (
                <div className="text-gray-500 text-sm">No Image</div>
              )}
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div>
                <span className="font-semibold">Token ID:</span> {Number(listing.tokenId)}
              </div>
              <div>
                <span className="font-semibold">Contract:</span>{" "}
                <span className="font-mono text-xs">{listing.nftContract}</span>
              </div>
              {listing.tokenUri && (
                <div>
                  <span className="font-semibold">TokenURI:</span>{" "}
                  <a
                    className="link link-primary break-all"
                    href={
                      listing.tokenUri.startsWith("ipfs://")
                        ? `https://ipfs.io/ipfs/${listing.tokenUri.replace("ipfs://", "")}`
                        : listing.tokenUri
                    }
                    target="_blank"
                  >
                    {listing.tokenUri}
                  </a>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">{listing.metadata?.name || `NFT #${Number(listing.tokenId)}`}</h1>
              <p className="mt-2 text-gray-500">{listing.metadata?.description || "No description available."}</p>
            </div>
            <div className="card bg-base-100 shadow p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Price</span>
                <span className="text-2xl font-bold">{formatEther(listing.price)} ETH</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Seller</span>
                <span className="font-mono">
                  {listing.seller.slice(0, 6)}...{listing.seller.slice(-4)}
                </span>
              </div>
              {isOwner && (
                <div className="pt-2">
                  <button
                    onClick={handleCancelListing}
                    disabled={txPending === "cancel"}
                    className="btn btn-sm btn-error"
                  >
                    {txPending === "cancel" ? (
                      <span className="loading loading-spinner loading-xs" />
                    ) : (
                      "Cancelar Listing"
                    )}
                  </button>
                </div>
              )}
            </div>
            {/* Offers */}
            <div className="card bg-base-100 shadow p-4 space-y-3">
              <h2 className="font-semibold">Offers</h2>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.0001"
                  value={offerValue}
                  onChange={e => setOfferValue(e.target.value)}
                  className="input input-bordered input-sm w-32"
                />
                <button onClick={handleMakeOffer} disabled={txPending === "offer"} className="btn btn-sm btn-primary">
                  {txPending === "offer" ? <span className="loading loading-spinner loading-xs" /> : "Make Offer"}
                </button>
              </div>
              <div className="space-y-2 max-h-40 overflow-auto">
                {offers.length === 0 && <div className="text-xs text-gray-500">No active offers.</div>}
                {offers.map((o: any, i: number) => {
                  const secsLeft = Number(o.expiration) - now;
                  const expired = secsLeft <= 0 || !o.active;
                  const countdown = expired
                    ? "Expirada"
                    : `${Math.max(0, Math.floor(secsLeft / 3600))}h ${Math.max(0, Math.floor(secsLeft / 60)) % 60}m`;
                  return (
                    <div
                      key={i}
                      className={`flex justify-between items-center text-xs rounded px-2 py-1 ${expired ? "bg-base-300 opacity-60" : "bg-base-200"}`}
                    >
                      <span>{formatEther(o.amount)} ETH</span>
                      <span>{countdown}</span>
                      <span className="font-mono">
                        {o.buyer.slice(0, 6)}...{o.buyer.slice(-4)}
                      </span>
                      <button
                        onClick={() => handleAcceptOffer(i)}
                        disabled={txPending === "accept" + i || !isOwner || expired}
                        className="btn btn-xs btn-outline"
                      >
                        {txPending === "accept" + i ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          "Accept"
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Auction */}
            {auctions.length > 0 && (
              <div className="card bg-base-100 shadow p-4 space-y-3">
                <h2 className="font-semibold">Auction</h2>
                {auctions.map((a: any) => (
                  <div key={a.id} className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Highest Bid</span>
                      <span>{formatEther(a.highestBid)} ETH</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ends</span>
                      <span>{new Date(Number(a.endTime) * 1000).toLocaleString()}</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.0001"
                        value={bidValue}
                        onChange={e => setBidValue(e.target.value)}
                        className="input input-bordered input-sm w-32"
                      />
                      <button onClick={handleBid} disabled={txPending === "bid"} className="btn btn-sm btn-secondary">
                        {txPending === "bid" ? <span className="loading loading-spinner loading-xs" /> : "Bid"}
                      </button>
                      <button
                        onClick={handleEndAuction}
                        disabled={txPending === "end"}
                        className="btn btn-sm btn-outline"
                      >
                        {txPending === "end" ? <span className="loading loading-spinner loading-xs" /> : "End"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
