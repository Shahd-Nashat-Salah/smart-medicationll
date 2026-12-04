"use client";

import React from "react";

export interface ResponsiveDataListProps<T> {
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderTable: () => React.ReactNode;
  renderMobileCard: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  mobileClassName?: string;
  desktopClassName?: string;
}

/**
 * Dual-mode structured dataset wrapper:
 * - >=768px (md): renders crisp full-width data <Table>
 * - <768px (phones): renders stacked key-value cards with 0px horizontal overflow
 */
export function ResponsiveDataList<T>({
  items,
  keyExtractor,
  renderTable,
  renderMobileCard,
  emptyState,
  mobileClassName = "md:hidden space-y-3",
  desktopClassName = "hidden md:block",
}: ResponsiveDataListProps<T>) {
  if (items.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <>
      <div className={mobileClassName}>
        {items.map((item, idx) => (
          <React.Fragment key={keyExtractor(item, idx)}>
            {renderMobileCard(item, idx)}
          </React.Fragment>
        ))}
      </div>
      <div className={desktopClassName}>{renderTable()}</div>
    </>
  );
}
