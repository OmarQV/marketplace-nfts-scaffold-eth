import abiMyTokenRaw from "../../contracts/abi_MyToken.json";
import abiMarketplaceRaw from "../../contracts/abi_NFTMarketplace.json";
// Rutas relativas porque el alias @ puede no estar configurado en tsconfig para estas importaciones JSON
import deployedContracts from "../../contracts/deployedContracts";
import { wagmiConfig } from "./wagmiConfig";
import { Address, decodeEventLog, parseEther } from "viem";
import { getPublicClient, getWalletClient } from "wagmi/actions";

// Intentar cargar ABIs generados (tipos) si existen
// @ts-ignore - el archivo se crea vía script generate:abi-types
// Carga opcional de tipos generados: si el archivo no existe (primera ejecución) evitamos romper el build SSR
let GeneratedMyTokenABI: any | undefined;
let GeneratedNFTMarketplaceABI: any | undefined;
// Carga dinámica envuelta para evitar require directo prohibido por lint.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import("../../types/abitype/generated")
  .then(mod => {
    GeneratedMyTokenABI = (mod as any).MyTokenABI;
    GeneratedNFTMarketplaceABI = (mod as any).NFTMarketplaceABI;
  })
  .catch(() => {});

// Simple singleton accessor
export const getContracts = (chainId: number = 31337) => {
  const net = (deployedContracts as any)[chainId];
  if (!net) throw new Error("Chain not supported in deployedContracts mapping");
  return net;
};

// ---------------- IPFS Gateway Helpers ----------------
const DEFAULT_GATEWAYS = [
  process.env.NEXT_PUBLIC_IPFS_PRIMARY_GATEWAY || "https://cloudflare-ipfs.com/ipfs/",
  "https://ipfs.io/ipfs/",
  "https://gateway.pinata.cloud/ipfs/",
];

export function ipfsToHttp(uri: string): string {
  if (!uri) return uri;
  if (!uri.startsWith("ipfs://")) return uri;
  const cidPath = uri.replace("ipfs://", "");
  return DEFAULT_GATEWAYS[0] + cidPath;
}

async function fetchIpfsJson(uri: string): Promise<any | undefined> {
  if (!uri) return undefined;
  if (!uri.startsWith("ipfs://")) {
    try {
      return await fetch(uri).then(r => r.json());
    } catch {
      return undefined;
    }
  }
  const cidPath = uri.replace("ipfs://", "");
  for (const base of DEFAULT_GATEWAYS) {
    try {
      const res = await fetch(base + cidPath, { cache: "force-cache" });
      if (res.ok) return await res.json();
    } catch {
      // try next gateway
    }
  }
  return undefined;
}

export const getMarketplaceAddress = (chainId: number = 31337): Address => {
  // Placeholder until we add marketplace to deployedContracts
  const addr = (getContracts(chainId) as any).NFTMarketplace?.address;
  if (!addr) throw new Error("NFTMarketplace address missing for chain");
  return addr as Address;
};

// Normalización simple de ABIs exportadas por forge.
function normalizeAbi(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  // Si es objeto estilo tabla, no sirve directamente; retornamos array vacío para evitar fallos.
  return [];
}
// Type guard para asegurar que una cadena es un bytes32 (0x + 64 hex)
function isBytes32String(v: unknown): v is `0x${string}` {
  return typeof v === "string" && /^0x[0-9a-fA-F]{64}$/.test(v);
}
export const marketplaceAbi = (
  GeneratedNFTMarketplaceABI ? GeneratedNFTMarketplaceABI : normalizeAbi(abiMarketplaceRaw)
) as any[];
export const myTokenAbi = (GeneratedMyTokenABI ? GeneratedMyTokenABI : normalizeAbi(abiMyTokenRaw)) as any[];

export const getMyTokenAddress = (chainId: number = 11155111): Address => {
  const addr = (getContracts(chainId) as any).MyToken?.address;
  if (!addr) throw new Error("MyToken address missing for chain");
  return addr as Address;
};

export async function listItem({
  chainId,
  nftContract,
  tokenId,
  priceEth,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
  priceEth: string;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const listingPrice = parseEther(priceEth);
  const data = await walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "listItem",
    args: [nftContract, tokenId, listingPrice],
  });
  return data;
}

