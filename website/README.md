# brokex protocol website

Independent React, TypeScript and Vite project. No trading app files, wallet connection, RPC or environment variables are required. The site uses the existing flat brokex protocol mark and market identifiers. Figtree and DM Sans are bundled from Fontsource variable packages under the SIL Open Font License.

## Local use

Use Node 24 and npm. In this directory, run `npm ci` once for a fresh checkout.

- `npm run dev -- --port 5186` starts the development server on http://127.0.0.1:5186/.
- `npm run build` checks TypeScript and creates the production site in `dist/`.
- `npm run preview -- --port 5187` serves the production build on http://127.0.0.1:5187/.
- `npm test` runs the math tests.
- `npm run test:browser` checks the preview in installed Chrome. Set PORT=5186 to target the dev server instead.
- `PORT=5187 node scripts/review.mjs 1440,900,top,mechanics 390,844,top,simulator` captures the selected sections into the local review folder.

## Waterfront animation

The hero uses the existing desktop and mobile illustrations. `src/harbor.ts` draws a transparent canvas over the matching image. The cloud masks, ferry outline and waterline use source pixels specific to bridge.webp and portrait.webp. Update those coordinates when changing artwork. A single animation loop runs at up to 30 fps while the hero is visible. The footer motion control and the system reduced-motion preference switch to the still artwork.

Run `PORT=5187 node scripts/harbor-test.mjs` to check playback, resizing, offscreen suspension and motion preferences in Chrome.

## Editing the site

`src/config.ts` defines APP_URL, the seven markets and the primary external destinations. `src/main.tsx` contains navigation, the waterfront opening, market links, illustrated guides, ecosystem logos, FAQs and closing section. `src/Product.tsx` implements the Vault paths. `src/TradeStory.tsx` and `src/story.css` implement the walkthrough and interactive trade example. `src/style.css` controls responsive layout and motion. Market and ecosystem logos enter in sequence and animate individually while visible. The footer has motion and optional audio controls. The site respects the system reduced-motion setting.

`src/Simulator.tsx` draws the chart and position breakdown. `src/math.ts` calculates gross results. Prices, leverage and Vault allocations are illustrative. Selecting another stock keeps the editable scenario. Take profit and stop loss are reference levels and do not assume execution. Gross results exclude fees, interest and slippage. Liquidation and net proceeds are not modeled.

## Art direction

