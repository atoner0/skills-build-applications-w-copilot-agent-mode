import { CapabilityCard } from './CapabilityCard.js';
export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      path="/api/leaderboard"
      dataKey="leaderboard"
      emptyText="No leaderboard scores found."
      renderItem={(entry) => (
        <span>#{String(entry.rank)} {String(entry.teamName)} — {String(entry.totalPoints)} points</span>
      )}
    />
  );
}
