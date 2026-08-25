# Start Here

For the easiest full demo on Windows + VS Code:

1. Open this folder in VS Code.
2. Terminal 1:
   ```powershell
   npm install
   npm run compile
   npm test
   npm run node
   ```
   Keep `npm run node` running.
3. Terminal 2:
   ```powershell
   npm run deploy:local
   ```
4. Add MetaMask network: RPC `http://127.0.0.1:8545`, Chain ID `31337`.
5. Import Hardhat test Account #0, #1 and #2 private keys printed by Terminal 1.
6. Terminal 3:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
7. Open the Vite URL and use #1 as client, #2 as freelancer, #0 as arbitrator.

Detailed beginner steps: `docs/RUN_ON_WINDOWS.md`.
