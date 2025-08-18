"use client";
import React, { useEffect, useState } from "react";
import { formatEther, parseEther } from "viem";
import { useAccount, useChainId } from "wagmi";
import {
  listItemWithSimulation,
  buyItem,
  fetchListingWithMetadata,
  ownerOfToken,
  getOffers,
  makeOffer,
  acceptOffer,
  isApprovedForAll,
  setApprovalForAll,
  ipfsToHttp,
} from "../../services/web3/marketplaceClient";
import deployedContracts from "../../contracts/deployedContracts";
import { notification } from "../../utils/scaffold-eth/notification";

interface NFTModalProps {
  open: boolean;
  onClose: () => void;
  tokenId: bigint;
  nftContract?: string; // opcional si solo hay uno
  refresh?: () => void;
  initialListing?: { id: `0x${string}`; price: bigint; seller: string };
}

interface ListingLike {
  listingId?: `0x${string}`;
  tokenId: bigint;
  nftContract: string;
  seller?: string;
  price?: bigint;
  metadata?: any;
  tokenUri?: string;
  isOwner: boolean;
  listed: boolean;
}

const placeholderImg = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMjAwJyBoZWlnaHQ9JzIwMCcgZmlsbD0nI2NjYycgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCB3aWR0aD0nMjAwJyBoZWlnaHQ9JzIwMCcgZmlsbD0nI2VlZScvPjx0ZXh0IHg9JzUwJScgeT0nNTAlJyBkeT0nLjMuZW0nIHRleHQtYW5jaG9yPSdtaWRkbGUnIGZvbnQtc2l6ZT0nMTYnIGZpbGw9JyM3NzcxNzcnPk5PIE1FVEFEQVRBPC90ZXh0Pjwvc3ZnPg==";

