import { useState } from "react";
import { ethers } from "ethers";
import {
  BadgeCheck,
  CircleDollarSign,
  FileCheck2,
  Flag,
  Play,
  RotateCcw,
  Scale,
  Send,
  UserRound,
} from "lucide-react";

const stateLabels = [
  "Created",
  "Funded",
  "In progress",
  "Submitted",
  "Completed",
  "Cancelled",
  "Disputed",
  "Refunded",
];

const short = (value = "") => value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "—";

export default function EscrowCard({ escrow, account, arbitrator, onAction, busy }) {
  const [submission, setSubmission] = useState("");
  const [split, setSplit] = useState("50");
  const state = Number(escrow.state);
  const isClient = account?.toLowerCase() === escrow.client.toLowerCase();
  const isFreelancer = account?.toLowerCase() === escrow.freelancer.toLowerCase();
  const isArbitrator = account?.toLowerCase() === arbitrator?.toLowerCase();
  const role = isClient ? "Client" : isFreelancer ? "Freelancer" : isArbitrator ? "Arbitrator" : "Observer";

  return (
    <article className="escrow-card glass-card">
      <div className="escrow-card-top">
        <div>
          <div className="escrow-id-row">
            <span className="project-id">ESCROW #{escrow.id.toString()}</span>
            <span className={`status status-${state}`}>{stateLabels[state]}</span>
          </div>
          <h3>{escrow.title}</h3>
        </div>
        <span className="role-pill"><UserRound size={14} /> {role}</span>
      </div>

      <div className="money-row">
        <div>
          <span>Agreed value</span>
          <strong>{ethers.formatEther(escrow.amount)} ETH</strong>
        </div>
        <div>
          <span>Currently locked</span>
          <strong>{ethers.formatEther(escrow.deposited)} ETH</strong>
        </div>
      </div>

      <div className="address-grid">
        <div><span>Client</span><code>{short(escrow.client)}</code></div>
        <div><span>Freelancer</span><code>{short(escrow.freelancer)}</code></div>
      </div>

      {escrow.workSubmission && (
        <div className="submission-box">
          <FileCheck2 size={17} />
          <div><span>Work submission</span><p>{escrow.workSubmission}</p></div>
        </div>
      )}

      {isFreelancer && state === 2 && (
        <div className="inline-form">
          <input
            value={submission}
            onChange={(e) => setSubmission(e.target.value)}
            placeholder="Delivery URL / IPFS hash / proof"
          />
          <button disabled={busy || !submission.trim()} onClick={() => onAction("submit", escrow.id, submission)}>
            <Send size={16} /> Submit
          </button>
        </div>
      )}

      {isArbitrator && state === 6 && (
        <div className="inline-form split-form">
          <input
            type="number"
            min="0"
            max="100"
            value={split}
            onChange={(e) => setSplit(e.target.value)}
            placeholder="Freelancer %"
          />
          <button disabled={busy} onClick={() => onAction("resolve", escrow.id, split)}>
            <Scale size={16} /> Resolve
          </button>
        </div>
      )}

      <div className="action-row">
        {isClient && state === 0 && <button onClick={() => onAction("fund", escrow.id, escrow.amount)} disabled={busy}><CircleDollarSign size={16}/> Fund escrow</button>}
        {isFreelancer && state === 1 && <button onClick={() => onAction("start", escrow.id)} disabled={busy}><Play size={16}/> Start work</button>}
        {isClient && state === 3 && <button className="primary-action" onClick={() => onAction("approve", escrow.id)} disabled={busy}><BadgeCheck size={16}/> Approve & release</button>}
        {isClient && (state === 0 || state === 1) && <button className="ghost-action" onClick={() => onAction("cancel", escrow.id)} disabled={busy}><RotateCcw size={16}/> Cancel/refund</button>}
        {(isClient || isFreelancer) && [1, 2, 3].includes(state) && <button className="danger-action" onClick={() => onAction("dispute", escrow.id)} disabled={busy}><Flag size={16}/> Raise dispute</button>}
      </div>
    </article>
  );
}
