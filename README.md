# Smart Contract-Based Freelance Payment Escrow System

A full-stack educational Web3 dApp that demonstrates how a client and freelancer can use an Ethereum smart contract to lock payment, track work progress, release funds after approval, refund an unstarted project, and escalate disagreements to an arbitrator.

> **Portfolio goal:** demonstrate Solidity, Ethereum state management, access control, secure ETH transfers, automated testing, Ethers.js integration, React UI design, local blockchain simulation, and GitHub-ready documentation without requiring real cryptocurrency.

## Overview
Traditional freelance payments rely on trust or a platform acting as middleman. In this project the smart contract becomes the escrow: agreed ETH is deposited into contract storage, cannot be directly withdrawn by either party, and is released only when a valid state transition is executed.

## Problem Statement
A client may fear paying before receiving acceptable work, while a freelancer may fear delivering work and not getting paid. A programmable escrow reduces this trust gap by making settlement rules transparent and enforceable on-chain.

## Objectives
- Create an escrow between a client and freelancer.
- Lock exactly the agreed ETH amount.
- Model the project lifecycle with explicit smart-contract states.
- Allow the freelancer to start and submit work.
- Allow the client to approve and release payment.
- Allow a pre-work cancellation/refund.
- Allow either project party to raise a dispute.
- Allow an arbitrator to resolve a dispute using a percentage split.
- Protect settlement functions from reentrancy and invalid repeated actions.
- Provide automated Hardhat tests and a polished React/MetaMask dashboard.

## Industry Relevance
The same pattern is useful for freelance marketplaces, gig platforms, outsourcing contracts, digital-service marketplaces, remote work, B2B service agreements, milestone payments, and some cross-border settlement workflows. Business benefits include reduced trust dependency, transparent rules, automated settlement, auditable transactions, and lower reliance on manual payment handling.

## Technology Stack
| Layer | Technology | Purpose |
|---|---|---|
| Blockchain | Ethereum-compatible network | Transaction/state execution |
| Smart contract | Solidity 0.8.24 | Escrow business logic |
| Security utility | OpenZeppelin Contracts 5.6.1 | `ReentrancyGuard` |
| Development | Hardhat 2.29.1 | Compile, test, local node, deploy |
| Contract client | Ethers.js 6 | Wallet + contract calls |
| Frontend | React 18 + Vite | dApp dashboard |
| Wallet | MetaMask | Account signing |
| Simulation | Hardhat Local / Remix VM | Test ETH only |

## Smart Contract Architecture
```text
                         +---------------------+
                         |     Arbitrator      |
                         | resolveDispute()    |
                         +----------+----------+
                                    |
                                    v
+----------+   create/fund   +------+-------+   start/submit   +------------+
|  Client  | --------------> | Freelance    | <-------------- | Freelancer |
| approve  | <-------------- | Escrow       |  payment        |            |
| refund   |    events       | Smart Contract|  released      |            |
+----------+                 +------+-------+                 +------------+
                                    |
                                    v
                           Locked test ETH balance
```

## Actors
- **Client:** creates, funds, approves, cancels before work starts, or raises a dispute.
- **Freelancer:** starts work, submits work, or raises a dispute.
- **Arbitrator:** resolves disputed funded escrows. In the local demo, the deployer acts as arbitrator.

## Escrow Workflow
```text
CREATED -> FUNDED -> IN_PROGRESS -> SUBMITTED -> COMPLETED
   |          |            |             |
   |          +------------+-------------+--> DISPUTED -> COMPLETED / REFUNDED
   |
   +--> CANCELLED

FUNDED -> REFUNDED (client cancellation before work starts)
```

## Contract States
| State | Meaning | Typical actor/function |
|---|---|---|
| `CREATED` | Terms recorded, no ETH locked | Client: `createEscrow()` |
| `FUNDED` | Exact agreed ETH locked | Client: `fundEscrow()` |
| `IN_PROGRESS` | Freelancer accepted/start | Freelancer: `startWork()` |
| `SUBMITTED` | Delivery reference stored | Freelancer: `submitWork()` |
| `COMPLETED` | Payment settled to freelancer/full or partial | Client approval or arbitrator |
| `CANCELLED` | Unfunded project cancelled | Client |
| `DISPUTED` | Normal settlement frozen for arbitration | Client/Freelancer |
| `REFUNDED` | Funds returned to client | Client cancellation/arbitrator |

