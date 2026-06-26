/**
 * Data loader for keyless public space data sources:
 *  - Launches & events: Launch Library 2 (https://ll.thespacedevs.com)
 *  - News: NASA RSS via rss2json
 *  - Space weather: NOAA SWPC JSON services + DSCOVR/ACE solar wind
 *  - NOAA alerts → parsed into R/S/G scales
 * Pure client-side, no accounts or keys. Uses a tiny in-memory cache with
 *  background refresh so widgets mount instantly (cached ) then update.
 */

import type { SpaceWeatherSnapshot } from './datatypes'

/* --------------------------------------------------------------- types */
export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T; refreshed: number }
  | { status: 'error'; error: string; refreshed: number }

interface CacheEntry<T> {
  promise: Promise<T> | null
  data: T | null
  error: string | null
  refreshed: number
  subscribers: Set<(s: ApiState<T>) => void>
  lastFetch: number
  pollMs: number
  ttlMs: number
}

/* --------------------------------------------------------------- cache */
const store = new Map<string, CacheEntry<any>>()
const FETCHERS = new Map<string, () => Promise<unknown>>()

function getEntry<T>(key: string, ttlMs?: number, pollMs?: number): CacheEntry<T> {
  const existing = store.get(key) as CacheEntry<T> | undefined
  if (existing) return existing
  const entry: CacheEntry<T> = {
    promise: null,
    data: null,
    error: null,
    refreshed: 0,
    subscribers: new Set(),
    lastFetch: 0,
    pollMs: pollMs ?? 60_000,
    ttlMs: ttlMs ?? 60_000,
  }
  store.set(key, entry)
  return entry
}

function notify<T>(entry: CacheEntry<T>) {
  const state: ApiState<T> = entry.error
    ? { status: 'error', error: entry.error, refreshed: entry.refreshed }
    : entry.data
      ? { status: 'ok', data: entry.data, refreshed: entry.refreshed }
      : { status: 'loading' }
  for (const sub of entry.subscribers) sub(state)
}

async function runFetch<T>(
  key: string,
  ttlMs: number,
  pollMs: number,
  fetcher: () => Promise<T>,
) {
  const entry = getEntry<T>(key, ttlMs, pollMs)
  const now = Date.now()
  if (entry.promise) {
    // a request is in flight; tag along
    return entry.promise
  }
  const stale = entry.data == null || now - entry.refreshed > ttlMs
  if (!stale) return entry.data
  entry.promise = fetcher()
    .then((data) => {
      entry.data = data
      entry.error = null
      entry.refreshed = Date.now()
      entry.promise = null
      notify(entry)
      schedulePoll(key, ttlMs, pollMs, fetcher)
      return data
    })
    .catch((err: unknown) => {
      // keep stale data if we have it; surface error
      entry.error = err instanceof Error ? err.message : String(err)
      entry.refreshed = Date.now()
      entry.promise = null
      notify(entry)
      schedulePoll(key, ttlMs, pollMs, fetcher)
      throw err
    })
  notify(entry)
  return entry.promise
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()
function schedulePoll<T>(
  key: string,
  ttlMs: number,
  pollMs: number,
  fetcher: () => Promise<T>,
) {
  const existing = timers.get(key)
  if (existing) clearTimeout(existing)
  const t = setTimeout(() => {
    runFetch(key, ttlMs, pollMs, fetcher).catch(() => {})
  }, pollMs)
  timers.set(key, t)
}

/* --------------------------------------------------------------- subscribe hook shim */
const listeners = new Map<string, number>()

/** Subscribe to a data key. Returns an unsubscribe function. */
export function subscribe<T>(
  key: string,
  state: ApiState<T>,
  setter: (s: ApiState<T>) => void,
) {
  const entry = getEntry<T>(key, 60_000, 60_000)
  entry.subscribers.add(setter)
  listeners.set(key, (listeners.get(key) ?? 0) + 1)
  if (state.status === 'loading' && entry.data) {
    setter({ status: 'ok', data: entry.data, refreshed: entry.refreshed })
  }
  return () => {
    entry.subscribers.delete(setter)
    const c = (listeners.get(key) ?? 0) - 1
    listeners.set(key, c)
    if (c <= 0) {
      const t = timers.get(key)
      if (t) clearTimeout(t)
      timers.delete(key)
    }
  }
}

export function currentState<T>(key: string): ApiState<T> {
  const entry = getEntry<T>(key, 60_000, 60_000)
  if (entry.error && !entry.data) return { status: 'error', error: entry.error, refreshed: entry.refreshed }
  if (entry.data) return { status: 'ok', data: entry.data, refreshed: entry.refreshed }
  return { status: 'loading' }
}

/** Force a re-poll immediately. */
export function refresh<T>(key: string, ttlMs: number, pollMs: number, fetcher: () => Promise<T>) {
  void runFetch(key, ttlMs, pollMs, () => {
    // bust cache
    const e = getEntry<T>(key, ttlMs, pollMs)
    e.refreshed = 0
    return fetcher()
  })
}

/* --------------------------------------------------------------- HTTP helper */
async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return (await res.json()) as T
}

