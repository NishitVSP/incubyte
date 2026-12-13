export type VenueKind = 'cinema' | 'sports' | 'comedy' | 'concert' | 'conference';

export interface SeatSlot {
  id: string;
  row: string;
  number: number;
  status: 'available' | 'reserved';
  aisleAfter?: boolean;
  stand?: string;
}

export interface SeatRowGroup {
  rowLabel: string;
  tierLabel?: string;
  seats: SeatSlot[];
}

export interface VenueLayout {
  kind: VenueKind;
  rows: SeatRowGroup[];
  stands?: string[];
  visualAvailableCount: number;
}

export function resolveVenueKind(category: string): VenueKind {
  const normalized = category.trim().toLowerCase();
  if (normalized === 'movie' || normalized === 'theatre') return 'cinema';
  if (normalized === 'sports') return 'sports';
  if (normalized === 'comedy') return 'comedy';
  if (normalized === 'concert' || normalized === 'festival') return 'concert';
  return 'conference';
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRowBlueprint(kind: VenueKind): Array<{
  rowLabel: string;
  count: number;
  aisleAfterIndex?: number;
  tierLabel?: string;
  stand?: string;
}> {
  if (kind === 'sports') {
    return [
      { rowLabel: 'N1', count: 8, aisleAfterIndex: 3, stand: 'North Pavilion' },
      { rowLabel: 'N2', count: 8, aisleAfterIndex: 3, stand: 'North Pavilion' },
      { rowLabel: 'E1', count: 8, aisleAfterIndex: 3, stand: 'East Stand' },
      { rowLabel: 'E2', count: 8, aisleAfterIndex: 3, stand: 'East Stand' },
      { rowLabel: 'S1', count: 8, aisleAfterIndex: 3, stand: 'South Terrace' },
      { rowLabel: 'S2', count: 8, aisleAfterIndex: 3, stand: 'South Terrace' },
      { rowLabel: 'W1', count: 8, aisleAfterIndex: 3, stand: 'West Box' },
      { rowLabel: 'W2', count: 8, aisleAfterIndex: 3, stand: 'West Box' }
    ];
  }

  if (kind === 'comedy') {
    return [
      { rowLabel: 'T1', count: 6, aisleAfterIndex: 1, tierLabel: 'Front Cabaret' },
      { rowLabel: 'T2', count: 6, aisleAfterIndex: 2 },
      { rowLabel: 'A', count: 8, aisleAfterIndex: 3, tierLabel: 'Club Gallery' },
      { rowLabel: 'B', count: 8, aisleAfterIndex: 3 },
      { rowLabel: 'C', count: 8, aisleAfterIndex: 3 }
    ];
  }

  if (kind === 'concert') {
    return [
      { rowLabel: 'P1', count: 8, aisleAfterIndex: 3, tierLabel: 'Fan Pit' },
      { rowLabel: 'P2', count: 8, aisleAfterIndex: 3 },
      { rowLabel: 'A', count: 10, aisleAfterIndex: 4, tierLabel: 'Lower Bowl' },
      { rowLabel: 'B', count: 10, aisleAfterIndex: 4 },
      { rowLabel: 'C', count: 10, aisleAfterIndex: 4 }
    ];
  }

  if (kind === 'conference') {
    return [
      { rowLabel: 'A', count: 8, aisleAfterIndex: 3, tierLabel: 'Front Rows' },
      { rowLabel: 'B', count: 8, aisleAfterIndex: 3 },
      { rowLabel: 'C', count: 10, aisleAfterIndex: 4, tierLabel: 'Main Hall' },
      { rowLabel: 'D', count: 10, aisleAfterIndex: 4 },
      { rowLabel: 'E', count: 10, aisleAfterIndex: 4 }
    ];
  }

  // Cinema / Theatre (modeled after curved staggered rows)
  return [
    { rowLabel: 'A', count: 6, aisleAfterIndex: 2, tierLabel: 'Prime Front' },
    { rowLabel: 'B', count: 8, aisleAfterIndex: 3 },
    { rowLabel: 'C', count: 10, aisleAfterIndex: 4, tierLabel: 'Classic Tiers' },
    { rowLabel: 'D', count: 10, aisleAfterIndex: 4 },
    { rowLabel: 'E', count: 10, aisleAfterIndex: 4 },
    { rowLabel: 'F', count: 8, aisleAfterIndex: 3 }
  ];
}

/**
 * Builds a deterministic pictorial seat map tailored to the event category and remaining capacity.
 */
export function buildVenueLayout(
  eventId: string,
  category: string,
  seatsAvailable: number
): VenueLayout {
  const kind = resolveVenueKind(category);
  const blueprint = createRowBlueprint(kind);
  const totalSlots = blueprint.reduce((sum, r) => sum + r.count, 0);

  const clampedAvailable = Math.max(0, Math.min(seatsAvailable, totalSlots));
  const reservedTarget = totalSlots - clampedAvailable;

  // Deterministic pseudo-random shuffle of slot indices for realistic reserved seat placement
  const indices = Array.from({ length: totalSlots }, (_, idx) => idx);
  let seed = hashSeed(eventId || 'event');
  for (let i = indices.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }

  const reservedSet = new Set<number>(indices.slice(0, reservedTarget));

  let cursor = 0;
  const rows: SeatRowGroup[] = blueprint.map((row) => {
    const seats: SeatSlot[] = [];
    for (let i = 0; i < row.count; i += 1) {
      const seatNumber = i + 1;
      const isReserved = reservedSet.has(cursor);
      seats.push({
        id: `${row.rowLabel}-${seatNumber}`,
        row: row.rowLabel,
        number: seatNumber,
        status: isReserved ? 'reserved' : 'available',
        aisleAfter: row.aisleAfterIndex === i,
        stand: row.stand
      });
      cursor += 1;
    }
    return {
      rowLabel: row.rowLabel,
      tierLabel: row.tierLabel,
      seats
    };
  });

  const stands =
    kind === 'sports' ? ['North Pavilion', 'East Stand', 'South Terrace', 'West Box'] : undefined;

  return {
    kind,
    rows,
    stands,
    visualAvailableCount: clampedAvailable
  };
}

/**
 * Returns ordered list of available seat IDs in the layout.
 */
export function getAvailableSeatIds(layout: VenueLayout): string[] {
  return layout.rows.flatMap((row) =>
    row.seats.filter((seat) => seat.status === 'available').map((seat) => seat.id)
  );
}
