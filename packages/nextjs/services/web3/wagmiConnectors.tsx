import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import { coinbaseWallet, ledgerWallet, metaMaskWallet, rainbowWallet, safeWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
// NOTE: burner wallet temporalmente deshabilitado: implementación actual no expone getChainId() y causa error
// import { rainbowkitBurnerWallet } from "burner-connector";
import scaffoldConfig from "~~/scaffold.config";

const runtimeHasWindow = typeof window !== "undefined";
const wallets = [
  metaMaskWallet,
  ...(runtimeHasWindow ? [walletConnectWallet] : []),
  ledgerWallet,
  coinbaseWallet,
  rainbowWallet,
  safeWallet,
  // burner eliminado por incompatibilidad getChainId
];

/**
 * wagmi connectors for the wagmi context
 */
export const wagmiConnectors = connectorsForWallets(
  [
    {
      groupName: "Supported Wallets",
      wallets,
    },
  ],

  {
    appName: "scaffold-eth-2",
    projectId: scaffoldConfig.walletConnectProjectId,
  },
);