The [reference homepage](https://spout.finance/) and [brand guide](https://spout.finance/brand/) informed the scale, palette and contrast between editorial illustration and interface. brokex protocol uses its own waterfront scene and stock-market imagery. The original source images and generation prompts are in `assets/`. Run `node scripts/art.mjs` to encode the WebP files in `public/art/`. Run `PORT=5186 node scripts/cover.mjs` with the dev server running to recreate the Open Graph image before building. The logo files are based on the existing app assets, with [SpiceNet’s public mark](https://spicenet.io/favicon.svg).

## Blender models and real-time interaction

The editable scenes are in `assets/blender/`. Each .blend includes an orthographic camera, studio lights, editable components and a transparent Cycles render setup. There are no external textures.

- `long.blend` contains a rising candlestick series and price ribbon.
- `short.blend` models the return of borrowed stock tokens as certificates going back into inventory.
- `vault.blend` contains the foundation, arcade, pediment and rotunda of the miniature exchange.

The overview loads the three Blender GLBs on approach. One WebGL canvas renders separate views for the candlesticks, stock certificates and exchange. Each model has its own moving parts in `src/cardScene.ts`. Hover and keyboard focus change the pose while links stay clickable. The original WebP renders remain visible when paused, with reduced motion or without WebGL 2. Run `PORT=5187 node scripts/cards-test.mjs` to check animation and fallback. Both the cards and the interactive Vault use `src/studio.ts` for their shared lighting and model loader.

In the Vault, `src/VaultModel.tsx` loads Three.js and the compressed GLB on approach. `src/vaultScene.ts` controls the camera, lighting, drag rotation and expansion of the four groups. Choose **Idle liquidity** to separate the levels, then **Long financing** to close them. These are illustrative views. The allocation bar and text explain the amounts. Drag horizontally or use the rotation button. The Cycles image remains available on devices without WebGL 2. Motion preferences suppress scroll effects and tweening.

Run `node scripts/vault-test.mjs` with the preview on port 5187 to test the brand, loading, rotation, tabs, dragging and static fallback.

### Recreating the sources

To regenerate the original files from the Python recipe, use Blender 5.3 in background mode. This overwrites the corresponding .blend, .png and raw .glb files, so retain any hand-edited versions separately. From the project root on macOS, run

```sh
for scene in long short vault
do
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/blender/models.py -- "$scene" 1100 36
done
node scripts/models.mjs
```

For manual edits in Blender, render and export the updated PNG and GLB into `assets/blender/`, keeping the Vault group names. Run only `node scripts/models.mjs` to compress the assets into `public/art/`. All mesh decoding runs locally.

## Market TV, onchain orders and protocol tower

Market TV uses an interactive CRT with seven channels. Click the Channel dial to cycle through stocks or drag it horizontally or vertically. Use Leverage to adjust the multiplier. Both dials also support arrow keys, Home and End. The power switch keeps your inputs intact. On phones, **Edit trade** reveals the input fields. Drag the chart vertically or use the price presets.

Run `PORT=5187 node scripts/tv-test.mjs` to check tuning, drag, keyboard shortcuts, the power switch, reduced motion and mobile editing.

`src/Orders.tsx` and `src/orders.css` illustrate limit entry, take profit and stop loss for a long. Each ticket follows the selected ticker and uses an independent hypothetical $100 starting point. The examples follow the order conditions in [BrokexRouter](https://github.com/Leroiduxd/brokex-base-stock-/blob/main/src/BrokexRouter.sol). They do not submit orders or claim guaranteed execution. The animation respects the motion preference. The section uses `#orders` and redirects initial visits to `#costs` there.

`src/Costs.tsx` keeps an optional simple interest estimate inside the simulator’s calculation details for long positions. It uses the simulated USDC loan, a user-supplied rate and a 365-day year. Gross P&L stays separate.

`src/Layers.tsx` maps nine explanations to the tower. Scroll down to advance one level at a time. Scrolling up moves the page immediately. Swipe horizontally on the model, use the arrows while focused or pick a level directly to revisit a layer. Small-height and reduced-motion views use direct controls. These scenes explain the product and do not initiate deposits or execute trades. [SpiceNet](https://spicenet.io/) funding methods depend on supported routes and location. The descriptions do not announce a partnership or guarantee universal card availability. [Base](https://www.base.org/blog/tokenized-stocks) provides the network, and Coinbase is an example of a B20 issuer. [Chainlink](https://docs.chain.link/data-streams/rwa-streams/us-equities) provides reference data. Check the actual app configuration before publishing.

`assets/blender/tower/` contains nine self-contained Blender 5.3 scenes and their Cycles renders. The upper square of each tall render preserves the original framing. The lower gallery appears during the transition to the next level or on exit for the ninth model. On approach, the nine compressed GLBs load into a single Three.js canvas. The moving parts in `src/towerScene.ts` run only in view. The camera, studio lights and AgX settings in the original scenes define the appearance of the tower. `assets/blender/tower_light.py` isolates the deck and moving parts in Cycles while retaining indirect light and shadows. `src/towerLight.ts` projects these passes at the original orthographic camera angle. The dome and changing water levels sample their lighting in camera space. The wheel, orbits, oracle and glass walls use material captures from the same studio. Contact shadows are baked at representative poses. Rebuild the light maps when changing a model, its materials or the camera. The price pulses, candles and tank levels are illustrations. No account data or price feed is used. Devices without WebGL 2 keep the Cycles renders. Reduced motion uses static images and direct controls. To regenerate the original tower scenes, back up any manual edits first. Run these commands from the site root.

```sh
for i in 1 2 3 4 5 6 7 8 9
do
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/blender/tower.py -- "$i" 980 22
done
node scripts/tower.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/blender/tower_rig.py
node scripts/tower-rig.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/blender/tower_light.py
node scripts/tower-light.mjs
```

`PORT=5187 node scripts/interactive-test.mjs` exercises the TV, onchain order examples, nine layers, scroll, swipe and reduced-motion layout in local Chrome. Test inputs, including the example rate, are hypothetical.

## What the protocol holds

The Long and Short buttons in `#compare` share the walkthrough’s direction. The wallet illustrates stock tokens for a long and USDC for a short. It displays no balances and makes no live requests. LongManager pools tokens and can lend some to ShortManager. The issuer determines the rights a token carries.

- [Long purchases](https://github.com/Leroiduxd/brokex-base-stock-/blob/main/src/LongManager.sol#L201-L246) and [token lending](https://github.com/Leroiduxd/brokex-base-stock-/blob/main/src/LongManager.sol#L572-L605)
- [Short collateral](https://github.com/Leroiduxd/brokex-base-stock-/blob/main/src/ShortManager.sol#L180-L230)
- [CFDs](https://moneysmart.gov.au/complex-investment-products/contracts-for-difference-cfds) and [perpetual futures](https://help.coinbase.com/en-bm/coinbase/derivatives/global-derivatives-glossary)

## Trade walkthrough and interactive trade example

The carousel in `#positions` takes its presentation cue from [Apple’s highlights gallery](https://www.apple.com/airpods-pro/). Each scene advances after 7.8 seconds in view. Pause, choose a chapter, swipe horizontally, or use the arrow controls. The direction also updates the contract and the example at `#compare`.

- `src/coins.ts` builds the coins, rim details and chart bars in Three.js. Run `PORT=5186 node scripts/posters.mjs` with the dev server running to capture six local WebP fallbacks. The initial render uses a poster until WebGL is ready.
- `src/wallet.ts` renders the 3D brokex wallet with the same coin meshes and materials as the walkthrough. Changing direction sends the coins inside before changing their faces. A second click reverses the motion in place. Use `PORT=5187 node scripts/posters.mjs --wallet` to refresh the two WebP fallbacks.
- Run `PORT=5187 node scripts/story-test.mjs` to check animation, playback controls, swipe and fallback rendering. Run `PORT=5187 node scripts/custody-test.mjs` to check the contract links, both wallet views, comparison and FAQ. Both use local Chrome.
