"use client";

import { useMemo } from "react";
import { FixedSizeList } from "react-window";
import type { RawRow } from "@/types/crm";

interface PreviewTableProps {
  headers: string[];
  rows: RawRow[];
}

const ROW_HEIGHT = 44;
const MIN_COL_WIDTH = 140;
const VIRTUALIZE_THRESHOLD = 200; // beyond this, switch to windowed rendering

export function PreviewTable({ headers, rows }: PreviewTableProps) {
  const colWidth = useMemo(() => {
    // Widen a column a bit if its content tends to be long, capped sensibly.
    const widths: Record<string, number> = {};
    for (const h of headers) {
      const sample = rows.slice(0, 30).map((r) => (r[h] ?? "").length);
      const maxLen = Math.max(h.length, ...sample, 8);
      widths[h] = Math.min(320, Math.max(MIN_COL_WIDTH, maxLen * 8 + 32));
    }
    return widths;
  }, [headers, rows]);

  const totalWidth = headers.reduce((sum, h) => sum + colWidth[h], 0);
  const shouldVirtualize = rows.length > VIRTUALIZE_THRESHOLD;

  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 overflow-hidden">
      <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 440 }}>
        <div style={{ minWidth: totalWidth }}>
          {/* Sticky header row */}
          <div className="flex sticky top-0 z-10 bg-black/[0.03] dark:bg-white/[0.06] border-b border-black/10 dark:border-white/10 backdrop-blur">
            {headers.map((h) => (
              <div
                key={h}
                style={{ width: colWidth[h] }}
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 shrink-0 truncate"
                title={h}
              >
                {h}
              </div>
            ))}
          </div>

          {shouldVirtualize ? (
            <FixedSizeList
              height={396}
              width={totalWidth}
              itemCount={rows.length}
              itemSize={ROW_HEIGHT}
              itemData={{ rows, headers, colWidth }}
            >
              {VirtualRow}
            </FixedSizeList>
          ) : (
            <div>
              {rows.map((row, i) => (
                <RowContent key={i} row={row} headers={headers} colWidth={colWidth} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-2.5 text-xs text-black/40 dark:text-white/40 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
        <span>{rows.length.toLocaleString()} row(s) detected</span>
        {shouldVirtualize && <span>Virtualized rendering enabled for large file</span>}
      </div>
    </div>
  );
}

function RowContent({
  row,
  headers,
  colWidth,
  index,
  style,
}: {
  row: RawRow;
  headers: string[];
  colWidth: Record<string, number>;
  index: number;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`flex items-center border-b border-black/5 dark:border-white/5 ${
        index % 2 === 1 ? "bg-black/[0.015] dark:bg-white/[0.02]" : ""
      }`}
    >
      {headers.map((h) => (
        <div
          key={h}
          style={{ width: colWidth[h], height: ROW_HEIGHT }}
          className="px-4 flex items-center text-sm shrink-0 truncate"
          title={row[h] ?? ""}
        >
          {row[h] ?? ""}
        </div>
      ))}
    </div>
  );
}

function VirtualRow({
  index,
  style,
  data,
}: {
  index: number;
  style: React.CSSProperties;
  data: { rows: RawRow[]; headers: string[]; colWidth: Record<string, number> };
}) {
  return (
    <RowContent
      row={data.rows[index]}
      headers={data.headers}
      colWidth={data.colWidth}
      index={index}
      style={style}
    />
  );
}
