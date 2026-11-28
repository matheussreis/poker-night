import DataTable, { type Column } from '@/components/DataTable';
import Money from '@/components/Money';
import PlaceBadge from '@/components/PlaceBadge';
import type { NightResult } from '@/types';

const COLUMNS: Column<NightResult>[] = [
  {
    key: 'player',
    header: 'Player',
    cell: (row) => (
      <>
        {row.playerName}
        <PlaceBadge place={row.place} />
      </>
    ),
  },
  { key: 'buyIns', header: 'Buy-ins', cell: (row) => row.buyIns },
  {
    key: 'sold',
    header: 'Sold',
    cell: (row) => <Money value={row.soldValue} dashIfZero />,
  },
  {
    key: 'bought',
    header: 'Bought',
    cell: (row) => <Money value={row.boughtValue} dashIfZero />,
  },
  {
    key: 'payout',
    header: 'Payout',
    cell: (row) => <Money value={row.payout} dashIfZero />,
  },
  {
    key: 'net',
    header: 'Net',
    cell: (row) => <Money value={row.net} signed />,
  },
];

interface NightResultsTableProps {
  results: NightResult[];
}

export default function NightResultsTable({ results }: NightResultsTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={results}
      rowKey={(row) => row.playerName}
      empty="No results saved for this night."
    />
  );
}
