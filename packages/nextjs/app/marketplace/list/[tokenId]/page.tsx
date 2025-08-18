"use client";
import React, { useState } from "react";
import deployedContracts from "~~/contracts/deployedContracts";
import { useAccount, useWriteContract, usePublicClient, useChainId } from "wagmi";

export default function ListNFTPage({ params }: { params: { tokenId: string } }) {
  const { address } = useAccount();
  const chainId = useChainId() || 11155111;
  const marketplace = (deployedContracts as any)?.[chainId]?.NFTMarketplace;
  const myToken = (deployedContracts as any)?.[chainId]?.MyToken;
  const publicClient = usePublicClient();
  const { writeContract, isPending } = useWriteContract();
  const [price, setPrice] = useState("0.01");
  const [tx, setTx] = useState(""), [error, setError] = useState("");
  const [approving, setApproving] = useState(false);
  const [needsApproval, setNeedsApproval] = useState(false);

  React.useEffect(() => {
    const check = async () => {
      if (!address || !myToken?.address || !marketplace?.address || !publicClient) return;
      try {
        const approved = await publicClient.readContract({
          address: myToken.address,
          abi: myToken.abi,
          functionName: "isApprovedForAll",
          args: [address, marketplace.address],
        });
        setNeedsApproval(!approved);
      } catch {}
    };
    check();
  }, [address, myToken?.address, myToken?.abi, marketplace?.address, publicClient]);

  const approve = async () => {
    if (!address) return setError("Conecta wallet");
    if (!myToken?.address || !marketplace?.address) return setError("Contratos no configurados");
    setError("");
    setApproving(true);
    try {
      writeContract(
        { address: myToken.address, abi: myToken.abi, functionName: "setApprovalForAll", args: [marketplace.address, true] },
        {
          onSuccess: hash => setTx(hash as string),
          onError: e => setError(e.message),
        },
      );
    } catch (e: any) {
      setError(e.message);
      setApproving(false);
    }
  };

  const list = () => {
    if (!address) return setError("Conecta wallet");
    if (!marketplace?.address || !myToken?.address) return setError("Contratos no configurados");
    if (needsApproval) return setError("Aprueba el marketplace primero");
    setError("");
    try {
      writeContract(
        {
          address: marketplace.address,
          abi: marketplace.abi,
          functionName: "listItem",
          args: [myToken.address, BigInt(params.tokenId), BigInt(Math.floor(parseFloat(price) * 1e18))],
        },
        {
          onSuccess: hash => setTx(hash as string),
          onError: e => setError(e.message),
        },
      );
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Listar NFT #{params.tokenId}</h1>
      {error && <div className="alert alert-error text-xs">{error}</div>}
      <label className="label text-xs">Precio (ETH)</label>
      <input value={price} onChange={e => setPrice(e.target.value)} className="input input-bordered w-full" />
      {needsApproval && (
        <button onClick={approve} disabled={approving || isPending} className="btn btn-warning w-full">
          {approving || isPending ? "Aprobando..." : "Aprobar Marketplace"}
        </button>
      )}
      {!needsApproval && (
        <button onClick={list} disabled={isPending} className="btn btn-primary w-full">
          {isPending ? "Firmando..." : "Listar"}
        </button>
      )}
      {tx && <div className="alert alert-success text-xs break-all">Tx: {tx}</div>}
      <p className="text-xs opacity-70">Necesitas haber aprobado transferencia si el marketplace la requiere (simplificado).</p>
    </div>
  );
}
