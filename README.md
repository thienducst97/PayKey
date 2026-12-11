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

