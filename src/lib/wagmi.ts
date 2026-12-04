import {
  connectorsForWallets,
  type Wallet,
} from "@rainbow-me/rainbowkit";
import { createConfig, createConnector, http, fallback } from "wagmi";
import { base } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { BASE_RPC_URLS } from "../config/assets";

const METAMASK_ICON =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2228%22%20height%3D%2228%22%20fill%3D%22none%22%20viewBox%3D%220%200%2028%2028%22%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M0%200h28v28H0z%22%2F%3E%3Cg%3E%3Cpath%20fill%3D%22%23ff5c16%22%20d%3D%22m24.024%2023.824-4.846-1.434-3.655%202.172-2.55-.001-3.656-2.171-4.844%201.434L3%2018.88l1.473-5.488L3%208.751%204.473%203l7.569%204.496h4.413L24.024%203l1.473%205.751-1.473%204.64%201.473%205.488z%22%2F%3E%3Cpath%20fill%3D%22%23e34807%22%20d%3D%22m9.317%2022.39-4.844%201.434L3%2018.881h6.317zm9.863%200%204.844%201.434%201.473-4.943H19.18z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const BROWSER_WALLET_ICON =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2228%22%20height%3D%2228%22%20fill%3D%22none%22%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M0%200h28v28H0z%22%2F%3E%3Crect%20width%3D%2220%22%20height%3D%2216%22%20x%3D%224%22%20y%3D%226%22%20fill%3D%22%23174299%22%20rx%3D%223.5%22%2F%3E%3Cpath%20fill%3D%22%230E76FD%22%20d%3D%22M16%2014a3%203%200%200%201%203-3h4.4c.56%200%20.84%200%201.054.109a1%201%200%200%201%20.437.437C25%2011.76%2025%2012.04%2025%2012.6v2.8c0%20.56%200%20.84-.109%201.054a1%201%200%200%201-.437.437C24.24%2017%2023.96%2017%2023.4%2017H19a3%203%200%200%201-3-3Z%22%2F%3E%3Ccircle%20cx%3D%2219%22%20cy%3D%2214%22%20r%3D%221.25%22%20fill%3D%22%23A3D7FF%22%2F%3E%3C%2Fsvg%3E";

type InjectedEthereum = {
  isMetaMask?: boolean;
  isRabby?: boolean;
  isBraveWallet?: boolean;
  providers?: InjectedEthereum[];
};

function findProvider(flag: "isMetaMask" | "isRabby") {
  if (typeof window === "undefined") return undefined;
  const eth = (window as unknown as { ethereum?: InjectedEthereum }).ethereum;
  if (!eth) return undefined;
  if (Array.isArray(eth.providers)) {
    const match = eth.providers.find((p) => {
      if (flag === "isMetaMask") return p.isMetaMask && !p.isRabby && !p.isBraveWallet;
      return Boolean(p[flag]);
    });
    if (match) return match;
  }
  if (flag === "isMetaMask") {
    return eth.isMetaMask && !eth.isRabby ? eth : undefined;
  }
  return eth[flag] ? eth : undefined;
}

const metaMaskDirectWallet = (): Wallet => ({
  id: "metaMask",
  name: "MetaMask",
  rdns: "io.metamask",
  iconUrl: METAMASK_ICON,
  iconAccent: "#f6851a",
  iconBackground: "#fff",
  installed: typeof window !== "undefined" ? Boolean(findProvider("isMetaMask")) : undefined,
  downloadUrls: {
    chrome:
      "https://chrome.google.com/webstore/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn",
    browserExtension: "https://metamask.io/download",
  },
  extension: {
    instructions: {
      learnMoreUrl: "https://metamask.io/faqs/",
      steps: [
        {
          description: "Install the MetaMask browser extension.",
          step: "install",
          title: "Install MetaMask",
        },
        {
          description: "Create or import a wallet.",
          step: "create",
          title: "Setup wallet",
        },
        {
          description: "Refresh this page and click MetaMask again.",
          step: "refresh",
          title: "Refresh page",
        },
      ],
    },
  },
  createConnector: (walletDetails) =>
    createConnector((config) => ({
      ...injected({
        target: () => {
          const provider = findProvider("isMetaMask");
          const fallbackEth =
            typeof window !== "undefined"
              ? (window as unknown as { ethereum?: InjectedEthereum }).ethereum
              : undefined;
          return {
            id: "metaMask",
            name: "MetaMask",
            provider: (provider ?? fallbackEth) as never,
          };
        },
      })(config),
      ...walletDetails,
    })),
});

const browserInjectedWallet = (): Wallet => ({
  id: "injected",
  name: "Browser Wallet",
  iconUrl: BROWSER_WALLET_ICON,
  iconBackground: "#fff",
  installed:
    typeof window !== "undefined"
      ? Boolean((window as unknown as { ethereum?: unknown }).ethereum)
      : undefined,
  createConnector: (walletDetails) =>
    createConnector((config) => ({
      ...injected()(config),
      ...walletDetails,
    })),
});

const connectors = connectorsForWallets(
  [
    {
      groupName: "Recommended",
      wallets: [metaMaskDirectWallet, browserInjectedWallet],
    },
  ],
  {
    appName: "Brokex Terminal",
    projectId:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ||
      "brokex-base-terminal-v1",
  }
);

export const wagmiConfig = createConfig({
  connectors,
  chains: [base],
  transports: {
    [base.id]: fallback(BASE_RPC_URLS.map((url) => http(url))),
  },
  multiInjectedProviderDiscovery: true,
  ssr: true,
});
