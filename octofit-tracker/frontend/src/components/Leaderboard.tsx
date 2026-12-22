import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  rank: number;
  teamName: string;
  totalPoints: number;
};

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then(({ leaderboard: loadedLeaderboard }) => {
        if (active) setLeaderboard(loadedLeaderboard);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load leaderboard');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {error ? (
          <p role="alert" className="alert alert-danger mb-0">Unable to load leaderboard: {error}</p>
        ) : leaderboard === null ? (
          <p role="status">Loading leaderboard...</p>
        ) : leaderboard.length === 0 ? (
          <p>No leaderboard scores found.</p>
        ) : (
          <ul className="list-group">
            {leaderboard.map((entry, index) => (
              <li className="list-group-item" key={index}>
                #{entry.rank} {entry.teamName} — {entry.totalPoints} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
