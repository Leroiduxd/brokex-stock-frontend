import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { mock } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

// Run as a standalone Bun process. Replace the wallet I/O while mounting the
// actual provider and consuming the session exposed to the funding forms.
const owner = "0x00000000000000000000000000000000000000a1";
const other = "0x00000000000000000000000000000000000000b2";
const signer = "0x00000000000000000000000000000000000000c3";
let connected, user, embedded, sign, session, mode, events;

function walletUser(address, hasSigner = false) {
  const accounts = [{ type: "wallet", chainType: "ethereum", walletClientType: "injected", address }];
  if (hasSigner) accounts.push({ type: "wallet", chainType: "ethereum", walletClientType: "privy", address: signer });
  return { linkedAccounts: accounts };
}

mock.module("wagmi", () => ({
  useAccount: () => ({ address: connected, chainId: 8453 }),
  useConfig: () => ({}),
  useSignMessage: () => ({ signMessageAsync: sign }),
}));
mock.module("wagmi/actions", () => ({ getAccount: () => ({ address: connected }) }));
mock.module("@privy-io/react-auth", () => ({
  PrivyProvider({ children, config }) {
    assert.equal(config.embeddedWallets.showWalletUIs, false);
    return children;
  },
  getEmbeddedConnectedWallet: () => embedded,
  useWallets: () => ({ wallets: [], ready: true }),
  usePrivy: () => ({
    ready: true,
    authenticated: !!user,
    user,
    logout: async () => { events.push("logout"); user = null; },
  }),
  useLoginWithSiwe: () => ({
    async generateSiweMessage({ address, chainId }) {
      assert.equal(address.toLowerCase(), owner);
      assert.equal(chainId, "eip155:8453");
      events.push("challenge");
      return "SIWE fixture";
    },
    async loginWithSiwe({ message, signature }) {
      assert.equal(message, "SIWE fixture");
      assert.equal(signature, "fixture signature");
      events.push("login");
      user = walletUser(connected);
      return user;
    },
  }),
  useCreateWallet: () => ({
    async createWallet() {
      events.push("create signer");
      user = walletUser(connected, true);
      embedded = { address: signer };
    },
  }),
}));
mock.module("@spicenet-io/spiceflow-ui", () => ({
  SpiceFlowProvider({ children, ...props }) {
    mode = props.mode;
    for (const chain of props.supportedChainIds) assert.ok(props.rpcOverrides[chain]);
    return children;
  },
}));

const { BrokexFundingProvider, useBrokexFundingSession } = await import("../src/components/BrokexFundingProvider");
function Consumer() {
  session = useBrokexFundingSession();
  return null;
}
function render() {
  renderToStaticMarkup(<BrokexFundingProvider><Consumer /></BrokexFundingProvider>);
}
beforeEach(() => {
  process.env.NEXT_PUBLIC_PRIVY_APP_ID = "test";
  connected = owner;
  user = null;
  embedded = null;
  mode = null;
  events = [];
  sign = async ({ account, message }) => {
    assert.equal(account, owner);
    assert.equal(message, "SIWE fixture");
    events.push("sign");
    return "fixture signature";
  };
});

test("routing authenticates on request and reuses the connected wallet's signer", async () => {
  render();
  assert.equal(mode, "ondemand");
  assert.deepEqual(events, []);
  await session.authenticate();
  render();
  assert.equal(mode, "7702");
  assert.equal(session.authenticated, true);
  assert.equal(session.embeddedAddress.toLowerCase(), signer);
  await session.authenticate();
  assert.deepEqual(events, ["challenge", "sign", "login", "create signer"]);
});

test("switching external wallets requires the new wallet's signature", async () => {
  user = walletUser(other, true);
  embedded = { address: signer };
  render();
  assert.equal(mode, "ondemand");
  assert.equal(session.embeddedAddress, undefined);
  await session.authenticate();
  assert.deepEqual(events, ["logout", "challenge", "sign", "login", "create signer"]);
});

test("rejecting or switching accounts during signing cannot authorize the route", async () => {
  sign = async () => { throw new Error("User rejected signature"); };
  render();
  await assert.rejects(session.authenticate(), /rejected/);
  sign = async () => { connected = other; return "fixture signature"; };
  render();
  await assert.rejects(session.authenticate(), /wallet changed/);
  assert.deepEqual(events, ["challenge", "challenge"]);
});

test("without a Privy app ID the provider leaves the existing Brokex wallet flow mounted", () => {
  delete process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  render();
  assert.equal(session.configured, false);
  assert.equal(mode, null);
  assert.deepEqual(events, []);
});
