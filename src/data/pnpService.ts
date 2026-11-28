import type {
  GraveyardData,
  HeadData,
  LiveData,
  MapOverview,
  OverviewSummary,
  PlanData,
  PlanV2Data,
  SeatDetail,
  SeatsIndexEntry,
  WorldSnapshot,
} from '../types/pnp';

const REMOTE_BASE = 'https://data.pequalnp.com/';
const SNAPSHOT_BASE = `${import.meta.env.BASE_URL}snapshot/`;

const seatDetailCache = new Map<string, SeatDetail>();

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function loadCachedSnapshot(): Promise<WorldSnapshot> {
  const [head, live, plan, planV2, overview, seatsIndex, map, graveyard] = await Promise.all([
    fetchJson<HeadData>(`${SNAPSHOT_BASE}head.json`, 6000),
    fetchJson<LiveData>(`${SNAPSHOT_BASE}live.json`, 6000),
    fetchJson<PlanData>(`${SNAPSHOT_BASE}plan.json`, 6000),
    fetchJson<PlanV2Data>(`${SNAPSHOT_BASE}plan_v2.json`, 6000).catch(() => null),
    fetchJson<OverviewSummary>(`${SNAPSHOT_BASE}overview.json`, 6000).catch(() => null),
    fetchJson<SeatsIndexEntry[]>(`${SNAPSHOT_BASE}seats.json`, 6000),
    fetchJson<MapOverview>(`${SNAPSHOT_BASE}map.json`, 6000),
    fetchJson<GraveyardData>(`${SNAPSHOT_BASE}graveyard.json`, 6000),
  ]);

  return {
    head,
    live,
    plan,
    planV2,
    overview,
    seatsIndex,
    map,
    graveyard,
    source: 'cached',
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchLiveWorld(previous?: WorldSnapshot | null): Promise<WorldSnapshot> {
  const head = await fetchJson<HeadData>(`${REMOTE_BASE}head.json`, 9000);
  const live = await fetchJson<LiveData>(`${REMOTE_BASE}live.json`, 9000);

  const sameVersion = previous && previous.source === 'live' && previous.head.version === head.version;

  const [plan, planV2, overview, seatsIndex, map, graveyard] = sameVersion
    ? [
        previous.plan,
        previous.planV2 ?? null,
        previous.overview ?? null,
        previous.seatsIndex,
        previous.map,
        previous.graveyard,
      ]
    : await Promise.all([
        head.files.plan
          ? fetchJson<PlanData>(`${REMOTE_BASE}${head.files.plan}`, 9000).catch(
              () => previous?.plan ?? fetchJson<PlanData>(`${SNAPSHOT_BASE}plan.json`)
            )
          : previous?.plan ?? fetchJson<PlanData>(`${SNAPSHOT_BASE}plan.json`),
        head.files.plan_v2
          ? fetchJson<PlanV2Data>(`${REMOTE_BASE}${head.files.plan_v2}`, 9000).catch(
              () =>
                previous?.planV2 ??
                fetchJson<PlanV2Data>(`${SNAPSHOT_BASE}plan_v2.json`).catch(() => null)
            )
          : previous?.planV2 ??
            fetchJson<PlanV2Data>(`${SNAPSHOT_BASE}plan_v2.json`).catch(() => null),
        head.files.overview
          ? fetchJson<OverviewSummary>(`${REMOTE_BASE}${head.files.overview}`, 9000).catch(
              () =>
                previous?.overview ??
                fetchJson<OverviewSummary>(`${SNAPSHOT_BASE}overview.json`).catch(() => null)
            )
          : previous?.overview ??
            fetchJson<OverviewSummary>(`${SNAPSHOT_BASE}overview.json`).catch(() => null),
        head.files.seats
          ? fetchJson<SeatsIndexEntry[]>(`${REMOTE_BASE}${head.files.seats}`, 9000).catch(
              () => previous?.seatsIndex ?? fetchJson<SeatsIndexEntry[]>(`${SNAPSHOT_BASE}seats.json`)
            )
          : previous?.seatsIndex ?? fetchJson<SeatsIndexEntry[]>(`${SNAPSHOT_BASE}seats.json`),
        head.files.map
          ? fetchJson<MapOverview>(`${REMOTE_BASE}${head.files.map}`, 9000).catch(
              () => previous?.map ?? fetchJson<MapOverview>(`${SNAPSHOT_BASE}map.json`)
            )
          : previous?.map ?? fetchJson<MapOverview>(`${SNAPSHOT_BASE}map.json`),
        head.files.graveyard
          ? fetchJson<GraveyardData>(`${REMOTE_BASE}${head.files.graveyard}`, 10000).catch(
              () => previous?.graveyard ?? fetchJson<GraveyardData>(`${SNAPSHOT_BASE}graveyard.json`)
            )
          : previous?.graveyard ?? fetchJson<GraveyardData>(`${SNAPSHOT_BASE}graveyard.json`),
      ]);

  return {
    head,
    live,
    plan,
    planV2,
    overview,
    seatsIndex,
    map,
    graveyard,
    source: 'live',
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchSeatDetail(
  seatId: string,
  seatsIndex: SeatsIndexEntry[]
): Promise<SeatDetail | null> {
  const entry = seatsIndex.find((s) => s.id === seatId);
  if (!entry?.file) return null;

  const cacheKey = `${seatId}:${entry.file}`;
  const cached = seatDetailCache.get(cacheKey);
  if (cached) return cached;

  try {
    const detail = await fetchJson<SeatDetail>(`${REMOTE_BASE}${entry.file}`, 8000);
    seatDetailCache.set(cacheKey, detail);
    return detail;
  } catch {
    return null;
  }
}

export function formatRelativeTime(isoOrEpoch?: string | number | null): string {
  if (!isoOrEpoch) return 'just now';
  const ts =
    typeof isoOrEpoch === 'number'
      ? isoOrEpoch > 1e12
        ? isoOrEpoch
        : isoOrEpoch * 1000
      : Date.parse(isoOrEpoch);
  if (Number.isNaN(ts)) return 'recently';
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}
