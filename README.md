# PayKey v1.0 Demo Release

Live demo: https://thienducst97.github.io/PayKey/#dashboard

## Presentation (3 minutes)
1. Open Dashboard; explain the distinction between simulated CKB and Fiber Testnet.
2. Select a sample product and open Live Testnet checkout.
3. Prepare both nodes. Existing funded channels are reused. If necessary, fund the displayed Testnet addresses and open channels explicitly.
4. Create an encrypted offer, verify the displayed amount (1 Testnet CKB, maximum fee 1 Testnet CKB), and confirm payment.
5. Wait for verified settlement, download the decrypted file and export receipt metadata.
6. Open Transactions or reload checkout to recover the purchase without sending payment again.

## Release verification (2026-12-11)
- 10 automated tests passed.
- Published v0.8 browser checkout successfully settled 1 Testnet CKB for AI Automation Kit, fee 100000 shannons (0.001 CKB).
- Payment hash: 2d0a40e9077e38178df436d03bcb6ab547162aafeaf41052167a7557d8c79381.
- Authenticated decryption and post-reload recovery observed; dashboard and history recorded verified settlement.
- Download and receipt export controls exercised; downloaded content was not independently inspected.

## Limitations
This is a proof of concept, not a secure production marketplace. Buyer and seller run in the same browser; sample plaintext and seller keys are accessible locally. Testnet keys and receipts are browser-local. Do not clear site data while channels are funded. Never use Mainnet or confidential files. Uploaded products are local to one browser, with a 1 MiB live checkout limit and fixed Testnet price. Receipt metadata is not independent on-chain proof; Fiber payments are off-chain. Public peer and faucet availability can vary.

## Earlier milestones
# PayKey Demo

Dependency-free static proof of concept. Node 22+ for tests and local server.

- npm test
- npm start → http://127.0.0.1:4173
- GitHub Pages: push files to main; Settings > Pages > Source > GitHub Actions; run Deploy PayKey Demo.
- Only site/ is published. No accounts, backend or API credentials.

Demo wallet is initialized with 10,000 virtual CKB. Buy a sample, choose a settlement scenario, then download the genuinely decrypted file. Seller Studio stores encrypted local uploads in IndexedDB. Wallet and history live in localStorage. Reset from wallet menu. Purchases can be repeated with fresh invoices; reopening a paid invoice is not supported.

Security boundary: simulation only. The buyer and seller share one browser; sample source and seller encryption keys are accessible to browser inspection. This is not payment enforcement, a real Fiber invoice, a real wallet, or secure production storage. Never upload confidential assets. Future Fiber adapter must use independent seller key custody, actual settlement verification and channel connectivity.

## Testnet Lab (v0.2)
JoyID Testnet connection and public RPC tip/capacity queries. No signing, sending or Fiber settlement. SDK pinned to @joyid/ckb 1.1.4 via jsDelivr; public RPC availability varies. Marketplace remains simulated.

## Fiber Testnet Lab v0.3

Requires two independently controlled FNN Testnet nodes with funded channels. No public RPC exposure. See https://www.fiber.world/docs/build/encrypted-data-payment for setup. Node 22+.

Seller creates a public offer using a local node:
    node fiber/cli.mjs offer http://127.0.0.1:8227 sample.txt offer.json

Buyer inspects the invoice using their own local FNN:
    node fiber/cli.mjs inspect http://127.0.0.1:8227 offer.json

Pay the invoice only using your Testnet Fiber wallet after verifying amount (1 CKB), receiver, network and fee. No real transfer is initiated by the static site or CLI. Recover after payment using the buyer node:
    node fiber/cli.mjs recover http://127.0.0.1:8227 offer.json decrypted.txt

Alternatively import the offer on Fiber Lab and enter the buyer node's payment preimage. Browser verification checks possession of the preimage and authenticated encryption, not independent settlement. CLI requires successful get_payment plus valid preimage. Never share preimages publicly. Test fixtures do not prove real node interoperability.

## Sponsored Fiber checkout

Run one service instance on the same host as two funded Fiber Testnet nodes with an active payment route. Bind both RPC servers to loopback and keep the order directory on persistent private storage. The checkout service listens on loopback port 4180. Publish it behind an HTTPS reverse proxy on a dedicated origin, then link that URL from GitHub Pages. Before public use, configure rate limiting at the proxy and verify a complete payment with the funded nodes. The service permits 20 reserved attempts by default and caps the routing fee at 0.1 Testnet CKB per attempt. Use only Testnet nodes.

Set the following environment variables and run `node fiber/sponsored.mjs --serve`:

- PAYKEY_BUYER_RPC and PAYKEY_SELLER_RPC: distinct loopback FNN RPC URLs.
- PAYKEY_PUBLIC_ORIGIN: exact HTTPS origin, without a path. Use http://127.0.0.1:4180 for local testing.
- PAYKEY_ORDER_DIR: persistent directory for order records and attempt limits.
- PAYKEY_ORDER_LIMIT: optional maximum reserved attempts, 1 to 100.

Orders with an uncertain submission remain checkable by order ID. Inspect them on the buyer node before any operator intervention. Do not delete the order directory to retry an uncertain payment.

