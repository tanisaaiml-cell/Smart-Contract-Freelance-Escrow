# Project Report
## Smart Contract-Based Freelance Payment Escrow System

### Abstract
This project implements a blockchain-based freelance payment escrow system using Solidity. The system addresses payment trust between clients and freelancers by locking an agreed amount of ETH inside a smart contract and releasing it only through defined lifecycle rules. The implementation supports project creation, funding, freelancer work start/submission, client approval, secure payment release, pre-work refund, dispute escalation, and arbitrator-controlled fund splitting. Hardhat is used for local blockchain simulation, deployment and automated testing, while a React/Ethers.js/MetaMask dashboard provides an interactive dApp interface. The project uses test ETH only and is designed as an educational, industry-oriented portfolio implementation.

### 1. Introduction
Freelance transactions involve a two-sided trust problem. Clients may hesitate to pay before acceptable delivery, while freelancers may hesitate to work without payment assurance. Traditional platforms reduce this problem by holding funds as intermediaries, but this introduces platform dependency, administrative cost and centralized custody. Smart contracts provide a mechanism for encoding custody and settlement conditions into transparent blockchain logic.

### 2. Problem Statement
Design a decentralized escrow prototype in which a client can commit funds to a freelance project without directly transferring them to the freelancer, while ensuring that the freelancer can receive payment after valid approval and both parties have defined refund/dispute paths.

### 3. Objectives
The objectives are to model a freelance project as a smart-contract state machine, implement secure ETH custody and settlement, enforce actor permissions, produce auditable events, test both successful and invalid flows, demonstrate the contract through local/virtual simulation, and expose the workflow through a recruiter-friendly Web3 dashboard.

### 4. Existing Freelance Payment System
Existing freelance platforms normally accept funds through traditional payment rails and apply platform-specific release, refund and dispute policies. The user depends on the platform to custody money, maintain transaction records, enforce decisions and remain operational.

### 5. Problems in Traditional Escrow
Possible issues include centralized control, platform fees, cross-border friction, opaque internal settlement processes, account restrictions, and dependence on the intermediary. Traditional escrow can still provide important legal/customer-support value; this project does not claim that blockchain removes those needs.

### 6. Proposed Blockchain Solution
The proposed system stores project terms and ETH inside an Ethereum-compatible smart contract. The contract verifies the calling wallet, validates the project state and performs settlement only when rules are satisfied. Blockchain events provide a trace of actions such as funding, submission, payment release and dispute resolution.

### 7. Blockchain Architecture
```text
Client / Freelancer / Arbitrator
            |
         MetaMask
            |
        Ethers.js
            |
       React dApp
            |
  FreelanceEscrow.sol
            |
Hardhat Local / Sepolia Ethereum-compatible chain
```

### 8. Smart Contract Design
Each escrow contains an ID, title, client address, freelancer address, agreed amount, deposited amount, current state, creation timestamp and work-submission reference. A mapping stores projects by ID. The deployer-configured arbitrator address is immutable.

### 9. Actors
**Client:** creates/funds the escrow, approves submitted work, cancels before work starts, or raises a dispute.  
**Freelancer:** starts work, submits a proof/reference, or raises a dispute.  
**Arbitrator:** resolves a disputed escrow by selecting the freelancer share percentage.

### 10. Contract States
`CREATED`, `FUNDED`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`, `CANCELLED`, `DISPUTED`, and `REFUNDED` form the project lifecycle. Function-specific state checks prevent invalid transitions.

### 11. Functions
The main functions are `createEscrow`, `fundEscrow`, `startWork`, `submitWork`, `approveAndReleasePayment`, `cancelAndRefund`, `raiseDispute`, `resolveDispute`, `getEscrowDetails`, and `getContractBalance`.

### 12. Algorithm / Business Logic
**Normal flow:** create -> fund exact amount -> freelancer starts -> freelancer submits -> client approves -> deposit set to zero -> state completed -> ETH transferred to freelancer.  
**Refund flow:** funded project not yet started -> client cancels -> deposit set to zero -> state refunded -> ETH returned.  
**Dispute flow:** active funded project -> either party raises dispute -> arbitrator chooses 0–100 freelancer percentage -> deposit set to zero -> amount split between freelancer/client -> final state set.

### 13. Security Considerations
The implementation uses OpenZeppelin `ReentrancyGuard`, checks-effects-interactions, role-based modifiers, strict state checks, exact deposit validation, zero-address checks and double-settlement prevention. Direct ETH transfers are rejected so deposits cannot bypass project accounting. This is not a substitute for a professional security audit.

### 14. Tools Used
Solidity 0.8.24, OpenZeppelin Contracts, Hardhat, JavaScript, Chai/Hardhat matchers, Ethers.js, React, Vite, MetaMask, VS Code, Git and GitHub.

### 15. Implementation
Development begins with the contract state model and access control, followed by funding/settlement logic and events. Automated tests verify positive and negative scenarios. A deployment script launches the contract and writes the resulting address/ABI into the frontend configuration. The React dashboard then reads escrow records and invokes transactions using the connected MetaMask signer.

### 16. Testing
The Hardhat suite covers valid creation, invalid address handling, exact funding, insufficient funding, authorized/unauthorized work start, submission, payment release, prevention of repeated release, refund, unauthorized refund, dispute, arbitrator authorization and post-settlement contract balance.

### 17. Simulation
The project can be simulated in Remix VM or on a Hardhat local node. Both provide valueless test ETH. A public Sepolia deployment is optional and also uses test ETH from a faucet.

### 18. Results
The system successfully demonstrates that funds can be locked in a smart contract independently from both project parties and later settled only by valid authorized transitions. State and event logs provide traceability, while the dashboard presents the same on-chain information in a user-friendly format.

### 19. Applications
Freelance marketplaces, digital service platforms, remote outsourcing, gig work, B2B service agreements, staged procurement and other workflows where programmable conditional settlement is useful.

### 20. Advantages
Transparent rules, auditable events, programmable settlement, reduced custody dependency, global blockchain accessibility, and automatic enforcement of defined state/role constraints.

### 21. Limitations
The prototype uses one payment amount, one arbitrator, ETH-only payments, string-based work evidence, no timeouts, no reputation layer and no independent audit. Blockchain also cannot determine subjective work quality by itself.

### 22. Future Scope
Multi-milestone payments, stablecoins, IPFS evidence, decentralized/multisig dispute panels, deadline automation, reputation, indexers/subgraphs, formal verification, monitoring, and production security audit.

### 23. Conclusion
The project demonstrates a practical use of blockchain beyond token transfer by modeling a real business workflow as a secure state machine. It combines Solidity, security thinking, testing, deployment and frontend wallet integration into one portfolio-ready Web3 application while avoiding real-money requirements during development.
