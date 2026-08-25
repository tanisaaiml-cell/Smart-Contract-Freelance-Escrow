import { useCallback, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import {
  Activity,
  Blocks,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  Copy,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
  LockKeyhole,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import deployment from "./deployment.json";
import { CONTRACT_ABI } from "./contractAbi";
import StatCard from "./components/StatCard";
import EscrowCard from "./components/EscrowCard";
import Workflow from "./components/Workflow";

const ZERO = "0x0000000000000000000000000000000000000000";
const expectedChainId = Number(deployment.chainId || 31337);
const switchToHardhat = async () => {
  const chainIdHex = "0x7A69"; // 31337

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
  } catch (error) {
    if (error.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: chainIdHex,
            chainName: "Hardhat Local",
            rpcUrls: ["http://127.0.0.1:8545"],
            nativeCurrency: {
              name: "ETH",
              symbol: "ETH",
              decimals: 18,
            },
          },
        ],
      });
    } else {
      throw error;
    }
  }
};
const truncate = (value = "") => value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "Not connected";

export default function App() {
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [arbitrator, setArbitrator] = useState("");
  const [escrows, setEscrows] = useState([]);
  const [networkName, setNetworkName] = useState("Offline");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", freelancer: "", amount: "" });
  const [activity, setActivity] = useState([
    { title: "Dashboard ready", detail: "Connect MetaMask after deploying the local contract." },
  ]);

  const isDeployed = deployment.address && deployment.address !== ZERO;
  const abi = deployment.abi?.length ? deployment.abi : CONTRACT_ABI;

  const addActivity = (title, detail) => {
    setActivity((items) => [{ title, detail }, ...items].slice(0, 6));
  };

  const loadEscrows = useCallback(async (activeContract = contract) => {
    if (!activeContract) return;
    try {
      const count = Number(await activeContract.escrowCount());
      const rows = await Promise.all(
        Array.from({ length: count }, (_, index) => activeContract.getEscrowDetails(index + 1))
      );
      setEscrows(rows.reverse());
      setArbitrator(await activeContract.arbitrator());
    } catch (err) {
      console.error(err);
      setError("Could not read escrow data. Confirm MetaMask is on the deployment network.");
    }
  }, [contract]);

  const connectWallet = useCallback(async () => {
    setError("");
    if (!window.ethereum) {
      setError("MetaMask was not detected. Install MetaMask to use the dApp.");
      return;
    }
    if (!isDeployed) {
      setError("Deploy the contract first. The deploy script automatically updates frontend/src/deployment.json.");
      return;
    }

    try {
  const currentChain = await window.ethereum.request({
    method: "eth_chainId",
  });

  if (parseInt(currentChain, 16) !== expectedChainId) {
    await switchToHardhat();
  }

  const nextProvider = new ethers.BrowserProvider(window.ethereum);
      await nextProvider.send("eth_requestAccounts", []);
      const signer = await nextProvider.getSigner();
      const network = await nextProvider.getNetwork();
      const nextContract = new ethers.Contract(deployment.address, abi, signer);

      setProvider(nextProvider);
      setContract(nextContract);
      setAccount(await signer.getAddress());
      setNetworkName(network.chainId === 31337n ? "Hardhat Local" : `Chain ${network.chainId}`);
      if (Number(network.chainId) !== expectedChainId) {
        setError(`Wrong network. Switch MetaMask to chain ID ${expectedChainId}.`);
      }
      await loadEscrows(nextContract);
      addActivity("Wallet connected", `Connected to chain ${network.chainId.toString()}.`);
    } catch (err) {
      console.error(err);
      setError(err.shortMessage || err.message || "Wallet connection failed.");
    }
  }, [abi, expectedChainId, isDeployed, loadEscrows]);

  useEffect(() => {
    if (!window.ethereum) return;
    const changed = () => window.location.reload();
    window.ethereum.on?.("accountsChanged", changed);
    window.ethereum.on?.("chainChanged", changed);
    return () => {
      window.ethereum.removeListener?.("accountsChanged", changed);
      window.ethereum.removeListener?.("chainChanged", changed);
    };
  }, []);

  const runTx = async (title, fn) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const tx = await fn();
      setNotice(`Transaction submitted: ${truncate(tx.hash)}`);
      addActivity(title, `Tx ${truncate(tx.hash)} submitted to the blockchain.`);
      await tx.wait();
      setNotice(`${title} confirmed on-chain.`);
      await loadEscrows();
    } catch (err) {
      console.error(err);
      setError(err.shortMessage || err.reason || err.message || "Transaction failed.");
    } finally {
      setBusy(false);
    }
  };

  const createEscrow = async (event) => {
    event.preventDefault();
    if (!contract) return setError("Connect MetaMask first.");
    if (!ethers.isAddress(form.freelancer)) return setError("Enter a valid freelancer wallet address.");
    if (!form.title.trim() || Number(form.amount) <= 0) return setError("Add a project title and positive ETH amount.");

    await runTx("Escrow created", () =>
      contract.createEscrow(form.freelancer, form.title.trim(), ethers.parseEther(form.amount))
    );
    setForm({ title: "", freelancer: "", amount: "" });
  };

  const handleAction = async (action, id, extra) => {
    if (!contract) return setError("Connect MetaMask first.");
    const actions = {
      fund: ["Escrow funded", () => contract.fundEscrow(id, { value: extra })],
      start: ["Work started", () => contract.startWork(id)],
      submit: ["Work submitted", () => contract.submitWork(id, extra)],
      approve: ["Payment released", () => contract.approveAndReleasePayment(id)],
      cancel: ["Escrow cancelled/refunded", () => contract.cancelAndRefund(id)],
      dispute: ["Dispute raised", () => contract.raiseDispute(id)],
      resolve: ["Dispute resolved", () => contract.resolveDispute(id, Number(extra))],
    };
    const selected = actions[action];
    if (!selected) return;
    await runTx(selected[0], selected[1]);
  };

  const metrics = useMemo(() => {
    const locked = escrows.reduce((sum, e) => sum + e.deposited, 0n);
    const completed = escrows.filter((e) => Number(e.state) === 4).length;
    const disputes = escrows.filter((e) => Number(e.state) === 6).length;
    return {
      total: escrows.length,
      locked: ethers.formatEther(locked),
      completed,
      disputes,
    };
  }, [escrows]);

  const copyAddress = async () => {
    if (!isDeployed) return;
    await navigator.clipboard?.writeText(deployment.address);
    setNotice("Contract address copied.");
  };

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><LockKeyhole size={20} /></div>
          <div><strong>TrustFlow</strong><span>Escrow Protocol</span></div>
        </div>
        <nav>
          <button className="nav-item active"><LayoutDashboard size={18}/> Dashboard</button>
          <a className="nav-item" href="#escrows"><BriefcaseBusiness size={18}/> Escrows</a>
          <a className="nav-item" href="#workflow"><GitBranch size={18}/> Workflow</a>
          <a className="nav-item" href="#security"><ShieldCheck size={18}/> Security</a>
        </nav>
        <div className="sidebar-card">
          <Sparkles size={19}/>
          <strong>Built for test ETH</strong>
          <p>Use Hardhat Local or Sepolia. No real-money deployment is required.</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">Smart contract workspace</span>
            <h1>Freelance Payment Escrow</h1>
          </div>
          <div className="wallet-area">
            <span className={`network-dot ${account ? "online" : ""}`}>{networkName}</span>
            <button className="wallet-button" onClick={connectWallet}>
              <Wallet size={17} /> {account ? truncate(account) : "Connect wallet"}
            </button>
          </div>
        </header>

        {(error || notice) && <div className={`banner ${error ? "error" : "success"}`}>{error || notice}</div>}

        <section className="hero-grid">
          <div className="hero-card glass-card">
            <div className="hero-copy">
              <span className="tag"><Zap size={14}/> Trust minimized. Settlement automated.</span>
              <h2>Lock funds with code.<br/><span>Release them with confidence.</span></h2>
              <p>A student-friendly dApp showing real escrow state transitions, access control, payment release, refunds and arbitrated disputes.</p>
              <div className="hero-actions">
                <a href="#create" className="button-link primary-action">Create an escrow <ExternalLink size={16}/></a>
                <button className="button-link ghost-action" onClick={loadEscrows} disabled={!contract || busy}><RefreshCcw size={16}/> Refresh</button>
              </div>
            </div>
            <div className="contract-panel">
              <span>Deployed contract</span>
              <div className="contract-address"><code>{isDeployed ? truncate(deployment.address) : "Deploy locally first"}</code><button onClick={copyAddress}><Copy size={15}/></button></div>
              <div className="contract-meta"><span>Network</span><strong>{deployment.network}</strong></div>
              <div className="contract-meta"><span>Chain ID</span><strong>{deployment.chainId}</strong></div>
              <div className="contract-meta"><span>Arbitrator</span><strong>{truncate(arbitrator)}</strong></div>
            </div>
          </div>
        </section>

        <section className="stats-grid">
          <StatCard icon={Blocks} label="Total escrows" value={metrics.total} hint="Created on this deployment" />
          <StatCard icon={CircleDollarSign} label="Locked value" value={`${metrics.locked} ETH`} hint="Held by the contract" />
          <StatCard icon={CheckCircle2} label="Completed" value={metrics.completed} hint="Payments successfully released" />
          <StatCard icon={Activity} label="Open disputes" value={metrics.disputes} hint="Awaiting arbitrator action" />
        </section>

        <section className="content-grid" id="create">
          <div className="create-card glass-card">
            <div className="section-heading compact">
              <div><span className="eyebrow">Client action</span><h2>Create a new escrow</h2></div>
              <div className="mini-icon"><BriefcaseBusiness size={18}/></div>
            </div>
            <form onSubmit={createEscrow}>
              <label>Project title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Portfolio website redesign" /></label>
              <label>Freelancer wallet<input value={form.freelancer} onChange={(e) => setForm({ ...form, freelancer: e.target.value })} placeholder="0x..." /></label>
              <label>Agreed amount (ETH)<input type="number" min="0" step="0.001" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="1.0" /></label>
              <button className="submit-button" disabled={busy || !contract}>{busy ? "Waiting for wallet…" : "Create on blockchain"}</button>
            </form>
            <p className="form-note">Creating the escrow does not transfer ETH. Funding is a separate client transaction.</p>
          </div>

          <div className="activity-card glass-card">
            <div className="section-heading compact"><div><span className="eyebrow">Session feed</span><h2>Recent activity</h2></div><Activity size={20}/></div>
            <div className="activity-list">
              {activity.map((item, index) => (
                <div className="activity-item" key={`${item.title}-${index}`}>
                  <span className="pulse-dot" />
                  <div><strong>{item.title}</strong><p>{item.detail}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div id="workflow"><Workflow /></div>

        <section id="escrows" className="escrow-section">
          <div className="section-heading">
            <div><span className="eyebrow">Live contract state</span><h2>Escrow workspace</h2><p>Actions appear automatically when the connected account has permission for the current state.</p></div>
            <button className="refresh-icon" onClick={loadEscrows} disabled={!contract || busy}><RefreshCcw size={18}/></button>
          </div>
          <div className="escrow-list">
            {escrows.length ? escrows.map((escrow) => (
              <EscrowCard key={escrow.id.toString()} escrow={escrow} account={account} arbitrator={arbitrator} onAction={handleAction} busy={busy} />
            )) : (
              <div className="empty-state glass-card"><LockKeyhole size={34}/><h3>No escrow records loaded</h3><p>{account ? "Create the first project above." : "Deploy the contract and connect MetaMask to begin."}</p></div>
            )}
          </div>
        </section>

        <section id="security" className="security-grid">
          <div className="security-card glass-card"><ShieldCheck/><div><strong>Reentrancy protection</strong><p>External ETH transfers use OpenZeppelin ReentrancyGuard and checks-effects-interactions.</p></div></div>
          <div className="security-card glass-card"><LockKeyhole/><div><strong>Role-based actions</strong><p>Client, freelancer and arbitrator functions verify msg.sender before state changes.</p></div></div>
          <div className="security-card glass-card"><GitBranch/><div><strong>State validation</strong><p>Every action is restricted to valid lifecycle states to prevent double settlement.</p></div></div>
        </section>

        <footer><span>TrustFlow Escrow · Educational Web3 Portfolio Project</span><span>Solidity · Hardhat · Ethers.js · React</span></footer>
      </main>
    </div>
  );
}
