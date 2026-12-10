import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PageMeta } from "../../services/types";
import { Button } from "./Button";

export function Pagination({ meta, onPageChange }: { meta: PageMeta; onPageChange: (page: number) => void }) {
  const { currentPage, totalPages, totalItems } = meta;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-xs text-ink-secondary">
      <span className="tabular-nums">
        Page {currentPage} of {totalPages} · {totalItems} total
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" icon={<ChevronLeft size={14} />} disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
          Previous
        </Button>
        <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
          Next
          <ChevronRight size={14} />
        </Button>
      </div>
    </nav>
  );
}
