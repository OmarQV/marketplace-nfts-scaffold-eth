"use client";

import React, { useState } from "react";
import {
  ensureApproval,
  getMarketplaceAddress,
  listItem,
  marketplaceAbi,
  writeWithGas,
} from "../../../services/web3/marketplaceClient";
import { Address } from "viem";
import { useAccount, useChainId } from "wagmi";
import { notification } from "~~/utils/scaffold-eth/notification";

interface ListNFTFormProps {
  defaultContract?: Address;
  onListed?: (listingId: string) => void;
}

export const ListNFTForm: React.FC<ListNFTFormProps> = ({ defaultContract, onListed }) => {
  const { address } = useAccount();
  const chainId = useChainId();
  const [nftContract, setNftContract] = useState<Address | "">(defaultContract || "");
  const [tokenId, setTokenId] = useState("");
  const [priceEth, setPriceEth] = useState("0.01");
  const [loading, setLoading] = useState(false);
  const [approvalDone, setApprovalDone] = useState<boolean | null>(null);
  const [gasPreview, setGasPreview] = useState<{ gas: bigint; gasPrice: bigint; totalEth: string } | null>(null);
  const [simulating, setSimulating] = useState(false);

  const simulateGas = async () => {
    if (!nftContract || !tokenId || !priceEth) return;
    try {
      setSimulating(true);
      const gasResult = await writeWithGas({
        chainId,
        address: getMarketplaceAddress(chainId),
        abi: marketplaceAbi,
        functionName: "listItem" as any,
        args: [nftContract, BigInt(tokenId), BigInt(Math.floor(Number(priceEth) * 1e18))],
      });
      const total = (Number(gasResult.gas) * Number(gasResult.gasPrice)) / 1e18;
      setGasPreview({ gas: gasResult.gas, gasPrice: gasResult.gasPrice, totalEth: total.toFixed(6) });
    } catch (e) {
      console.warn("Simulación gas falló", e);
      setGasPreview(null);
    } finally {
      setSimulating(false);
    }
  };

  const handleList = async (e: React.FormEvent) => {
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
      notification.loading("Creando listing");
      const txHash = await listItem({
        chainId,
        nftContract: nftContract as Address,
        tokenId: BigInt(tokenId),
        priceEth,
      });
      notification.success("Listing tx enviada");
      onListed?.(txHash);
      setTokenId("");
    } catch (err: any) {
      console.error(err);
      setApprovalDone(false);
      notification.error(err?.message || "Error al listar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h3 className="card-title mb-2">Listar NFT</h3>
        <p className="text-sm opacity-70 mb-4">Aprueba el marketplace y fija un precio para listar tu NFT.</p>
        <form onSubmit={handleList} className="space-y-4">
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
              <span className="label-text">Precio (ETH)</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.0001"
              value={priceEth}
              onChange={e => setPriceEth(e.target.value)}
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
                gwei | Coste aprox: {gasPreview.totalEth} ETH
              </div>
            )}
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? <span className="loading loading-spinner" /> : "Listar NFT"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ListNFTForm;
