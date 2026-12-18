import React from 'react';
import { cn } from '../../lib/utils';

/* Primitive table styles */
export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({ className, ...props }) => (
  <div className="w-full overflow-x-auto">
    <table className={cn('w-full text-left text-sm', className)} {...props} />
  </div>
);

export const THead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <thead className={cn('border-b border-line text-[11px] font-semibold uppercase tracking-wide text-muted', className)} {...props} />
);

export const TBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <tbody className={cn('divide-y divide-line', className)} {...props} />
);

export const TR: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({ className, ...props }) => (
  <tr className={cn('transition-colors hover:bg-canvas/70', className)} {...props} />
);

export const TH: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  <th className={cn('whitespace-nowrap px-4 py-2.5 font-semibold', className)} {...props} />
);

export const TD: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  <td className={cn('px-4 py-3 align-middle text-ink-700', className)} {...props} />
);

/* ── Generic data table ─────────────────────────────────────────────────── */

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
  dense?: boolean;
}

export function DataTable<T>({ columns, rows, rowKey, onRowClick, empty, footer, dense }: DataTableProps<T>) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left text-sm">
        <THead>
          <tr>
            {columns.map((c) => (
              <TH key={c.key} className={c.headerClassName}>
                {c.header}
              </TH>
            ))}
          </tr>
        </THead>
        <TBody>
          {rows.map((row) => (
            <TR
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer' : undefined}
            >
              {columns.map((c) => (
                <TD key={c.key} className={cn(dense && 'py-2.5', c.className)}>
                  {c.render(row)}
                </TD>
              ))}
            </TR>
          ))}
        </TBody>
        {footer && (
          <tfoot className="border-t border-line bg-canvas/50 text-xs text-muted">
            <tr>
              <td colSpan={columns.length} className="px-4 py-3">
                {footer}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
