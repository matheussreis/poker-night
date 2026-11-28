import DataTable, { type Column } from '@/components/DataTable';
import Money from '@/components/Money';
import PlaceBadge from '@/components/PlaceBadge';
import type { ResultRow } from '@/types';

interface ResultsTableProps {
  rows: ResultRow[];
  isFinal: boolean;
}

function columns(isFinal: boolean): Column<ResultRow>[] {
  return [
    {
      key: 'player',
      header: 'Player',
      cell: (row) => (
        <>
          {row.player.name}
          <PlaceBadge place={row.place} />
        </>
      ),
    },
    { key: 'buyIns', header: 'Buy-ins', cell: (row) => row.buyIns },
    {
      key: 'intoPot',
      header: 'Into pot',
      cell: (row) => <Money value={row.intoPot} />,
    },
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
      cell: (row) => (isFinal ? <Money value={row.net} signed /> : '…'),
    },
  ];
}

export default function ResultsTable({ rows, isFinal }: ResultsTableProps) {
  return (
    <DataTable
      columns={columns(isFinal)}
      rows={rows}
      rowKey={(row) => row.player.id}
      empty="Results appear once players are added."
    />
  );
}
