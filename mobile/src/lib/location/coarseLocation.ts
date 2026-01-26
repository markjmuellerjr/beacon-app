export type CoarseLocation = {
  publicLat: number;
  publicLng: number;
  cellId: string;
  gridSizeM: number;
};

const METERS_PER_DEG_LAT = 111_320;

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function metersPerDegLng(lat: number) {
  return METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

function toCellId(cellLatIdx: number, cellLngIdx: number, gridSizeM: number) {
  return `g${gridSizeM}:${cellLatIdx}:${cellLngIdx}`;
}

export function coarsenLocation(
  lat: number,
  lng: number,
  gridSizeM = 400,
  jitterFraction = 0.45,
  seed?: number
): CoarseLocation {
  const degLat = gridSizeM / METERS_PER_DEG_LAT;
  const degLng = gridSizeM / metersPerDegLng(lat);

  const cellLatIdx = Math.floor(lat / degLat);
  const cellLngIdx = Math.floor(lng / degLng);

  const cellLat0 = cellLatIdx * degLat;
  const cellLng0 = cellLngIdx * degLng;

  const cellLatCenter = cellLat0 + degLat / 2;
  const cellLngCenter = cellLng0 + degLng / 2;

  // Safety: we jitter within the grid cell so public pins never match exact GPS.
  const maxJitterM = (gridSizeM / 2) * jitterFraction;
  const rnd = seed !== undefined ? mulberry32(seed) : Math.random;

  const jLatM = (rnd() * 2 - 1) * maxJitterM;
  const jLngM = (rnd() * 2 - 1) * maxJitterM;

  const jLatDeg = jLatM / METERS_PER_DEG_LAT;
  const jLngDeg = jLngM / metersPerDegLng(lat);

  return {
    publicLat: cellLatCenter + jLatDeg,
    publicLng: cellLngCenter + jLngDeg,
    cellId: toCellId(cellLatIdx, cellLngIdx, gridSizeM),
    gridSizeM,
  };
}
