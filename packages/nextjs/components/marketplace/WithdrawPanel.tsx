"use client";

import React, { useCallback, useEffect, useState } from "react";
import { getPendingWithdrawal, withdrawFunds } from "../../services/web3/marketplaceClient";
import { formatEther } from "viem";
import { useAccount, useChainId } from "wagmi";
import { notification } from "~~/utils/scaffold-eth/notification";

const POLL_MS = 20000;

export const WithdrawPanel: React.FC = () => {
  const { address } = useAccount();
  const chainId = useChainId();
  const [amount, setAmount] = useState<bigint>(0n);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!address || chainId !== 11155111) return;
    try {
      const pending = await getPendingWithdrawal({ chainId, user: address });
      setAmount(pending);
    } catch (e) {
      console.error(e);
    }
  }, [address, chainId]);

  useEffect(() => {
    load();
    const iv = setInterval(load, POLL_MS);
    return () => clearInterval(iv);
  }, [load]);

  const handleWithdraw = async () => {
    if (amount === 0n) {
      notification.info("Nada que retirar");
      return;
    }
    try {
      setLoading(true);
      notification.loading("Retirando fondos...");
      await withdrawFunds({ chainId });
      notification.success("Retiro enviado");
      setTimeout(load, 5000);
    } catch (e: any) {
      notification.error(e?.message || "Error al retirar");
    } finally {
      setLoading(false);
    }
  };

  if (!address) return <div className="alert alert-info">Conecta tu wallet para ver fondos pendientes.</div>;
  if (chainId !== 11155111) return <div className="alert alert-warning">Cambia a Sepolia para gestionar fondos.</div>;

  return (
    <div className="card bg-base-100 shadow">
      <div className="card-body">
        <h3 className="card-title">Fondos Pendientes</h3>
        <p className="text-sm opacity-70">Ingresos de ventas, ofertas aceptadas y subastas terminadas.</p>
        <div className="mt-4 flex items-center gap-4">
          <div>
            <div className="text-xs uppercase text-gray-500">Disponible</div>
            <div className="text-2xl font-bold">{formatEther(amount)} ETH</div>
          </div>
          <button className="btn btn-primary ml-auto" disabled={loading || amount === 0n} onClick={handleWithdraw}>
            {loading ? <span className="loading loading-spinner"></span> : "Retirar"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default WithdrawPanel;
