"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { fetchRecentActivity } from "../../../services/web3/marketplaceClient";
import { formatEther } from "viem";

const chainId = 11155111;

interface ActivityItem {
  eventName: string;
  args: any;
}

function human(item: ActivityItem) {
  const { eventName, args } = item;
  try {
    switch (eventName) {
      case "ItemListed":
        return `Listado token ${args.tokenId?.toString?.()} a ${formatEther(args.price || 0n)} ETH`;
      case "ItemSold":
        return `Venta token ${args.tokenId?.toString?.()} por ${formatEther(args.price || 0n)} ETH`;
      case "ListingCanceled":
        return `Listing cancelado token ${args.tokenId?.toString?.()}`;
      case "OfferMade":
        return `Oferta ${formatEther(args.amount || 0n)} ETH token ${args.tokenId?.toString?.()}`;
      case "OfferAccepted":
        return `Oferta aceptada token ${args.tokenId?.toString?.()}`;
      case "AuctionCreated":
        return `Subasta creada token ${args.tokenId?.toString?.()}`;
      case "BidPlaced":
        return `Puja ${formatEther(args.amount || 0n)} ETH token ${args.tokenId?.toString?.()}`;
      case "AuctionEnded":
        return `Subasta finalizada token ${args.tokenId?.toString?.()}`;
      default:
        return eventName;
    }
  } catch {
    return eventName;
  }
}

export default function ActivityPage() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const logs = await fetchRecentActivity({ chainId });
      const mapped: ActivityItem[] = logs.map((l: any) => ({ eventName: l.eventName, args: l.args }));
      setItems(mapped.reverse());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 30000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Actividad</h1>
        <button onClick={load} className="btn btn-sm btn-outline" disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-xs" /> : "Refrescar"}
        </button>
      </div>
      <div className="card bg-base-100 shadow">
        <div className="card-body p-4">
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Evento</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i}>
                    <td className="font-semibold">{it.eventName}</td>
                    <td>{human(it)}</td>
                  </tr>
                ))}
                {!items.length && !loading && (
                  <tr>
                    <td colSpan={2} className="text-center py-6">
                      Sin actividad reciente
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="text-sm opacity-60">Fuente: eventos on-chain últimos ~5000 bloques.</div>
      <div>
        <Link href="/marketplace" className="link">
          Volver al marketplace
        </Link>
      </div>
    </div>
  );
}
