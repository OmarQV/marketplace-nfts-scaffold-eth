"use client";

import React, { useState } from "react";
import {
  createAuction,
  ensureApproval,
  getMarketplaceAddress,
  marketplaceAbi,
  writeWithGas,
} from "../../../services/web3/marketplaceClient";
import { Address } from "viem";
import { useAccount, useChainId } from "wagmi";
import { notification } from "~~/utils/scaffold-eth/notification";

interface CreateAuctionFormProps {
  defaultContract?: Address;
  onAuctionCreated?: (txHash: string) => void;
}

export const CreateAuctionForm: React.FC<CreateAuctionFormProps> = ({ defaultContract, onAuctionCreated }) => {
  const { address } = useAccount();
  const chainId = useChainId();
  const [nftContract, setNftContract] = useState<Address | "">(defaultContract || "");
  const [tokenId, setTokenId] = useState("");
  const [startingPrice, setStartingPrice] = useState("0.01");
  const [durationHours, setDurationHours] = useState("24");
  const [loading, setLoading] = useState(false);
  const [approvalDone, setApprovalDone] = useState<boolean | null>(null);
  const [gasPreview, setGasPreview] = useState<{ gas: bigint; gasPrice: bigint; totalEth: string } | null>(null);
  const [simulating, setSimulating] = useState(false);

  const simulateGas = async () => {
    if (!nftContract || !tokenId || !startingPrice || !durationHours) return;
    try {
      setSimulating(true);
      const seconds = parseInt(durationHours) * 3600;
      const gasResult = await writeWithGas({
        chainId,
        address: getMarketplaceAddress(chainId),
        abi: marketplaceAbi,
        functionName: "createAuction" as any,
        args: [nftContract, BigInt(tokenId), BigInt(Math.floor(Number(startingPrice) * 1e18)), BigInt(seconds)],
      });
      const total = (Number(gasResult.gas) * Number(gasResult.gasPrice)) / 1e18;
      setGasPreview({ gas: gasResult.gas, gasPrice: gasResult.gasPrice, totalEth: total.toFixed(6) });
    } catch (e) {
      console.warn("Gas sim failed", e);
      setGasPreview(null);
    } finally {
      setSimulating(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      notification.error("Conecta tu wallet");
      return;
    }
    if (chainId !== 11155111) {
      notification.warning("Cambia a Sepolia");
      return;
    }
    if (!nftContract || !tokenId) {
      notification.warning("Completa campos");
      return;
    }

    try {
      setLoading(true);
      notification.loading("Revisando aprobación");
      const approval = await ensureApproval({ chainId, nftContract: nftContract as Address });
      setApprovalDone(true);
      if (!approval.alreadyApproved) {
        notification.info("Aprobación concedida");
      }
      notification.loading("Creando subasta");
      const seconds = parseInt(durationHours) * 3600;
      const txHash = await createAuction({
        chainId,
        nftContract: nftContract as Address,
        tokenId: BigInt(tokenId),
        startingPriceEth: startingPrice,
        durationSeconds: seconds,
      });
      notification.success("Subasta tx enviada");
      onAuctionCreated?.(txHash);
      setTokenId("");
    } catch (err: any) {
      console.error(err);
      setApprovalDone(false);
      notification.error(err?.message || "Error al crear subasta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h3 className="card-title mb-2">Crear Subasta</h3>
        <p className="text-sm opacity-70 mb-4">Aprueba el marketplace, fija precio inicial y duración.</p>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Contrato NFT</span>
            </label>
            <input
              type="text"
              value={nftContract}
              onChange={e => setNftContract(e.target.value as Address)}
              placeholder="0x..."
              className="input input-bordered"
              required
            />
          </div>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Token ID</span>
            </label>
            <input
              type="number"
              min="0"
              value={tokenId}
              onChange={e => setTokenId(e.target.value)}
              className="input input-bordered"
              required
            />
          </div>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Precio inicial (ETH)</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.0001"
              value={startingPrice}
              onChange={e => setStartingPrice(e.target.value)}
              className="input input-bordered"
              required
            />
          </div>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Duración (horas)</span>
            </label>
            <input
              type="number"
              min="1"
              value={durationHours}
              onChange={e => setDurationHours(e.target.value)}
              className="input input-bordered"
              required
            />
          </div>
          {approvalDone !== null && (
            <div className={`alert ${approvalDone ? "alert-success" : "alert-error"} mt-2 py-2`}>
              {approvalDone ? "Aprobado" : "No aprobado"}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={simulateGas}
              disabled={simulating || loading}
              className="btn btn-sm btn-outline w-full"
            >
              {simulating ? <span className="loading loading-spinner loading-xs" /> : "Simular Gas"}
            </button>
            {gasPreview && (
              <div className="text-xs opacity-70">
                Gas estimado: {gasPreview.gas.toString()} | GasPrice: {(Number(gasPreview.gasPrice) / 1e9).toFixed(2)}{" "}
                gwei | Coste: {gasPreview.totalEth} ETH
              </div>
            )}
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? <span className="loading loading-spinner" /> : "Crear Subasta"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateAuctionForm;