## Smart Contract Functions
- `createEscrow(freelancer, title, amount)` — creates an unfunded project.
- `fundEscrow(projectId)` — payable; requires exactly the agreed amount.
- `startWork(projectId)` — freelancer only.
- `submitWork(projectId, submission)` — freelancer only; stores a proof/reference string.
- `approveAndReleasePayment(projectId)` — client only; releases full escrow.
- `cancelAndRefund(projectId)` — client only; cancel CREATED or refund FUNDED before work begins.
- `raiseDispute(projectId)` — client or freelancer during funded active stages.
- `resolveDispute(projectId, freelancerSharePercent)` — arbitrator only; 0–100% split.
- `getEscrowDetails(projectId)` — read project data.
- `getContractBalance()` — read currently locked ETH.

## Events
`EscrowCreated`, `FundsDeposited`, `WorkStarted`, `WorkSubmitted`, `PaymentReleased`, `RefundIssued`, `EscrowCancelled`, `DisputeRaised`, and `DisputeResolved` provide an auditable transaction trail.

## Security Features
- OpenZeppelin `ReentrancyGuard` on all functions that transfer ETH.
- Checks-effects-interactions before external `call` transfers.
- Role modifiers using `msg.sender`.
- Exact funding amount validation.
- Explicit state validation on every lifecycle function.
- Deposit set to zero before settlement, preventing double payment.
- Zero-address, self-contract-party, amount, title, and submission validation.
- Direct ETH transfers to the contract are rejected; users must call `fundEscrow()`.

> This is an educational portfolio project, not an audited production escrow service. Production deployment would require professional security review, stronger dispute governance, emergency procedures, economic analysis, and broader testing.

## Folder Structure
```text
Smart-Contract-Freelance-Escrow/
├── contracts/FreelanceEscrow.sol
├── scripts/deploy.js
├── test/FreelanceEscrow.test.js
├── frontend/
│   ├── src/components/
│   ├── src/App.jsx
│   ├── src/styles.css
│   ├── src/contractAbi.js
│   └── src/deployment.json
├── docs/
├── reports/
├── screenshots/
├── .env.example
├── hardhat.config.js
├── package.json
└── README.md
```

## Installation
### Prerequisites
- Node.js 20 LTS or newer
- npm
- MetaMask browser extension (only required for the frontend)

### 1. Install smart-contract dependencies
```bash
npm install
```

### 2. Compile
```bash
npm run compile
```

### 3. Run automated tests
```bash
npm test
```

## Hardhat Local Simulation
Open **Terminal 1** in the project root:
```bash
npm run node
```

Keep it running. It prints 20 local test accounts and private keys.

Open **Terminal 2**:
```bash
npm run deploy:local
```

The deploy script automatically writes the contract address, ABI, network name and chain ID to `frontend/src/deployment.json`.

### MetaMask local network
Add a network with:
```text
Network name: Hardhat Local
RPC URL: http://127.0.0.1:8545
Chain ID: 31337
Currency symbol: ETH
```
Import one or more private keys printed by `npm run node`. **Use these local test keys only. Never reuse a real wallet private key.**

## Frontend Dashboard
Open **Terminal 3**:
```bash
cd frontend
npm install
npm run dev
```
Visit the local Vite address shown in the terminal (normally `http://localhost:5173`).

### Suggested demo accounts
- Hardhat Account #0 — arbitrator/deployer
- Hardhat Account #1 — client
- Hardhat Account #2 — freelancer

Switch MetaMask between accounts to see the dashboard automatically expose role-specific actions.

## Demo Scenario
1. Connect client account.
2. Create escrow with freelancer address and `1 ETH` agreed value.
3. Click **Fund escrow** and confirm `1 ETH` test transaction.
4. Switch to freelancer.
5. Click **Start work**.
6. Enter a delivery reference such as `ipfs://demo-proof` and submit.
7. Switch back to client.
8. Click **Approve & release**.
9. Verify the escrow becomes `Completed`, locked amount becomes `0`, and freelancer test balance increases.

### Refund scenario
Create and fund another escrow, then cancel it while still `FUNDED`. The state becomes `REFUNDED` and locked ETH returns to the client.

### Dispute scenario
Create/fund another escrow, raise a dispute as either party, switch to the arbitrator account, choose a freelancer percentage such as `60`, and resolve. The smart contract splits the escrow 60/40.