// Variante que simula primero para recuperar el listingId (bytes32) devuelto por el contrato
export async function listItemWithSimulation({
  chainId,
  nftContract,
  tokenId,
  priceEth,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
  priceEth: string;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const publicClient = getPublicClient(wagmiConfig);
  const listingPrice = parseEther(priceEth);
  const account = walletClient.account?.address as Address;
  const { request, result } = await publicClient.simulateContract({
    account,
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "listItem",
    args: [nftContract, tokenId, listingPrice],
  });
  const hash = await walletClient.writeContract(request);
  // Extraer posible bytes32 (algunas versiones de viem / ABI podrían envolverlo en array)
  let candidate: unknown = result as unknown;
  if (Array.isArray(candidate)) candidate = candidate[0];
  if (!isBytes32String(candidate)) throw new Error("Valor devuelto no es bytes32 válido");
  return { transactionHash: hash, listingId: candidate };
}

export async function buyItem({
  chainId,
  listingId,
  valueEth,
}: {
  chainId: number;
  listingId: `0x${string}`;
  valueEth: string;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const value = parseEther(valueEth);
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "buyItem",
    args: [listingId],
    value,
  });
}

export async function fetchActiveListings(chainId: number) {
  const publicClient = getPublicClient(wagmiConfig);
  const listingIds: string[] = (await publicClient.readContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "getActiveListings",
    args: [],
  })) as any;
  // Parallel fetch listing structs
  const listings = await Promise.all(
    listingIds.map(id =>
      publicClient
        .readContract({
          address: getMarketplaceAddress(chainId),
          abi: marketplaceAbi,
          functionName: "listings",
          args: [id],
        })
        .then((res: any) => ({
          id,
          tokenId: res[0],
          nftContract: res[1],
          seller: res[2],
          price: res[3],
          active: res[4],
        })),
    ),
  );
  return listings;
}

// Token URI (only works for known MyToken or standard ERC721 with tokenURI)
export async function getTokenURI({
  chainId: _chainId, // renombrado para evitar warning no usado (reservado para futuras multi-chain caches)
  nftContract,
  tokenId,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
}) {
  void _chainId; // usage to satisfy lint (placeholder for future multi-chain caching)
  const publicClient = getPublicClient(wagmiConfig);
  try {
    const uri = (await publicClient.readContract({
      address: nftContract,
      abi: myTokenAbi,
      functionName: "tokenURI",
      args: [tokenId],
    })) as unknown as string;
    return uri;
  } catch {
    return undefined;
  }
}

export async function fetchListingWithMetadata(chainId: number, listing: any) {
  const tokenUri = await getTokenURI({ chainId, nftContract: listing.nftContract, tokenId: listing.tokenId });
  // Cache en memoria simple + localStorage
  let metadata: any;
  try {
    if (tokenUri) {
      const cacheKey = `meta:${chainId}:${listing.nftContract}:${listing.tokenId}`;
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem(cacheKey);
        if (cached) metadata = JSON.parse(cached);
      }
      if (!metadata) {
        metadata = await fetchIpfsJson(tokenUri);
        if (metadata && typeof window !== "undefined") {
          try { localStorage.setItem(cacheKey, JSON.stringify(metadata)); } catch {}
        }
      }
    }
  } catch {
    // ignore
  }
  return { ...listing, metadata, tokenUri };
}

export async function cancelListing({ chainId, listingId }: { chainId: number; listingId: `0x${string}` }) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "cancelListing",
    args: [listingId],
  });
}

// Offers
export async function getOffers({
  chainId,
  nftContract,
  tokenId,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
}) {
  const publicClient = getPublicClient(wagmiConfig);
  const offers = await publicClient.readContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "getActiveOffers",
    args: [nftContract, tokenId],
  });
  return offers as any[];
}

export async function acceptOffer({
  chainId,
  nftContract,
  tokenId,
  offerIndex,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
  offerIndex: number;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "acceptOffer",
    args: [nftContract, tokenId, BigInt(offerIndex)],
  });
}

// Auctions
export async function createAuction({
  chainId,
  nftContract,
  tokenId,
  startingPriceEth,
  durationSeconds,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
  startingPriceEth: string;
  durationSeconds: number;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "createAuction",
    args: [nftContract, tokenId, parseEther(startingPriceEth), BigInt(durationSeconds)],
  });
}

