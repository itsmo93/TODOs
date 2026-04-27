interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

const buttonStyle: React.CSSProperties = {
  padding: '6px 14px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  background: '#fff',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
};

const disabledButtonStyle: React.CSSProperties = {
  ...buttonStyle,
  cursor: 'not-allowed',
  opacity: 0.5,
};

export default function Pagination({ page, pageSize, totalCount, onPageChange }: PaginationProps) {
  if (totalCount === 0) {
    return null;
  }

  const totalPages = Math.ceil(totalCount / pageSize);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '12px 0',
        fontSize: 13,
        color: '#374151',
      }}
    >
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={!hasPrev}
        style={hasPrev ? buttonStyle : disabledButtonStyle}
        aria-label="Previous page"
      >
        Previous
      </button>

      <span>
        Page {page} of {totalPages} ({totalCount} total items)
      </span>

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={!hasNext}
        style={hasNext ? buttonStyle : disabledButtonStyle}
        aria-label="Next page"
      >
        Next
      </button>
    </div>
  );
}
