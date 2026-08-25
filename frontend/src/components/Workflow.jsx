import { FilePlus2, LockKeyhole, Hammer, BadgeCheck } from "lucide-react";

const steps = [
  [FilePlus2, "Create", "Client defines the project, freelancer and agreed ETH amount."],
  [LockKeyhole, "Fund", "ETH is locked inside the smart contract, not held by either party."],
  [Hammer, "Deliver", "Freelancer starts work and submits a proof or delivery reference."],
  [BadgeCheck, "Settle", "Client approves payment, or either party opens a dispute."],
];

export default function Workflow() {
  return (
    <section className="workflow glass-card">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">On-chain workflow</span>
          <h2>Four steps. Transparent settlement.</h2>
        </div>
      </div>
      <div className="workflow-grid">
        {steps.map(([Icon, title, text], index) => (
          <div className="workflow-step" key={title}>
            <div className="step-top">
              <span className="step-number">0{index + 1}</span>
              <Icon size={20} />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