export async function fetchActiveAuctions(chainId: number) {
  const publicClient = getPublicClient(wagmiConfig);
  const auctionIds: string[] = (await publicClient.readContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "getActiveAuctions",
    args: [],
  })) as any;
  const auctions = await Promise.all(
    auctionIds.map(id =>
      publicClient
        .readContract({
          address: getMarketplaceAddress(chainId),
          abi: marketplaceAbi,
          functionName: "auctions",
          args: [id],
        })
        .then((a: any) => ({
          id,
          tokenId: a[0],
          nftContract: a[1],
          seller: a[2],
          startingPrice: a[3],
          highestBid: a[4],
          highestBidder: a[5],
          endTime: a[6],
          active: a[7],
          ended: a[8],
        })),
    ),
  );
  return auctions;
}

export async function endAuction({ chainId, auctionId }: { chainId: number; auctionId: `0x${string}` }) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "endAuction",
    args: [auctionId],
  });
}

export async function makeOffer({
  chainId,
  nftContract,
  tokenId,
  amountEth,
  expiration,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
  amountEth: string;
  expiration: bigint;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "makeOffer",
    args: [nftContract, tokenId, expiration],
    value: parseEther(amountEth),
  });
}

export async function placeBid({
  chainId,
  auctionId,
  amountEth,
}: {
  chainId: number;
  auctionId: `0x${string}`;
  amountEth: string;
}) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "placeBid",
    args: [auctionId],
    value: parseEther(amountEth),
  });
}

export async function withdrawFunds({ chainId }: { chainId: number }) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "withdraw",
    args: [],
  });
}

export async function getPendingWithdrawal({ chainId, user }: { chainId: number; user: Address }) {
  const publicClient = getPublicClient(wagmiConfig);
  const pending = (await publicClient.readContract({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    functionName: "pendingWithdrawals",
    args: [user],
  })) as unknown as bigint;
  return pending;
}

// Wrappers conservados para compatibilidad (deprecated)
export async function cancelListingWithId(args: { chainId: number; listingId: `0x${string}` }) {
  return cancelListing(args);
}

export async function endAuctionWithId(args: { chainId: number; auctionId: `0x${string}` }) {
  return endAuction(args);
}

// --- Event Watching & Activity ---
export function watchMarketplaceEvents({ chainId, onLogs }: { chainId: number; onLogs: (logs: any[]) => void }) {
  const publicClient = getPublicClient(wagmiConfig);
  return publicClient.watchContractEvent({
    address: getMarketplaceAddress(chainId),
    abi: marketplaceAbi,
    onLogs,
  });
}

