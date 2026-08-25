export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <article className="stat-card glass-card">
      <div className="stat-icon"><Icon size={20} /></div>
      <div>
        <p className="eyebrow">{label}</p>
        <h3>{value}</h3>
        <span>{hint}</span>
      </div>
    </article>
  );
}
