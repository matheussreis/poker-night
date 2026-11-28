import DataTable, { type Column } from '@/components/DataTable';
import Money from '@/components/Money';
import type { LeaderboardEntry } from '@/types';

const COLUMNS: Column<LeaderboardEntry>[] = [
  { key: 'player', header: 'Player', cell: (row) => row.name },
  { key: 'games', header: 'Games', cell: (row) => row.games },
  { key: 'wins', header: 'Wins', cell: (row) => row.wins },
  { key: 'seconds', header: '2nd', cell: (row) => row.seconds },
  {
    key: 'paidIn',
    header: 'Paid in',
    cell: (row) => <Money value={row.paidIn} />,
  },
  {
    key: 'net',
    header: 'Net',
    cell: (row) => <Money value={row.net} signed />,
  },
];

interface LeaderboardProps {
  entries: LeaderboardEntry[];
}

export default function Leaderboard({ entries }: LeaderboardProps) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-bold">All-time</h3>
      <DataTable
        columns={COLUMNS}
        rows={entries}
        rowKey={(row) => row.key}
        empty="No players yet."
      />
    </div>
  );
}