export async function fetchRecentActivity({ chainId, fromBlock }: { chainId: number; fromBlock?: bigint }) {
  const publicClient = getPublicClient(wagmiConfig);
  const current = await publicClient.getBlockNumber();
  const start = fromBlock ?? (current > 5000n ? current - 5000n : 0n);
  const events = await publicClient.getLogs({
    address: getMarketplaceAddress(chainId),
    fromBlock: start,
    toBlock: current,
  });
  // Decodificar superficialmente
  const decoded = events
    .map(ev => {
      try {
        return decodeEventLog({ abi: marketplaceAbi as any, data: ev.data, topics: ev.topics });
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  return decoded as any[];
}

export async function computeStats({ chainId }: { chainId: number }) {
  const [listings, auctions] = await Promise.all([fetchActiveListings(chainId), fetchActiveAuctions(chainId)]);
  const floor = listings.length ? listings.map(l => l.price).reduce((a, b) => (a < b ? a : b)) : 0n;
  return { listingCount: listings.length, auctionCount: auctions.length, floorPrice: floor };
}

// Gas estimation generic helper
export async function writeWithGas<T extends string>({
  chainId: _chainId,
  address,
  abi,
  functionName,
  args,
  value,
}: {
  chainId: number;
  address: Address;
  abi: any;
  functionName: T;
  args: any[];
  value?: bigint;
}) {
  void _chainId;
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const publicClient = getPublicClient(wagmiConfig);
  const gas = await publicClient.estimateContractGas({ address, abi, functionName, args, value });
  const gasPrice = await publicClient.getGasPrice();
  const hash = await walletClient.writeContract({ address, abi, functionName, args, value, gas, gasPrice });
  return { hash, gas, gasPrice };
}

// Mint (MyToken)
export async function mintMyToken({ chainId, tokenURI, to }: { chainId: number; tokenURI: string; to?: Address }) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const account = walletClient.account?.address as Address;
  const target = to || account;
  // Si existe mintToSelf lo usamos (más simple) cuando minteamos para el propio usuario
  const fn = (!to || to === account) && myTokenAbi.find(f => f.name === "mintToSelf") ? "mintToSelf" : "safeMint";
  const args = fn === "mintToSelf" ? [tokenURI] : [target, tokenURI];
  const hash = await walletClient.writeContract({
    address: getMyTokenAddress(chainId),
    abi: myTokenAbi,
    functionName: fn as any,
    args: args as any,
  });
  // Esperar receipt y extraer tokenId del evento TokenMinted o Transfer (mint de 0x0)
  const publicClient = getPublicClient(wagmiConfig);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  let tokenId: bigint | undefined;
  for (const log of receipt.logs) {
    try {
      const parsed: any = decodeEventLog({ abi: myTokenAbi as any, data: log.data, topics: log.topics });
      if (parsed?.eventName === "TokenMinted") {
        tokenId = parsed.args?.tokenId as bigint;
        break;
      }
      if (parsed?.eventName === "Transfer" && parsed.args?.from === "0x0000000000000000000000000000000000000000") {
        tokenId = parsed.args?.tokenId as bigint;
        break;
      }
    } catch {
      /* ignore decode errors */
    }
  }
  return { transactionHash: hash, tokenId };
}

// Estimación de gas para mint (sin enviar tx)
export async function estimateMintGas({ chainId, tokenURI, to }: { chainId: number; tokenURI: string; to: Address }) {
  const publicClient = getPublicClient(wagmiConfig);
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const account = walletClient.account?.address as Address;
  const fn = to === account && myTokenAbi.find(f => f.name === "mintToSelf") ? "mintToSelf" : "safeMint";
  const args = fn === "mintToSelf" ? [tokenURI] : [to, tokenURI];
  const gas = await publicClient.estimateContractGas({
    address: getMyTokenAddress(chainId),
    abi: myTokenAbi,
    functionName: fn as any,
    args: args as any,
  });
  const gasPrice = await publicClient.getGasPrice();
  return { functionName: fn, args, gas, gasPrice };
}

// --- NFT Approval Helpers ---
export async function isApprovedForAll({
  chainId: _chainId,
  owner,
  operator,
  nftContract,
}: {
  chainId: number;
  owner: Address;
  operator: Address;
  nftContract: Address;
}) {
  void _chainId;
  const publicClient = getPublicClient(wagmiConfig);
  try {
    const approved = (await publicClient.readContract({
      address: nftContract,
      abi: myTokenAbi,
      functionName: "isApprovedForAll",
      args: [owner, operator],
    })) as unknown as boolean;
    return approved;
  } catch {
    return false;
  }
}

export async function setApprovalForAll({
  chainId: _chainId,
  operator,
  nftContract,
}: {
  chainId: number;
  operator: Address;
  nftContract: Address;
}) {
  void _chainId;
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  return walletClient.writeContract({
    address: nftContract,
    abi: myTokenAbi,
    functionName: "setApprovalForAll",
    args: [operator, true],
  });
}

export async function ensureApproval({ chainId, nftContract }: { chainId: number; nftContract: Address }) {
  const walletClient = await getWalletClient(wagmiConfig);
  if (!walletClient) throw new Error("Wallet client not available");
  const owner = walletClient.account?.address as Address;
  const operator = getMarketplaceAddress(chainId);
  const approved = await isApprovedForAll({ chainId, owner, operator, nftContract });
  if (approved) return { alreadyApproved: true };
  const hash = await setApprovalForAll({ chainId, operator, nftContract });
  const publicClient = getPublicClient(wagmiConfig);
  await publicClient.waitForTransactionReceipt({ hash });
  return { alreadyApproved: false, approvalTx: hash };
}

export async function ownerOfToken({
  chainId: _chainId,
  nftContract,
  tokenId,
}: {
  chainId: number;
  nftContract: Address;
  tokenId: bigint;
}) {
  void _chainId;
  const publicClient = getPublicClient(wagmiConfig);
  return publicClient.readContract({
    address: nftContract,
    abi: myTokenAbi,
    functionName: "ownerOf",
    args: [tokenId],
  }) as unknown as Promise<Address>;
}
