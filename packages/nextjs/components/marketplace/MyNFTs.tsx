"use client";
import React from "react";
import { useAccount, useReadContract, usePublicClient, useChainId } from "wagmi";
import deployedContracts from "~~/contracts/deployedContracts";
import { ipfsToHttp } from "~~/services/web3/marketplaceClient";
import { decodeEventLog } from "viem";
import NFTModal from "./NFTModal";

interface NFTItem { tokenId: string; image?: string; name?: string; description?: string; }

export const MyNFTs: React.FC = () => {
  const { address } = useAccount();
  const active = useChainId();
  const chainId = active || 11155111;
  const myToken = (deployedContracts as any)?.[chainId]?.MyToken;
  const publicClient = usePublicClient();
  const totalSupply = useReadContract({
    address: myToken?.address,
    abi: myToken?.abi,
    functionName: "totalSupply",
    query: { enabled: !!myToken?.address },
  });

  const [nfts, setNfts] = React.useState<NFTItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [needsApproval, setNeedsApproval] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedTokenId, setSelectedTokenId] = React.useState<bigint | null>(null);
  const [recentIds, setRecentIds] = React.useState<Set<string>>(new Set());

  const loadOwned = React.useCallback(async () => {
    if (!address || !myToken?.address || !publicClient) return;
    setLoading(true);
    try {
      // aprobación marketplace
      try {
        const marketplaceAddr = (deployedContracts as any)?.[chainId]?.NFTMarketplace?.address;
        if (marketplaceAddr) {
          const approved = await publicClient.readContract({
            address: myToken.address,
            abi: myToken.abi,
            functionName: "isApprovedForAll",
            args: [address, marketplaceAddr],
          });
          setNeedsApproval(!approved);
        }
      } catch {}
      // tokenIds via logs
      let tokenIds: bigint[] = [];
      try {
        const logs = await publicClient.getLogs({ address: myToken.address, fromBlock: 0n });
        const seen = new Set<string>();
        for (const log of logs) {
          try {
            const parsed: any = decodeEventLog({ abi: myToken.abi as any, data: log.data, topics: log.topics });
            if (parsed.eventName === "TokenMinted" || (parsed.eventName === "Transfer" && parsed.args?.from === "0x0000000000000000000000000000000000000000")) {
              const t = (parsed.args?.tokenId ?? parsed.args?.tokenID) as bigint;
              if (t !== undefined) seen.add(t.toString());
            }
          } catch {}
        }
        tokenIds = Array.from(seen).map(s => BigInt(s));
      } catch {
        if (totalSupply.data) {
          const supply = Number(totalSupply.data as bigint);
          tokenIds = Array.from({ length: supply }, (_, i) => BigInt(i));
        }
      }
      if (!tokenIds.length && totalSupply.data) {
        const supply = Number(totalSupply.data as bigint);
        tokenIds = Array.from({ length: supply }, (_, i) => BigInt(i));
      }
      // owners
      const concurrency = 10;
      const owned: bigint[] = [];
      for (let i = 0; i < tokenIds.length; i += concurrency) {
        const slice = tokenIds.slice(i, i + concurrency);
        const owners = await Promise.all(
          slice.map(tid =>
            publicClient
              .readContract({ address: myToken.address, abi: myToken.abi, functionName: "ownerOf", args: [tid] })
              .catch(() => null),
          ),
        );
        owners.forEach((o, idx) => {
          if (o && typeof o === "string" && o.toLowerCase() === address.toLowerCase()) owned.push(slice[idx]);
        });
      }
      // metadata
      const items: NFTItem[] = [];
      for (let i = 0; i < owned.length; i += concurrency) {
        const slice = owned.slice(i, i + concurrency);
        const metas = await Promise.all(
          slice.map(async tid => {
            try {
              const uri = (await publicClient.readContract({
                address: myToken.address,
                abi: myToken.abi,
                functionName: "tokenURI",
                args: [tid],
              })) as string;
              const metaUrl = ipfsToHttp(uri);
              const meta = await fetch(metaUrl).then(r => r.json()).catch(() => ({}));
              return { tokenId: tid.toString(), image: ipfsToHttp(meta.image), name: meta.name, description: meta.description };
            } catch {
              return { tokenId: tid.toString() };
            }
          }),
        );
        items.push(...metas);
      }
      setNfts(items.sort((a, b) => Number(a.tokenId) - Number(b.tokenId)));
    } finally {
      setLoading(false);
    }
  }, [address, myToken?.address, myToken?.abi, publicClient, chainId, totalSupply.data]);

  const refresh = React.useCallback(() => { void loadOwned(); }, [loadOwned]);

  React.useEffect(() => { loadOwned(); }, [loadOwned]);

  // Real-time subscription
  React.useEffect(() => {
    if (!publicClient || !myToken?.address || !address) return;
    const unwatch = publicClient.watchContractEvent({
      address: myToken.address,
      abi: myToken.abi,
  onLogs: logs => {
        for (const log of logs) {
          try {
            const parsed: any = decodeEventLog({ abi: myToken.abi as any, data: log.data, topics: log.topics });
            if (parsed.eventName === "TokenMinted" && parsed.args?.to?.toLowerCase() === address.toLowerCase()) {
              const tid = (parsed.args.tokenId as bigint).toString();
              if (nfts.some(n => n.tokenId === tid)) return; // already exists
      setRecentIds(prev => new Set([...Array.from(prev).filter(x => x !== tid), tid]));
      setNfts(prev => prev.concat({ tokenId: tid }));
              (async () => {
                try {
                  const uri = (await publicClient.readContract({
                    address: myToken.address,
                    abi: myToken.abi,
                    functionName: "tokenURI",
                    args: [parsed.args.tokenId as bigint],
                  })) as string;
                  const metaUrl = ipfsToHttp(uri);
                  const meta = await fetch(metaUrl).then(r => r.json()).catch(() => ({}));
                  setNfts(prev => prev.map(it => it.tokenId === tid ? { ...it, image: ipfsToHttp(meta.image), name: meta.name, description: meta.description } : it));
                } catch {}
              })();
            }
          } catch {}
        }
      },
    });
    return () => { try { unwatch?.(); } catch {} };
  }, [publicClient, myToken?.address, myToken?.abi, address, nfts]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Mis NFTs</h2>
      {!address && <div>Conecta tu wallet para ver tus NFTs.</div>}
      {loading && <div>Cargando...</div>}
      {needsApproval && <div className="alert alert-warning text-xs">Debes aprobar el marketplace para listar (se pedirá al intentar listar).</div>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {nfts.map(n => (
          <div key={n.tokenId} className={`card bg-base-100 shadow relative ${recentIds.has(n.tokenId) ? "ring-2 ring-primary" : ""}`}>
            {recentIds.has(n.tokenId) && (
              <span className="badge badge-primary absolute top-2 left-2 animate-pulse">Nuevo</span>
            )}
            {n.image && (
              <figure className="aspect-square overflow-hidden">
                <img src={ipfsToHttp(n.image)} alt={n.name || "nft"} className="object-cover w-full h-full" />
              </figure>
            )}
            <div className="card-body p-4">
              <h3 className="font-semibold text-sm">{n.name || `Token #${n.tokenId}`}</h3>
              {n.description && <p className="text-xs opacity-70 line-clamp-3">{n.description}</p>}
              <button
                className="btn btn-xs btn-primary mt-2"
                onClick={() => { setSelectedTokenId(BigInt(n.tokenId)); setModalOpen(true); }}
              >
                Listar
              </button>
            </div>
          </div>
        ))}
      </div>
      {selectedTokenId !== null && (
        <NFTModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          tokenId={selectedTokenId}
          nftContract={myToken?.address}
          refresh={refresh}
        />
      )}
    </div>
  );
};
