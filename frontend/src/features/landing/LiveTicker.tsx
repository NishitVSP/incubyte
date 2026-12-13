const TICKER_ITEMS = [
  { code: 'MOV-2027-05', label: 'Neon Metropolis IMAX 70mm', price: '$16.50', seats: '34 LEFT' },
  {
    code: 'SPT-2027-07',
    label: 'Western Premier T20 Qualifier',
    price: '$42.00',
    seats: '48 LEFT'
  },
  { code: 'COM-2027-06', label: 'Late Night Crowdwork Special', price: '$14.00', seats: '22 LEFT' },
  { code: 'CON-2027-01', label: 'Midnight Brass & Strings', price: '$24.99', seats: '120 LEFT' },
  {
    code: 'CONF-2027-02',
    label: 'Craftsmanship & Systems Summit',
    price: '$49.00',
    seats: '85 LEFT'
  },
  { code: 'THE-2027-03', label: 'The Glass Stage', price: '$18.50', seats: '42 LEFT' }
];

export function LiveTicker() {
  const repeated = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <section
      id="live-ticker"
      aria-label="Live box-office feed"
      className="overflow-hidden border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3"
    >
      <div className="animate-ticker flex w-max items-center gap-8 whitespace-nowrap font-mono text-xs">
        {repeated.map((item, idx) => (
          <div key={`${item.code}-${idx}`} className="inline-flex items-center gap-2.5">
            <span className="font-semibold text-[#FF2E86]">{item.code}</span>
            <span className="text-[var(--ink-primary)]">{item.label}</span>
            <span className="text-[var(--ink-muted)] tabular-nums">{item.price}</span>
            <span
              className="border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--ink-muted)]"
              style={{ borderRadius: '2px' }}
            >
              {item.seats}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