/* --------------------------------------------------------------- generic request */
function request<T>(key: string, ttlMs: number, pollMs: number, fetcher: () => Promise<T>) {
  // remember the fetcher so the per-widget refresh buttons and the global
  // sweep can re-run it without re-importing every endpoint.
  FETCHERS.set(key, fetcher)
  // kick off if needed
  void runFetch(key, ttlMs, pollMs, fetcher).catch(() => {})
  return currentState<T>(key)
}

/** Re-fetch a single data key immediately (used by widget refresh buttons). */
export function refreshKey(key: string): void {
  const fn = FETCHERS.get(key)
  if (!fn) return
  const e = getEntry(key)
  e.refreshed = 0
  e.error = null
  void runFetch(key, e.ttlMs, e.pollMs, fn as () => Promise<unknown>).catch(() => {})
}

/** Re-fetch every known data key (header "Refresh all" / refresh sweep). */
export function refreshAll(): void {
  for (const key of FETCHERS.keys()) refreshKey(key)
}

/** Look at the cache state of several keys without subscribing (for badges). */
export function peekKeys(keys: string[]): { refreshedAt: number; error: boolean; loading: boolean } {
  let refreshedAt = 0
  let loading = false
  let error = false
  for (const k of keys) {
    const e = store.get(k)
    if (!e) loading = true
    if (e && e.refreshed > refreshedAt) refreshedAt = e.refreshed
    if (e && e.data == null && !e.error) loading = true
    if (e && e.error) error = true
    const subs = listeners.get(k) ?? 0
    if (subs > 0 && e?.promise) loading = true
  }
  return { refreshedAt, error, loading }
}

/* --------------------------------------------------------------- endpoints */
const LL2 = 'https://ll.thespacedevs.com/2.2.0'
const SWPC = 'https://services.swpc.noaa.gov'

import type {
  LaunchListResult,
  EventListResult,
  NewsListResult,
} from './datatypes'

export function fetchLaunches(initialLimit = 20) {
  return request<LaunchListResult>(
    'launches:upcoming',
    5 * 60_000,
    5 * 60_000,
    async () => {
      const data = await getJson<LaunchListResult>(`${LL2}/launch/upcoming/?limit=${initialLimit}&ordering=net&format=json`)
      return data
    },
  )
}

export function fetchNextLaunch() {
  return request<LaunchListResult>(
    'launches:next',
    2 * 60_000,
    2 * 60_000,
    async () => {
      const data = await getJson<LaunchListResult>(`${LL2}/launch/upcoming/?limit=1&ordering=net&mode=summary&format=json`)
      return data
    },
  )
}

export function fetchEvents(limit = 12) {
  return request<EventListResult>(
    'events:upcoming',
    5 * 60_000,
    5 * 60_000,
    async () => {
      const data = await getJson<EventListResult>(`${LL2}/event/upcoming/?limit=${limit}&format=json`)
      return data
    },
  )
}

