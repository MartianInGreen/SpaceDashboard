import type { ComponentType } from 'react'
import type { WidgetId } from '@/lib/config'
import {
  Rocket,
  ListOrdered,
  CalendarClock,
  Newspaper,
  Gauge,
  Map as MapIcon,
  Activity,
  Wind,
  Flame,
  Sun,
  Siren,
} from 'lucide-react'

import { NextLaunchWidget } from '@/widgets/NextLaunchWidget'
import { LaunchesWidget } from '@/widgets/LaunchesWidget'
import { EventsWidget } from '@/widgets/EventsWidget'
import { NewsWidget } from '@/widgets/NewsWidget'
import { ScalesWidget } from '@/widgets/ScalesWidget'
import { AuroraMapWidget } from '@/widgets/AuroraMapWidget'
import { KpIndexWidget } from '@/widgets/KpIndexWidget'
import { SolarWindWidget } from '@/widgets/SolarWindWidget'
import { FlaresWidget } from '@/widgets/FlaresWidget'
import { SolarRegionsWidget } from '@/widgets/SolarRegionsWidget'
import { AlertsWidget } from '@/widgets/AlertsWidget'

export interface WidgetMeta {
  id: WidgetId
  title: string
  description: string
  category: 'Launches' | 'News & Events' | 'Space Weather'
  icon: ComponentType<{ className?: string }>
  component: ComponentType<{ config: LayoutAwareConfig }>
  /** sensible default size in grid units */
  defaults: { w: number; h: number }
}

export interface LayoutAwareConfig {
  latitude: number
  longitude: number
  newsSource: 'nasa' | 'esa-md'
}

export const WIDGET_REGISTRY: WidgetMeta[] = [
  {
    id: 'next-launch',
    title: 'Next Launch',
    description: 'Live countdown to the next confirmed rocket launch with mission & payload details.',
    category: 'Launches',
    icon: Rocket,
    component: NextLaunchWidget,
    defaults: { w: 4, h: 9 },
  },
  {
    id: 'launches',
    title: 'Upcoming Launches',
    description: 'Browse the global launch manifest with provider, mission, orbit & countdown.',
    category: 'Launches',
    icon: ListOrdered,
    component: LaunchesWidget,
    defaults: { w: 6, h: 7 },
  },
  {
    id: 'events',
    title: 'Events & Mission Commentary',
    description: 'Live timeline of upcoming events with real-time mission commentary updates.',
    category: 'News & Events',
    icon: CalendarClock,
    component: EventsWidget,
    defaults: { w: 3, h: 7 },
  },
  {
    id: 'news',
    title: 'Space News',
    description: 'Latest headlines from NASA via RSS — no account required.',
    category: 'News & Events',
    icon: Newspaper,
    component: NewsWidget,
    defaults: { w: 3, h: 6 },
  },
  {
    id: 'scales',
    title: 'NOAA Space Weather Scales',
    description: 'R / S / G storm category with impact descriptions from NOAA SWPC.',
    category: 'Space Weather',
    icon: Gauge,
    component: ScalesWidget,
    defaults: { w: 4, h: 5 },
  },
  {
    id: 'aurora',
    title: 'Aurora Forecast Map',
    description: 'SWPC OVATION aurora forecast (tonight / next 30 min North & South).',
    category: 'Space Weather',
    icon: MapIcon,
    component: AuroraMapWidget,
    defaults: { w: 4, h: 6 },
  },
  {
    id: 'kp-index',
    title: 'Planetary K-Index',
    description: '3-hour Kp index and current geomagnetic activity level.',
    category: 'Space Weather',
    icon: Activity,
    component: KpIndexWidget,
    defaults: { w: 4, h: 4 },
  },
  {
    id: 'solar-wind',
    title: 'Solar Wind (DSCOVR/ACE)',
    description: 'Real-time Bz, Bt, plasma speed & density from L1.',
    category: 'Space Weather',
    icon: Wind,
    component: SolarWindWidget,
    defaults: { w: 4, h: 4 },
  },
  {
    id: 'flares',
    title: 'Recent Solar Flares',
    description: 'Edited SWPC flare events with class, location & region.',
    category: 'Space Weather',
    icon: Flame,
    component: FlaresWidget,
    defaults: { w: 3, h: 7 },
  },
  {
    id: 'solar-regions',
    title: 'Active Solar Regions',
    description: 'Tracked sunspot groups with magnetic class & flare probability.',
    category: 'Space Weather',
    icon: Sun,
    component: SolarRegionsWidget,
    defaults: { w: 3, h: 6 },
  },
  {
    id: 'alerts',
    title: 'Alerts Watch',
    description: 'Latest NOAA SWPC alert messages, parsed & summarised.',
    category: 'Space Weather',
    icon: Siren,
    component: AlertsWidget,
    defaults: { w: 6, h: 6 },
  },
]

export function getWidget(id: WidgetId): WidgetMeta | undefined {
  return WIDGET_REGISTRY.find((w) => w.id === id)
}