export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width="28"
        height="22"
        viewBox="0 0 28 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M2 2H26V8.2C24.4 8.2 23.2 9.4 23.2 11C23.2 12.6 24.4 13.8 26 13.8V20H2V13.8C3.6 13.8 4.8 12.6 4.8 11C4.8 9.4 3.6 8.2 2 8.2V2Z"
          fill="#FF2E86"
        />
        <line
          x1="10"
          y1="4.5"
          x2="10"
          y2="17.5"
          stroke="#0D0C0D"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <rect x="13.5" y="7.5" width="7" height="2" fill="#0D0C0D" />
        <rect x="13.5" y="12" width="5" height="2" fill="#0D0C0D" />
      </svg>

      {!compact && (
        <span className="inline-flex items-baseline font-sans text-base font-bold tracking-tight text-[var(--ink-primary)]">
          EVENT
          <span
            className="ml-0.5 bg-[#FF2E86] px-1.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-white"
            style={{ borderRadius: '2px' }}
          >
            DESK
          </span>
        </span>
      )}
    </span>
  );
}