export function fetchLaunchDetail(id: string) {
  return request<LaunchListResult['results'][number]>(
    `launch:${id}`,
    60_000,
    60_000,
    async () => {
      const data = await getJson<LaunchListResult['results'][number]>(`${LL2}/launch/${id}/?format=json`)
      return data
    },
  )
}

export function fetchNews(limit = 12) {
  return request<NewsListResult>(
    'news:nasa',
    15 * 60_000,
    15 * 60_000,
    async () => {
      const url = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent('https://www.nasa.gov/news-release/feed/')}`
      const data = await getJson<NewsListResult>(url)
      if (data.status !== 'ok') throw new Error(`rss2json: ${data.status}`)
      return data
    },
  )
}

/* --------------------------------------------------------------- space weather */
import type {
  KpIndexList,
  MagList,
  PlasmaList,
  SolarProbabilities,
  SolarRegions,
  EditedEvents,
  FluxList,
  AlertsList,
} from './datatypes'

export function fetchKpIndex() {
  return request<KpIndexList>(
    'sw:kp',
    10 * 60_000,
    10 * 60_000,
    () => getJson<KpIndexList>(`${SWPC}/json/planetary_k_index_1m.json`),
  )
}

export function fetchKp3h() {
  return request<{ results: Array<{ time_tag: string; kp: number }> }>(
    'sw:kp3h',
    15 * 60_000,
    15 * 60_000,
    () => getJson(`${SWPC}/products/noaa-planetary-k-index.json`),
  )
}

export function fetchSolarWindMag() {
  return request<MagList>(
    'sw:mag',
    5 * 60_000,
    5 * 60_000,
    () => getJson<MagList>(`${SWPC}/products/solar-wind/mag-5-minute.json`),
  )
}

export function fetchSolarWindPlasma() {
  return request<PlasmaList>(
    'sw:plasma',
    5 * 60_000,
    5 * 60_000,
    () => getJson<PlasmaList>(`${SWPC}/products/solar-wind/plasma-2-hour.json`),
  )
}

export function fetchSolarProbabilities() {
  return request<SolarProbabilities>(
    'sw:probs',
    60 * 60_000,
    60 * 60_000,
    () => getJson<SolarProbabilities>(`${SWPC}/json/solar_probabilities.json`),
  )
}

export function fetchSolarRegions() {
  return request<SolarRegions>(
    'sw:regions',
    60 * 60_000,
    60 * 60_000,
    () => getJson<SolarRegions>(`${SWPC}/json/solar_regions.json`),
  )
}

export function fetchEditedEvents() {
  return request<EditedEvents>(
    'sw:flares',
    30 * 60_000,
    30 * 60_000,
    () => getJson<EditedEvents>(`${SWPC}/json/edited_events.json`),
  )
}

export function fetchF107() {
  return request<FluxList>(
    'sw:f107',
    60 * 60_000,
    60 * 60_000,
    () => getJson<FluxList>(`${SWPC}/json/f107_cm_flux.json`),
  )
}

export function fetchAlerts() {
  return request<AlertsList>(
    'sw:alerts',
    10 * 60_000,
    10 * 60_000,
    () => getJson<AlertsList>(`${SWPC}/products/alerts.json`),
  )
}

/** Combined snapshot used by the NOAA Scales widget and the Aurora card header. */
export function fetchSpaceWeatherSnapshot() {
  return request<SpaceWeatherSnapshot>('sw:snapshot', 10 * 60_000, 10 * 60_000, buildSnapshot)
}

async function buildSnapshot(): Promise<SpaceWeatherSnapshot> {
  const [alerts, kp] = await Promise.all([fetchAlertsData(), fetchKpData()])
  const scales = parseScales(alerts)
  let biggestG = scales.G
  let biggestR = scales.R
  let biggestS = scales.S
  if (kp.length > 0) {
    const maxKp = Math.max(...kp.slice(-12).map((k) => (k.estimated_kp ?? 0)))
    const g = kpToG(maxKp)
    if (g > biggestG.level) biggestG = { level: g, when: new Date().toISOString() }
  }
  const activeAlerts = alerts.slice(0, 12)
  return {
    generated: Date.now(),
    scales: { R: biggestR, S: biggestS, G: biggestG },
    kpHistory: kp,
    activeAlerts,
  }
}

async function fetchAlertsData() {
  try {
    return await getJson<AlertsList>(`${SWPC}/products/alerts.json`)
  } catch {
    return [] as AlertsList
  }
}
async function fetchKpData() {
  try {
    return await getJson<KpIndexList>(`${SWPC}/json/planetary_k_index_1m.json`)
  } catch {
    return [] as KpIndexList
  }
}

/** Convert Kp (0-9, may be fractional) to storm scale G level 0..5 */
function kpToG(kp: number): number {
  if (kp < 5) return 0
  if (kp < 6) return 1
  if (kp < 7) return 2
  if (kp < 8) return 3
  if (kp < 9) return 4
  return 5
}

/* --------------------------------------------------------------- parsing helpers */

/**
 * Parse NOAA SWPC alerts into R/S/G scale categories.
 * Product ID prefixes follow SWPC convention:
 *   WATA30/50 etc = S (radiation storm alerts)  → not reliable, also include ALTEF3/ALTEF2
 *   ALT*EFn (e.g. EF2/EF3) → R (radio blackout) — polar cap absorption
 *   WARKnn (n≥5) → G (geomagnetic storm)
 *   SUMXM5 etc → flare summary M5+ implies R-class
 *
 * Heuristic kept intentionally simple: use Kp warnings for G and the
 * SWMC codes present in the live alerts.
 */
function parseAlert(alert: { product_id: string; message: string; issue_datetime: string }) {
  const code = alert.product_id.toUpperCase()
  const m = alert.message
  const when = alert.issue_datetime
  // Radio Blackout (R-class) from flare alerts & blackout alerts
  if (code.startsWith('ALTEF') || code.includes('ALTTP')) {
    const fl = m.match(/X(\d+(?:\.\d+)?)\s/) || m.match(/\bM(\d+(?:\.\d+)?)\s/)
    if (fl) {
      const v = parseFloat(fl[1])
      const cls = fl[0][0]
      let level = 0
      if (cls === 'M' && v >= 1) level = 1
      if (cls === 'M' && v >= 5) level = 2
      if (cls === 'X' && v >= 1) level = 2
      if (cls === 'X' && v >= 5) level = 3
      if (cls === 'X' && v >= 9) level = 4
      return { scale: 'R' as const, level, when }
    }
    if (code.startsWith('ALTEF')) {
      // Polar Cap Absorption event implies R2+ per SWMC
      return { scale: 'R' as const, level: 2, when }
    }
  }
  if (code.startsWith('WARK')) {
    const num = parseInt(code.slice(4), 10)
    const g = kpToG(num)
    if (g >= 1) return { scale: 'G' as const, level: g, when }
  }
  if (code.startsWith('WATA')) {
    // radiation storm (S-class). Numbers 10,30,50 common.
    const num = parseInt(code.slice(4), 10)
    let level = 1
    if (num >= 100) level = 3
    if (num >= 1000) level = 4
    if (num >= 10000) level = 5
    return { scale: 'S' as const, level, when }
  }
  if (code.startsWith('SUM10R') || code.startsWith('BHI')) {
    // proton summary
    return null
  }
  return null
}

interface ScaleState {
  level: number
  when?: string
  label?: string
}

function parseScales(alerts: AlertsList): { R: ScaleState; S: ScaleState; G: ScaleState } {
  const init: ScaleState = { level: 0 }
  const state: { R: ScaleState; S: ScaleState; G: ScaleState } = { R: { ...init }, S: { ...init }, G: { ...init } }
  for (const a of alerts) {
    const parsed = parseAlert(a)
    if (!parsed) continue
    if (parsed.level > state[parsed.scale].level) {
      state[parsed.scale] = { level: parsed.level, when: parsed.when }
    }
  }
  return state
}

/* refresh manager exposed sidebar */
export type { SpaceWeatherSnapshot }
export { parseAlert, parseScales, kpToG }