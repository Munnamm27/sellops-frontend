import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "./Skeleton";

export type Column<Row> = {
  header: string;
  cell: (row: Row) => ReactNode;
  /** right-aligned with equal-width digits, for money and counts */
  numeric?: boolean;
};

type Props<Row> = {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  loading?: boolean;
  emptyTitle?: string;
};

export function Table<Row>({ columns, rows, rowKey, loading, emptyTitle = "Nothing here yet" }: Props<Row>) {
  if (!loading && rows.length === 0) return <EmptyState title={emptyTitle} />;

  const align = (column: Column<Row>) => (column.numeric ? "text-right tabular-nums" : "text-left");

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card shadow-card">
      <table className="w-full text-[13px]" aria-busy={loading}>
        <thead className="border-b border-line text-xs text-ink-secondary">
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col" className={cn("whitespace-nowrap px-4 py-2 font-medium", align(column))}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {loading
            ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column.header} className="px-4 py-3.5">
                      <Skeleton />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr key={rowKey(row)} className="transition hover:bg-hover/60">
                  {columns.map((column) => (
                    <td key={column.header} className={cn("px-4 py-2.5", align(column))}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
