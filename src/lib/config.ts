/** A widget instance the user can enable, resize & move inside the dashboard. */

export type WidgetId =
  | 'next-launch'
  | 'launches'
  | 'events'
  | 'news'
  | 'scales'
  | 'aurora'
  | 'kp-index'
  | 'solar-wind'
  | 'flares'
  | 'solar-regions'
  | 'alerts'

export interface WidgetLayoutItem {
  i: WidgetId
  /** columns occupied */
  w: number
  /** rows occupied (in grid units, 1 row = ~60px) */
  h: number
  /** column start */
  x: number
  /** row start */
  y: number
}

export type ThemeMode = 'system' | 'dark' | 'light'

export interface DashboardConfig {
  /** ordered instances in the grid (only enabled ones persist position here) */
  layout: WidgetLayoutItem[]
  /** which widgets are enabled */
  enabled: WidgetId[]
  theme: ThemeMode
  /** seconds between refresh sweeps */
  refreshSeconds: number
  /** news source label */
  newsSource: 'nasa' | 'esa-md'
  /** default grid density for breakpoints */
  compactMode: boolean
  /** user's latitude for aurora visibility */
  latitude: number
  /** user's longitude */
  longitude: number
}

export const DEFAULT_LAYOUT: WidgetLayoutItem[] = [
  { i: 'next-launch', x: 0, y: 0, w: 4, h: 9 },
  { i: 'scales', x: 4, y: 0, w: 4, h: 5 },
  { i: 'aurora', x: 8, y: 0, w: 4, h: 6 },
  { i: 'kp-index', x: 4, y: 5, w: 4, h: 4 },
  { i: 'solar-wind', x: 8, y: 6, w: 4, h: 4 },
  { i: 'launches', x: 0, y: 9, w: 6, h: 7 },
  { i: 'events', x: 6, y: 10, w: 3, h: 7 },
  { i: 'flares', x: 9, y: 10, w: 3, h: 7 },
  { i: 'alerts', x: 0, y: 16, w: 6, h: 6 },
  { i: 'solar-regions', x: 6, y: 17, w: 3, h: 6 },
  { i: 'news', x: 9, y: 17, w: 3, h: 6 },
]

export const DEFAULT_CONFIG: DashboardConfig = {
  layout: DEFAULT_LAYOUT,
  enabled: [
    'next-launch',
    'launches',
    'events',
    'news',
    'scales',
    'aurora',
    'kp-index',
    'solar-wind',
    'flares',
    'solar-regions',
    'alerts',
  ],
  theme: 'system',
  refreshSeconds: 300,
  newsSource: 'nasa',
  compactMode: false,
  latitude: 45,
  longitude: 0,
}