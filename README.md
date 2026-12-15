# brokex-stock-frontend

## Spice Flow funding

For local integration testing, set `NEXT_PUBLIC_PRIVY_APP_ID` before building to enable the funding asset selector for vault deposits, market longs and additional long margin. Use Brokex’s own public Privy app ID, enable Ethereum wallet login, and allow the exact frontend origin in that app’s dashboard. With the variable unset, the existing Base USDC forms and RainbowKit connection work as before.

RainbowKit connects the funding wallet. On first use of a routed asset, the wallet signs in with Ethereum and Privy creates or reuses the linked embedded signer. The signed intent includes the Base USDC approval when needed and the Brokex call. After the user funds the route, the embedded wallet executes both calls in the final Base batch. The displayed net USDC accounts for the Spice Flow fee.

Routed market longs belong to the embedded signer. Positions shows both wallets and uses each position’s owner for margin, closing and close orders. Sign in again from Positions to restore the linked wallet after logout. Close proceeds are available through Withdraw trading proceeds. Vault deposits mint shares directly to the connected wallet, so existing redemptions use that wallet.

Direct Base USDC opens and deposits retain native execution. Margin on an existing external-wallet long also requires that wallet as the contract caller. These paths can still request external approvals and transaction signatures.

Before deploying a browser bundle, verify the SDK’s fallback transports on all supported chains with the integration owners. The current pin still falls back to its own endpoint when a host transport fails.

### Local checks

Use Node 22. The committed lockfile retains the host’s existing React 19 and wagmi 3 resolutions. RainbowKit declares a wagmi 2 peer and the SDK declares React 18, so install the frozen tree with the same peer resolution used to generate it.

```sh
npm ci --legacy-peer-deps --ignore-scripts
npm run build
bun test ./scripts/test-funding-session.jsx
bun test src/components/OrderFunding.test.jsx src/components/vault/VaultFunding.test.jsx
bun scripts/test-funding-quote.mjs
bun scripts/test-funding-recovery.mjs
```

The fork scripts in `scripts/test-vault-funding-fork.mjs` and `scripts/test-long-funding-fork.mjs` exercise the deployed contracts locally. Each lists its required Anvil command.

The session test mounts the funding provider with wallet I/O fixtures. An allowlisted origin and live wallet session are needed to check Privy authentication and signing. Funded delivery, receipt ownership and a subsequent withdrawal or close require separate transaction verification.
