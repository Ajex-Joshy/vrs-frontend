interface PaginationControlsProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  isLoading?: boolean;
}

export function PaginationControls({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  isLoading = false,
}: PaginationControlsProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const isFirstPage = page <= 1;
  const isLastPage = page >= totalPages;

  return (
    <div className="row between" style={{ flexWrap: "wrap", gap: "0.8rem" }}>
      <p style={{ margin: 0, color: "#4b6776", fontWeight: 600 }}>
        Page {page} of {totalPages} · {total} total
      </p>

      <div className="row">
        <label htmlFor="page-limit" style={{ marginRight: "0.2rem" }}>
          Rows
        </label>
        <select
          id="page-limit"
          value={limit}
          onChange={(event) => onLimitChange(Number(event.target.value))}
          disabled={isLoading}
          style={{ width: "auto", minWidth: "84px" }}
        >
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>

        <button
          type="button"
          className="secondary"
          disabled={isLoading || isFirstPage}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="secondary"
          disabled={isLoading || isLastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
