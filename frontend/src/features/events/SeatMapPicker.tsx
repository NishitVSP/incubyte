import { useMemo, useState } from 'react';
import { buildVenueLayout, type SeatSlot, type VenueKind } from './seatMapLayout';

interface SeatMapPickerProps {
  eventId: string;
  category: string;
  seatsAvailable: number;
  selectedSeats: string[];
  onChangeSelectedSeats: (nextSeats: string[]) => void;
}

function SeatIcon({
  state,
  kind
}: {
  state: 'available' | 'reserved' | 'selected';
  kind: VenueKind;
}) {
  const fill = state === 'selected' ? '#FF2E86' : state === 'reserved' ? '#E9E4E7' : '#262124';
  const stroke = state === 'selected' ? '#FF88B9' : state === 'reserved' ? '#BDB5B9' : '#4E4449';
  const inner = state === 'selected' ? '#FF7EB6' : state === 'reserved' ? '#FFFFFF' : '#352D31';

  if (kind === 'sports') {
    return (
      <svg width="22" height="20" viewBox="0 0 22 20" fill="none" aria-hidden="true">
        <rect
          x="2"
          y="2"
          width="18"
          height="12"
          rx="2"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <rect
          x="4"
          y="13"
          width="14"
          height="5"
          rx="1"
          fill={inner}
          stroke={stroke}
          strokeWidth="1"
        />
      </svg>
    );
  }

  return (
    <svg width="24" height="22" viewBox="0 0 24 22" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="2"
        width="16"
        height="11"
        rx="2"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <rect x="2" y="8" width="3" height="10" rx="1" fill={fill} stroke={stroke} strokeWidth="1" />
      <rect x="19" y="8" width="3" height="10" rx="1" fill={fill} stroke={stroke} strokeWidth="1" />
      <rect
        x="5"
        y="12"
        width="14"
        height="7"
        rx="1.5"
        fill={inner}
        stroke={stroke}
        strokeWidth="1"
      />
    </svg>
  );
}

