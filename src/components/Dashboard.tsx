import { useCallback, useEffect, useMemo, useState } from 'react'
import GridLayout, { WidthProvider } from 'react-grid-layout/legacy'
import type { Layout, LayoutItem } from 'react-grid-layout'
import { WidgetCard } from '@/components/WidgetCard'
import { getWidget } from '@/widgets/registry'
import { cn } from '@/lib/utils'
import { refreshKey, refreshAll, peekKeys } from '@/lib/dataloader'
import type { DashboardConfig, WidgetId, WidgetLayoutItem } from '@/lib/config'
import type { LayoutAwareConfig } from '@/widgets/registry'

const ResponsiveGrid = WidthProvider(GridLayout)

interface WidgetDataKeys {
  [k: string]: string[]
}

/** Which dataloader cache keys each widget subscribes to (for badges/refresh). */
const WIDGET_KEYS: WidgetDataKeys = {
  'next-launch': ['launches:next'],
  launches: ['launches:upcoming'],
  events: ['events:upcoming'],
  news: ['news:nasa'],
  scales: ['sw:snapshot'],
  aurora: [],
  'kp-index': ['sw:kp'],
  'solar-wind': ['sw:mag', 'sw:plasma'],
  flares: ['sw:flares'],
  'solar-regions': ['sw:regions', 'sw:probs'],
  alerts: ['sw:alerts'],
}

interface DashboardProps {
  config: DashboardConfig
  setConfig: (updater: (prev: DashboardConfig) => DashboardConfig) => void
  editMode: boolean
}

export function Dashboard({ config, setConfig, editMode }: DashboardProps) {
  // Layout we feed to RGL (only enabled widgets).
  const layout = useMemo<LayoutItem[]>(() => {
    return config.layout
      .filter((item) => config.enabled.includes(item.i))
      .map((item) => ({ ...item, minW: 2, minH: 3 }))
  }, [config.layout, config.enabled])

  const handleLayoutChange = useCallback(
    (next: Layout) => {
      // Only respond to user-initiated changes when widget set matches
      const normalized: WidgetLayoutItem[] = (next as readonly LayoutItem[])
        .filter((l) => config.enabled.includes(l.i as WidgetId))
        .map((l) => ({ i: l.i as WidgetId, x: l.x, y: l.y, w: l.w, h: l.h }))
      setConfig((prev) => ({ ...prev, layout: normalized }))
    },
    [config.enabled, setConfig],
  )

  const removeWidget = useCallback(
    (id: WidgetId) => {
      setConfig((prev) => ({
        ...prev,
        enabled: prev.enabled.filter((e) => e !== id),
        layout: prev.layout.filter((l) => l.i !== id),
      }))
    },
    [setConfig],
  )

  // global refresh sweep: every config.refreshSeconds
  useEffect(() => {
    const ms = Math.max(60, config.refreshSeconds) * 1000
    const t = setInterval(() => refreshAll(), ms)
    return () => clearInterval(t)
  }, [config.refreshSeconds])

  return (
    <ResponsiveGrid
      className={cn('layout', editMode && 'edit-mode')}
      layout={layout}
      cols={12}
      rowHeight={56}
      margin={[14, 14]}
      containerPadding={[0, 0]}
      draggableHandle=".widget-drag-handle"
      isDraggable
      isResizable
      isBounded
      compactType="vertical"
      preventCollision={false}
      onLayoutChange={handleLayoutChange}
      useCSSTransforms
    >
      {config.enabled.map((id) => {
        const meta = getWidget(id)
        if (!meta) return null
        const Body = meta.component
        const layoutProps: LayoutAwareConfig = {
          latitude: config.latitude,
          longitude: config.longitude,
          newsSource: config.newsSource,
        }
        return (
          <div key={id} className="overflow-hidden">
            <WidgetShell
              id={id}
              title={meta.title}
              icon={meta.icon}
              onClose={() => removeWidget(id)}
              body={<Body config={layoutProps} />}
            />
          </div>
        )
      })}
    </ResponsiveGrid>
  )
}

/**
 * Shell that pairs a widget body with its chrome and exposes the refresh &
 * close buttons. Pulls the widget's "updated X ago / error" badge from the
 * dataloader store.
 */
function WidgetShell({
  id,
  title,
  icon,
  onClose,
  body,
}: {
  id: WidgetId
  title: string
  icon?: React.ComponentType<{ className?: string }>
  onClose: () => void
  body: React.ReactNode
}) {
  const keys = WIDGET_KEYS[id] ?? []
  const [badge, setBadge] = useState(() => peekKeys(keys))

  useEffect(() => {
    if (!keys.length) return
    setBadge(peekKeys(keys))
    const t = setInterval(() => setBadge(peekKeys(keys)), 2000)
    return () => clearInterval(t)
  }, [keys])

  return (
    <WidgetCard
      title={title}
      icon={icon}
      refreshedAt={keys.length ? badge.refreshedAt : undefined}
      error={keys.length ? badge.error : undefined}
      onRefresh={keys.length ? () => keys.forEach(refreshKey) : undefined}
      onClose={onClose}
    >
      {body}
    </WidgetCard>
  )
}