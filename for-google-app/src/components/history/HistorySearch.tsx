interface HistorySearchProps {
  value: string;
  onChange: (value: string) => void;
}

/** Filters the list below as you type. */
export function HistorySearch({ value, onChange }: HistorySearchProps) {
  return (
    <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-bg px-4 text-muted focus-within:border-link focus-within:ring-1 focus-within:ring-link sm:max-w-md dark:bg-surface">
      <svg
        viewBox="0 0 24 24"
        className="size-4.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search his history"
        aria-label="Search his history"
        autoComplete="off"
        enterKeyHint="search"
        // 16px, or iPhones zoom in on the field
        className="w-full min-w-0 bg-transparent text-base text-fg outline-none placeholder:text-muted"
      />
    </label>
  );
}