export function NFTModal({ open, onClose, tokenId, nftContract, refresh, initialListing }: NFTModalProps) {
  const chainId = useChainId() || 11155111;
  const { address } = useAccount();
  const myTokenAddr = nftContract || (deployedContracts as any)[chainId]?.MyToken?.address;
  const marketplaceAddr = (deployedContracts as any)[chainId]?.NFTMarketplace?.address;
  const [data, setData] = useState<ListingLike | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceEth, setPriceEth] = useState("0.01");
  const [tx, setTx] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [processing, setProcessing] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState<
    "idle" | "checking" | "already-approved" | "sending" | "waiting" | "done"
  >("idle");
  const [offers, setOffers] = useState<any[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offerAmount, setOfferAmount] = useState("0.005");
  const [offerHours, setOfferHours] = useState("24");
  const [makingOffer, setMakingOffer] = useState(false);
  const [acceptingOffer, setAcceptingOffer] = useState<number | null>(null);

  const loadOffersFn = async (contractAddr: string) => {
    setLoadingOffers(true);
    try {
      const ofs = await getOffers({ chainId, nftContract: contractAddr as any, tokenId });
      setOffers(ofs);
    } catch {
      setOffers([]);
    } finally {
      setLoadingOffers(false);
    }
  };
  const loadOffers = React.useCallback(loadOffersFn, [chainId, tokenId]);

  useEffect(() => {
    if (!open) return;
    const load = async () => {
      if (!myTokenAddr) return;
      setLoading(true);
      try {
        // Propietario
        let isOwner = false;
        let owner: string | undefined;
        try {
          owner = await ownerOfToken({ chainId, nftContract: myTokenAddr, tokenId });
          isOwner = !!address && owner.toLowerCase() === address.toLowerCase();
        } catch {}
        // Metadata base (aunque no esté listado)
        const baseListing = initialListing
          ? { id: initialListing.id, tokenId, nftContract: myTokenAddr }
          : { id: "0x" as `0x${string}`, tokenId, nftContract: myTokenAddr };
        const enriched = await fetchListingWithMetadata(chainId, baseListing);
        setData({
          tokenId,
          nftContract: myTokenAddr,
          seller: initialListing?.seller || owner,
          price: initialListing?.price,
          metadata: enriched.metadata,
          tokenUri: enriched.tokenUri,
          isOwner,
          listed: !!initialListing,
          listingId: initialListing?.id,
        });
        // Cargar ofertas
        await loadOffers(myTokenAddr);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [open, tokenId, myTokenAddr, chainId, address, initialListing, loadOffers]);


  const handleList = async () => {
    if (!data || !address) return;
    setError("");
    setProcessing(true);
    try {
      // Chequear aprobación manual para mostrar estados
      setApprovalStatus("checking");
      const approved = await isApprovedForAll({
        chainId,
        owner: address as any,
        operator: marketplaceAddr,
        nftContract: data.nftContract as any,
      });
      if (approved) {
        setApprovalStatus("already-approved");
      } else {
        setApprovalStatus("sending");
  await setApprovalForAll({
          chainId,
          operator: marketplaceAddr,
          nftContract: data.nftContract as any,
        });
        setApprovalStatus("waiting");
        notification.success("Aprobación enviada");
        // Esperar recibo
        // Para no complicar con waitForTransactionReceipt aquí, simple delay
        await new Promise(r => setTimeout(r, 2500));
        setApprovalStatus("done");
      }
  const { listingId, transactionHash } = await listItemWithSimulation({
        chainId,
        nftContract: data.nftContract as any,
        tokenId: data.tokenId,
        priceEth,
      });
      notification.success("Listing creado");
  setTx(transactionHash);
      setData(d =>
        d
          ? {
              ...d,
              listed: true,
              listingId,
              price: parseEther(priceEth),
            }
          : d,
      );
      refresh?.();
  // cerrar modal tras listar
  onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setProcessing(false);
      setApprovalStatus("idle");
    }
  };

  const handleBuy = async () => {
    if (!data?.listingId) return;
    setError("");
    setProcessing(true);
    try {
      await buyItem({ chainId, listingId: data.listingId, valueEth: priceEth });
      notification.success("Compra enviada");
      // Actualizar owner y estado local sin cerrar modal
      try {
        await new Promise(r => setTimeout(r, 2000)); // pequeña espera para minar
        const newOwner = await ownerOfToken({ chainId, nftContract: data.nftContract as any, tokenId: data.tokenId });
        setData(d =>
          d
            ? {
                ...d,
                seller: newOwner,
                isOwner: !!address && newOwner.toLowerCase() === (address as string).toLowerCase(),
                listed: false,
                listingId: undefined,
              }
            : d,
        );
      } catch {}
      refresh?.();
  onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleMakeOffer = async () => {
    if (!data || data.isOwner) return; // owner no hace oferta a sí mismo
    setError("");
    setMakingOffer(true);
    try {
      const hours = parseFloat(offerHours) || 24;
      const expiration = BigInt(Math.floor(Date.now() / 1000 + hours * 3600));
      await makeOffer({
        chainId,
        nftContract: data.nftContract as any,
        tokenId: data.tokenId,
        amountEth: offerAmount,
        expiration,
      });
      notification.success("Oferta enviada");
      await new Promise(r => setTimeout(r, 2000));
      await loadOffers(data.nftContract);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setMakingOffer(false);
    }
  };

  const handleAcceptOffer = async (idx: number) => {
    if (!data || !data.isOwner) return;
    setAcceptingOffer(idx);
    setError("");
    try {
      await acceptOffer({
        chainId,
        nftContract: data.nftContract as any,
        tokenId: data.tokenId,
        offerIndex: idx,
      });
      notification.success("Oferta aceptada");
      await new Promise(r => setTimeout(r, 2500));
      const newOwner = await ownerOfToken({ chainId, nftContract: data.nftContract as any, tokenId: data.tokenId });
      setData(d =>
        d
          ? {
              ...d,
              seller: newOwner,
              isOwner: !!address && newOwner.toLowerCase() === (address as string).toLowerCase(),
              listed: false,
              listingId: undefined,
            }
          : d,
      );
      await loadOffers(data.nftContract);
      refresh?.();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAcceptingOffer(null);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-base-100 w-full max-w-md rounded-xl shadow-xl p-6 space-y-4 relative">
        <button className="btn btn-xs btn-circle absolute right-2 top-2" onClick={onClose}>
          ✕
        </button>
        {loading && <div className="text-center"><span className="loading loading-spinner"></span></div>}
        {!loading && data && (
          <>
            <div className="flex gap-4">
              <div className="w-32 h-32 rounded overflow-hidden border bg-base-200 flex items-center justify-center">
                {data.metadata?.image ? (
                  <img
                    src={ipfsToHttp(data.metadata.image)}
                    alt={data.metadata?.name || `#${data.tokenId.toString()}`}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <img src={placeholderImg} alt="placeholder" className="object-cover w-full h-full opacity-50" />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <h2 className="text-lg font-bold truncate">{data.metadata?.name || `Token #${data.tokenId.toString()}`}</h2>
                <p className="text-xs opacity-70 line-clamp-3">{data.metadata?.description || "Sin descripción"}</p>
                {data.tokenUri && (
                  <a
                    href={ipfsToHttp(data.tokenUri)}
                    target="_blank"
                    className="link link-primary text-xs break-all"
                  >
                    {data.tokenUri}
                  </a>
                )}
                {data.seller && (
                  <div className="text-[10px] opacity-70">Owner: {data.seller.slice(0,6)}...{data.seller.slice(-4)}</div>
                )}
              </div>
            </div>
            {error && <div className="alert alert-error text-xs">{error}</div>}
            {tx && <div className="alert alert-success text-xs break-all">Tx: {tx}</div>}
            <div className="divider my-2" />
      {data.isOwner ? (
              <div className="space-y-3">
                <label className="label text-xs">Precio (ETH)</label>
                <input
                  value={priceEth}
                  onChange={e => setPriceEth(e.target.value)}
                  type="number"
                  min="0"
                  step="0.0001"
                  className="input input-sm input-bordered w-full"
                />
                {approvalStatus !== "idle" && (
                  <div className="text-[10px] opacity-70">
                    {approvalStatus === "checking" && "Comprobando aprobación..."}
                    {approvalStatus === "sending" && "Enviando transacción de aprobación..."}
                    {approvalStatus === "waiting" && "Esperando confirmación de aprobación..."}
                    {approvalStatus === "already-approved" && "Ya aprobado"}
                    {approvalStatus === "done" && "Aprobado"}
                  </div>
                )}
                <button onClick={handleList} disabled={processing || data.listed} className="btn btn-primary btn-sm w-full">
                  {processing ? <span className="loading loading-spinner loading-xs" /> : data.listed ? "Listado" : "Listar"}
                </button>
                <div>
                  <h3 className="text-xs font-semibold mt-4 mb-1">Ofertas recibidas</h3>
                  {loadingOffers && <div className="text-[10px]">Cargando ofertas...</div>}
                  {!loadingOffers && offers.length === 0 && <div className="text-[10px] opacity-60">No hay ofertas</div>}
                  <ul className="max-h-28 overflow-auto space-y-1">
                    {offers.map((of, idx) => {
                      const amount = of[1] ? formatEther(of[1]) : ""; // asumiendo struct (offerer, amount, expiration, active)
                      const active = of[3];
                      return (
                        <li key={idx} className="text-[10px] flex items-center gap-2 justify-between">
                          <span className="truncate max-w-[110px]" title={of[0]}>
                            {of[0].slice(0, 6)}...{of[0].slice(-4)}
                          </span>
                          <span>{amount} ETH</span>
                          {active && (
                            <button
                              className="btn btn-ghost btn-xs"
                              disabled={acceptingOffer === idx}
                              onClick={() => handleAcceptOffer(idx)}
                            >
                              {acceptingOffer === idx ? <span className="loading loading-spinner loading-xs" /> : "Aceptar"}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
        {data.listingId ? (
                  <>
          <div className="text-sm">Precio: <span className="font-bold">{data.price ? formatEther(data.price) : priceEth} ETH</span></div>
                    <button onClick={handleBuy} disabled={processing} className="btn btn-secondary btn-sm w-full">
                      {processing ? <span className="loading loading-spinner loading-xs" /> : "Comprar"}
                    </button>
                  </>
                ) : (
                  <div className="text-xs opacity-70">Este NFT no está listado actualmente.</div>
                )}
                {/* Ofertas (crear y ver) */}
                <div className="space-y-2 mt-4">
                  <h3 className="text-xs font-semibold">Ofertas</h3>
                  {loadingOffers && <div className="text-[10px]">Cargando ofertas...</div>}
                  {!loadingOffers && offers.length === 0 && <div className="text-[10px] opacity-60">No hay ofertas</div>}
                  <ul className="max-h-24 overflow-auto space-y-1">
                    {offers.map((of, idx) => {
                      const amount = of[1] ? formatEther(of[1]) : "";
                      return (
                        <li key={idx} className="text-[10px] flex justify-between">
                          <span className="truncate max-w-[90px]" title={of[0]}>
                            {of[0].slice(0, 6)}...{of[0].slice(-4)}
                          </span>
                          <span>{amount} ETH</span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="grid grid-cols-2 gap-2 items-end">
                    <div>
                      <label className="label text-[10px] p-0 mb-1">Monto (ETH)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.0001"
                        value={offerAmount}
                        onChange={e => setOfferAmount(e.target.value)}
                        className="input input-xs input-bordered w-full"
                      />
                    </div>
                    <div>
                      <label className="label text-[10px] p-0 mb-1">Horas</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={offerHours}
                        onChange={e => setOfferHours(e.target.value)}
                        className="input input-xs input-bordered w-full"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleMakeOffer}
                    disabled={makingOffer || !offerAmount}
                    className="btn btn-sm btn-primary w-full"
                  >
                    {makingOffer ? <span className="loading loading-spinner loading-xs" /> : "Hacer oferta"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default NFTModal;