## Remix Simulation
See [`docs/REMIX_SIMULATION.md`](docs/REMIX_SIMULATION.md) for the exact click-by-click Remix VM workflow and screenshot checklist.

## Public Testnet (Optional)
Copy `.env.example` to `.env`, provide a Sepolia RPC URL and a **test-only** wallet private key, then:
```bash
npm run deploy:sepolia
```
No mainnet or real-money deployment is required for this project.

## Running Tests
The automated suite covers creation, invalid freelancer, exact/insufficient funding, authorized/unauthorized work start, submission, payment release, double-release prevention, refund, unauthorized refund, dispute, arbitrator split, and post-settlement contract balance.

See [`docs/TEST_CASES.md`](docs/TEST_CASES.md) for the test matrix.

## Sample Transactions to Record
For your report/screenshots, record transaction hashes for:
- deployment
- escrow creation
- deposit
- work start
- work submission
- payment approval/release
- refund
- dispute raise
- dispute resolution

## Screenshots
Use the filenames in [`screenshots/README.md`](screenshots/README.md). The checklist is intentionally aligned to recruiter/mentor proof: code, compile, deploy, contract address, on-chain actions, balances, events, tests, dashboard, GitHub and README.

## Results
The implementation demonstrates that escrow funds can be held separately from both parties and settled only through authorized state transitions. The frontend reads the same on-chain state and exposes actions based on the connected wallet's role.

## Limitations
- Single payment amount per escrow; no native milestone array.
- Arbitrator is a single immutable address.
- Work proof is a string; decentralized file storage is not integrated.
- ETH only; no ERC-20 stablecoin payment support.
- No upgradeability, DAO governance, oracle, identity/KYC, reputation, or service fees.
- Educational security model; no external audit.

## Future Improvements
- Multi-milestone escrow.
- ERC-20/stablecoin payments.
- IPFS/Filecoin delivery evidence.
- Multi-signature or decentralized dispute panel.
- Deadlines and automatic timeout/refund rules.
- Reputation scores and escrow history.
- Indexer/subgraph for scalable activity feeds.
- Production-grade monitoring and formal verification.

## Learning Outcomes
This project demonstrates Solidity syntax, structs, mappings, enums, modifiers, `msg.sender`, `msg.value`, `payable`, events, `require`, contract state, ETH balance handling, reentrancy protection, testing, local deployment, MetaMask signing, Ethers.js calls, and React-based dApp UI development.

## GitHub Upload
Recommended repository name:
```text
Smart-Contract-Freelance-Escrow
```

Recommended description:
> Blockchain-based freelance payment escrow system using Solidity smart contracts for secure fund locking, project approval, automated payment release, refunds, and dispute handling.

Recommended topics: `blockchain`, `solidity`, `smart-contract`, `ethereum`, `escrow`, `web3`, `hardhat`, `ethersjs`, `dapp`, `freelancing`.

```bash
git init
git add .
git commit -m "Initial project setup"
git branch -M main
git remote add origin <repository-url>
git push -u origin main
```

For a believable day-wise proof/commit plan, see [`docs/GITHUB_PROOF_PLAN.md`](docs/GITHUB_PROOF_PLAN.md).

## Documentation
- [`docs/PROJECT_GUIDE.md`](docs/PROJECT_GUIDE.md) — beginner-friendly explanation, concepts, architecture and phases.
- [`docs/TEST_CASES.md`](docs/TEST_CASES.md) — state transitions and testing matrix.
- [`docs/REMIX_SIMULATION.md`](docs/REMIX_SIMULATION.md) — virtual Remix walkthrough.
- [`docs/SECURITY_ANALYSIS.md`](docs/SECURITY_ANALYSIS.md) — threat analysis and mitigations.
- [`docs/GITHUB_PROOF_PLAN.md`](docs/GITHUB_PROOF_PLAN.md) — 10-day proof-building plan.
- [`docs/INTERVIEW_PREP.md`](docs/INTERVIEW_PREP.md) — exactly 10 predicted Q&As.
- [`docs/RUN_ON_WINDOWS.md`](docs/RUN_ON_WINDOWS.md) — beginner-friendly VS Code/PowerShell steps.
- [`reports/PROJECT_REPORT.md`](reports/PROJECT_REPORT.md) — submission-ready project report content.

## Author
**Tanisa Das**  
B.Tech CSE (AIML) — Student Web3 Portfolio Project

## License
MIT — see [`LICENSE`](LICENSE).
