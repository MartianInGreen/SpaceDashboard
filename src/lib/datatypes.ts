/** Shared TypeScript types for space data sources. */

/* ---------------- Launch Library 2 ---------------- */

export interface LaunchServiceProvider {
  id: number
  name: string
  type?: string
  abbrev?: string
}

export interface RocketConfig {
  id: number
  name: string
  family?: string
  full_name?: string
  variant?: string
}

export interface Mission {
  id?: number
  name: string
  description?: string
  type?: string
  orbit?: { id: number; name: string; abbrev: string }
}

export interface LaunchPad {
  id: number
  name: string
  latitude?: string
  longitude?: string
  location?: { id: number; name: string; country_code: string }
}

export interface LaunchStatus {
  id: number
  name: string
  abbrev?: string
  description?: string
}

export interface Launch {
  id: string
  url?: string
  slug?: string
  name: string
  status: LaunchStatus
  net: string
  window_start: string
  window_end: string
  probability?: number | null
  webcast_live?: boolean
  image?: string | null
  infographic?: string | null
  launch_service_provider: LaunchServiceProvider
  rocket: { id: number; configuration: RocketConfig }
  mission?: Mission | null
  pad?: LaunchPad | null
  program?: unknown[]
  last_updated?: string
}

export interface LaunchListResult {
  count: number
  next: string | null
  previous: string | null
  results: Launch[]
}

/* ---------------- Events (LL2) ---------------- */

export interface EventUpdate {
  id: number
  profile_image?: string
  comment: string
  info_url?: string | null
  created_by: string
  created_on: string
}

export interface EventType {
  id: number
  name: string
}

export interface SpaceEvent {
  id: number
  url?: string
  name: string
  slug?: string
  type: EventType
  description?: string
  updates: EventUpdate[]
  date?: string
  last_updated: string
  location?: string | null
  news_url?: string | null
  video_url?: string | null
}

export interface EventListResult {
  count: number
  next: string | null
  previous: string | null
  results: SpaceEvent[]
}

/* ---------------- News (RSS → rss2json) ---------------- */

export interface NewsItem {
  title: string
  pubDate: string
  link: string
  guid: string
  author: string
  thumbnail: string
  description: string
  content: string
  enclosure?: unknown
  categories?: string[]
}

export interface NewsListResult {
  status: string
  feed?: { url: string; title: string; link: string; description: string; image: string }
  items: NewsItem[]
}

/* ---------------- Space weather ---------------- */

export interface KpEntry {
  time_tag: string
  kp_index: number
  estimated_kp: number
  kp: string // "2Z" "3" etc.
}

export type KpIndexList = KpEntry[]

export interface MagEntry {
  time_tag: string
  bx_gsm: number | string
  by_gsm: number | string
  bz_gsm: number | string
  lon_gsm: number | string
  lat_gsm: number | string
  bt: number | string
}
export type MagList = MagEntry[]

export interface PlasmaEntry {
  time_tag: string
  density: number | string
  speed: number | string
  temperature: number | string
}
export type PlasmaList = PlasmaEntry[]

export interface SolarProbabilityDay {
  date: string
  c_class_1_day: number
  c_class_2_day: number
  c_class_3_day: number
  m_class_1_day: number
  m_class_2_day: number
  m_class_3_day: number
  x_class_1_day: number
  x_class_2_day: number
  x_class_3_day: number
  '10mev_protons_1_day': number
  '10mev_protons_2_day': number
  '10mev_protons_3_day': number
  polar_cap_absorption: string
}
export type SolarProbabilities = SolarProbabilityDay[]

export interface SolarRegion {
  observed_date: string
  region: number
  latitude: number
  longitude: number
  location: string
  area?: number | null
  spot_class?: string | null
  number_spots?: number | null
  mag_class?: string | null
  mag_string?: string | null
  status?: string
  m_xray_events?: number
  x_xray_events?: number
}
export type SolarRegions = SolarRegion[]

export interface FlareEvent {
  begin_datetime: string
  max_datetime: string
  end_datetime: string
  type: string // "FLA"
  particulars1?: string | null // flare class e.g. "SF" → S/C/M/X
  particulars4?: string | null
  location?: string
  region?: number
}
export type EditedEvents = FlareEvent[]

export interface F107Entry {
  time_tag: string
  frequency: number
  flux: number
  reporting_schedule?: string
}
export type FluxList = F107Entry[]

export interface AlertEntry {
  product_id: string
  issue_datetime: string
  message: string
}
export type AlertsList = AlertEntry[]

export type StormScale = 'R' | 'S' | 'G'

export interface ScaleState {
  level: number
  when?: string
  label?: string
}

export interface SpaceWeatherSnapshot {
  generated: number
  scales: { R: ScaleState; S: ScaleState; G: ScaleState }
  kpHistory: KpIndexList
  activeAlerts: AlertsList
}