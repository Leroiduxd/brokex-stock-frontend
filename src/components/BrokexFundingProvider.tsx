"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import {
  getEmbeddedConnectedWallet,
  PrivyProvider,
  useCreateWallet,
  useLoginWithSiwe,
  usePrivy,
  useWallets,
  type User,
} from "@privy-io/react-auth";
import { getMainnetChains } from "@spicenet-io/spiceflow-core";
import { SpiceFlowProvider } from "@spicenet-io/spiceflow-ui";
import { defineChain, getAddress, type Address } from "viem";
import { base } from "viem/chains";
import { useAccount, useConfig, useSignMessage } from "wagmi";
import { getAccount } from "wagmi/actions";
import { BASE_RPC_URLS } from "../config/assets";

// Explicit source and destination transports are part of a routed external quote.
const rpcOverrides: Record<number, string> = {
  1: "https://ethereum-rpc.publicnode.com",
  56: "https://bsc-rpc.publicnode.com",
  137: "https://polygon-bor-rpc.publicnode.com",
  143: "https://rpc.monad.xyz",
  4114: "https://rpc.mainnet.citrea.xyz",
  4663: "https://rpc.mainnet.chain.robinhood.com",
  8453: BASE_RPC_URLS[0],
  42161: "https://arb1.arbitrum.io/rpc",
  99901: "https://rpc.elysium.kinetiq.xyz",
};
const chains = getMainnetChains().filter((chain) => rpcOverrides[chain.id]).map((chain) =>
  defineChain({
    id: chain.id,
    name: chain.displayName,
    nativeCurrency: chain.nativeCurrency,
    rpcUrls: { default: { http: [rpcOverrides[chain.id]] } },
    blockExplorers: { default: { name: "Explorer", url: chain.blockExplorer } },
  })
);
const supportedChainIds = chains.map((chain) => chain.id);

type FundingSession = {
  configured: boolean;
  authenticated: boolean;
  embeddedAddress?: Address;
  ready: boolean;
  authenticate: () => Promise<void>;
};

const unconfigured: FundingSession = {
  configured: false,
  authenticated: false,
  ready: true,
  async authenticate() { throw new Error("Cross-chain funding requires a configured Brokex wallet session."); },
};
const Session = createContext<FundingSession>(unconfigured);
export const useBrokexFundingSession = () => useContext(Session);

function FundingController({ children, session }: { children: ReactNode; session: FundingSession }) {
  return (
    <Session.Provider value={session}>
      <SpiceFlowProvider
        provider="privy"
        mode={session.authenticated ? "7702" : "ondemand"}
        appName="Brokex"
        network="mainnet"
        nativeChainId={base.id}
        supportedChainIds={supportedChainIds}
        rpcOverrides={rpcOverrides}
        apiUrl="https://tx-submission-api.spicenet.io"
      >
        {children}
      </SpiceFlowProvider>
    </Session.Provider>
  );
}

function hasExternalAccount(user: User | null, address?: Address) {
  return !!address && !!user?.linkedAccounts.some((account) =>
    account.type === "wallet" && account.chainType === "ethereum" &&
    account.walletClientType !== "privy" && account.address.toLowerCase() === address.toLowerCase()
  );
}

function SignedFundingSession({ children }: { children: ReactNode }) {
  const config = useConfig();
  const { address, chainId } = useAccount();
  const { ready, authenticated, user, logout } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const { generateSiweMessage, loginWithSiwe } = useLoginWithSiwe();
  const { signMessageAsync } = useSignMessage();
  const { createWallet } = useCreateWallet();
  const signing = useRef(false);
  const [signingIn, setSigningIn] = useState(false);
  const embedded = getEmbeddedConnectedWallet(wallets);
  const linked = authenticated && hasExternalAccount(user, address);
  const signerReady = linked && walletsReady && !!embedded && !!user?.linkedAccounts.some((account) =>
    account.type === "wallet" && account.walletClientType === "privy" &&
    account.address.toLowerCase() === embedded.address.toLowerCase()
  );

  async function authenticate() {
    if (signerReady) return;
    if (!address || !chainId) throw new Error("Connect your wallet to continue.");
    if (signing.current) throw new Error("Complete the wallet sign-in already in progress.");
    if (!ready) throw new Error("Wallet sign-in is unavailable. Try again when the session is ready.");
    signing.current = true;
    setSigningIn(true);
    const assertConnected = () => {
      if (getAccount(config).address?.toLowerCase() !== address.toLowerCase()) {
        throw new Error("Your connected wallet changed. Review the action again.");
      }
    };
    try {
      let signingUser = user;
      if (!linked) {
        if (authenticated) await logout();
        assertConnected();
        const message = await generateSiweMessage({ address: getAddress(address), chainId: `eip155:${chainId}` });
        assertConnected();
        const signature = await signMessageAsync({ account: address, message });
        assertConnected();
        signingUser = await loginWithSiwe({ message, signature });
      }
      assertConnected();
      if (!hasExternalAccount(signingUser, address)) throw new Error("Sign in with the connected wallet to continue.");
      if (!signingUser?.linkedAccounts.some((account) =>
        account.type === "wallet" && account.chainType === "ethereum" && account.walletClientType === "privy"
      )) await createWallet();
    } finally {
      signing.current = false;
      setSigningIn(false);
    }
  }

  return <FundingController session={{ configured: true, ready: ready && walletsReady && !signingIn, authenticated: signerReady, embeddedAddress: signerReady ? getAddress(embedded.address) : undefined, authenticate }}>{children}</FundingController>;
}

export function BrokexFundingProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
  if (!appId) return <>{children}</>;
  return (
    <PrivyProvider appId={appId} config={{
      defaultChain: base,
      supportedChains: chains,
      loginMethods: ["wallet"],
      // Brokex connects the injected wallet. Privy only needs to recognize it for SIWE.
      appearance: { walletList: ["detected_ethereum_wallets"] },
      // The existing RainbowKit connection signs in via SIWE. Provision its signer
      // in that action, so a visit or a direct USDC transaction needs no login.
      embeddedWallets: { ethereum: { createOnLogin: "off" }, showWalletUIs: false },
    }}>
      <SignedFundingSession>{children}</SignedFundingSession>
    </PrivyProvider>
  );
}