function StageHeader({
  kind,
  category,
  activeStand,
  onSelectStand
}: {
  kind: VenueKind;
  category: string;
  activeStand: string;
  onSelectStand: (stand: string) => void;
}) {
  if (kind === 'sports') {
    const stands = [
      { label: 'North Pavilion', x: 110, y: 12, w: 120, h: 28 },
      { label: 'East Stand', x: 256, y: 52, w: 72, h: 86 },
      { label: 'South Terrace', x: 110, y: 150, w: 120, h: 28 },
      { label: 'West Box', x: 12, y: 52, w: 72, h: 86 }
    ];

    return (
      <div className="mb-4 flex flex-col items-center">
        <svg viewBox="0 0 340 190" className="h-44 w-full max-w-[340px]">
          <ellipse
            cx="170"
            cy="95"
            rx="154"
            ry="86"
            fill="#141213"
            stroke="#3A3136"
            strokeWidth="1.5"
          />
          <ellipse
            cx="170"
            cy="95"
            rx="72"
            ry="44"
            fill="#172A1E"
            stroke="#366E4C"
            strokeWidth="1.5"
          />
          <rect
            x="158"
            y="72"
            width="24"
            height="46"
            rx="2"
            fill="#3B3524"
            stroke="#A88E4A"
            strokeWidth="1"
          />
          <text
            x="170"
            y="98"
            textAnchor="middle"
            fill="#D9E8DE"
            fontSize="7.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            STADIUM PITCH
          </text>

          {stands.map((stand) => {
            const selected = activeStand === stand.label;
            return (
              <g
                key={stand.label}
                role="button"
                tabIndex={0}
                aria-label={stand.label}
                onClick={() => onSelectStand(stand.label)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStand(stand.label);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={stand.x}
                  y={stand.y}
                  width={stand.w}
                  height={stand.h}
                  rx="2"
                  fill={selected ? '#FF2E86' : '#241E22'}
                  stroke={selected ? '#FF88B9' : '#4E4449'}
                  strokeWidth="1.2"
                />
                <text
                  x={stand.x + stand.w / 2}
                  y={stand.y + stand.h / 2 + 3}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  {stand.label}
                </text>
              </g>
            );
          })}
        </svg>
        <span className="mt-1 font-mono text-xs text-[#FF2E86]">
          Viewing: {activeStand} (tap any stand to switch section)
        </span>
      </div>
    );
  }

  if (kind === 'comedy') {
    return (
      <div className="mb-4 flex flex-col items-center">
        <svg viewBox="0 0 280 54" className="h-12 w-full max-w-[280px]">
          <path d="M 30 48 Q 140 8 250 48" fill="#24161D" stroke="#FF2E86" strokeWidth="2.5" />
          <line x1="140" y1="22" x2="140" y2="38" stroke="#F6F4F5" strokeWidth="1.5" />
          <circle cx="140" cy="19" r="3" fill="#FF2E86" />
        </svg>
        <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">
          Comedy Stage &amp; Mic
        </span>
      </div>
    );
  }

  if (kind === 'concert') {
    return (
      <div className="mb-4 flex flex-col items-center">
        <svg viewBox="0 0 300 46" className="h-11 w-full max-w-[300px]">
          <rect x="20" y="10" width="24" height="28" rx="2" fill="#241E22" stroke="#FF2E86" />
          <rect x="256" y="10" width="24" height="28" rx="2" fill="#241E22" stroke="#FF2E86" />
          <rect
            x="54"
            y="8"
            width="192"
            height="30"
            rx="2"
            fill="#24161D"
            stroke="#FF2E86"
            strokeWidth="2"
          />
          <text
            x="150"
            y="27"
            textAnchor="middle"
            fill="#F6F4F5"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
          >
            MAIN CONCERT STAGE
          </text>
        </svg>
      </div>
    );
  }

  if (kind === 'conference') {
    return (
      <div className="mb-4 flex flex-col items-center">
        <svg viewBox="0 0 300 40" className="h-10 w-full max-w-[300px]">
          <rect
            x="40"
            y="8"
            width="220"
            height="24"
            rx="2"
            fill="#1D191B"
            stroke="#FF2E86"
            strokeWidth="1.5"
          />
          <text
            x="150"
            y="24"
            textAnchor="middle"
            fill="#F6F4F5"
            fontSize="9.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            KEYNOTE PODIUM &amp; SCREEN
          </text>
        </svg>
      </div>
    );
  }

  const label = category.trim().toLowerCase() === 'theatre' ? 'Proscenium Stage' : 'Cinema Screen';
  return (
    <div className="mb-4 flex flex-col items-center">
      <svg viewBox="0 0 320 42" className="h-10 w-full max-w-[320px]">
        <path
          d="M 24 28 Q 160 4 296 28"
          fill="none"
          stroke="#FF2E86"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 24 28 Q 160 4 296 28 L 310 42 L 10 42 Z"
          fill="url(#screenGlow)"
          opacity="0.22"
        />
        <defs>
          <linearGradient id="screenGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF2E86" />
            <stop offset="100%" stopColor="#0D0C0D" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <span className="-mt-2 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">
        {label}
      </span>
    </div>
  );
}

export function SeatMapPicker({
  eventId,
  category,
  seatsAvailable,
  selectedSeats,
  onChangeSelectedSeats
}: SeatMapPickerProps) {
  const layout = useMemo(
    () => buildVenueLayout(eventId, category, seatsAvailable),
    [eventId, category, seatsAvailable]
  );

  const [activeStand, setActiveStand] = useState<string>(layout.stands?.[0] ?? 'North Pavilion');

  const visibleRows = useMemo(() => {
    if (layout.kind !== 'sports') return layout.rows;
    return layout.rows.filter((row) => row.seats.some((s) => s.stand === activeStand));
  }, [layout, activeStand]);

  const toggleSeat = (seat: SeatSlot) => {
    if (seat.status === 'reserved') return;
    if (selectedSeats.includes(seat.id)) {
      onChangeSelectedSeats(selectedSeats.filter((id) => id !== seat.id));
      return;
    }
    if (selectedSeats.length >= seatsAvailable) {
      return;
    }
    onChangeSelectedSeats([...selectedSeats, seat.id]);
  };

  return (
    <div
      className="border border-[var(--border-hairline)] bg-[#100E0F] p-3 text-[#F6F4F5] sm:p-4"
      style={{ borderRadius: '3px' }}
    >
      <StageHeader
        kind={layout.kind}
        category={category}
        activeStand={activeStand}
        onSelectStand={setActiveStand}
      />

      <div className="overflow-x-auto pb-2">
        <div className="mx-auto flex w-max flex-col gap-1.5">
          {visibleRows.map((row) => (
            <div key={row.rowLabel}>
              {row.tierLabel && (
                <div className="mb-1 mt-1.5 text-center font-mono text-[10px] uppercase tracking-wider text-[#9E9499]">
                  {row.tierLabel}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <span className="w-6 shrink-0 font-mono text-[11px] text-[#9E9499]">
                  {row.rowLabel}
                </span>

                <div className="flex items-center gap-1">
                  {row.seats.map((seat) => {
                    const isSelected = selectedSeats.includes(seat.id);
                    const state =
                      seat.status === 'reserved'
                        ? 'reserved'
                        : isSelected
                          ? 'selected'
                          : 'available';

                    return (
                      <div key={seat.id} className="flex items-center">
                        <button
                          type="button"
                          disabled={seat.status === 'reserved'}
                          onClick={() => toggleSeat(seat)}
                          title={`Seat ${seat.id} (${state})`}
                          aria-label={`Seat ${seat.id} ${state}`}
                          aria-pressed={isSelected}
                          className={`flex h-7 w-7 items-center justify-center border border-transparent p-0.5 transition-transform focus:outline-none focus:ring-1 focus:ring-[#FF2E86] ${
                            seat.status === 'reserved'
                              ? 'cursor-not-allowed opacity-70'
                              : 'cursor-pointer hover:scale-105'
                          }`}
                          style={{ borderRadius: '2px', background: 'transparent' }}
                        >
                          <SeatIcon state={state} kind={layout.kind} />
                        </button>
                        {seat.aisleAfter && <div className="w-3 sm:w-5" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-t border-[#2A2326] pt-3 font-mono text-[11px] text-[#C8C0C4]">
        <span className="inline-flex items-center gap-1.5">
          <SeatIcon state="available" kind={layout.kind} />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <SeatIcon state="reserved" kind={layout.kind} />
          Reserved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <SeatIcon state="selected" kind={layout.kind} />
          Selected
        </span>
      </div>

      {seatsAvailable > layout.visualAvailableCount && (
        <p className="mt-2 text-center font-mono text-[11px] text-[#9E9499]">
          Showing {layout.visualAvailableCount} front-tier seats · {seatsAvailable} total available
        </p>
      )}
    </div>
  );
}
