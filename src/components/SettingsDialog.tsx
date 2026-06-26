import { useState } from 'react'
import { RotateCcw, GripVertical } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { WIDGET_REGISTRY } from '@/widgets/registry'
import { DEFAULT_CONFIG, DEFAULT_LAYOUT, type DashboardConfig, type ThemeMode, type WidgetId } from '@/lib/config'
import { cn } from '@/lib/utils'

interface Props {
  config: DashboardConfig
  setConfig: (updater: (prev: DashboardConfig) => DashboardConfig) => void
}

const CATEGORIES = ['Launches', 'News & Events', 'Space Weather'] as const

export function SettingsDialog({ config, setConfig }: Props) {
  const [open, setOpen] = useState(false)
  const toggles = (id: WidgetId, enabled: boolean) =>
    setConfig((prev) => {
      const nextEnabled = enabled
        ? Array.from(new Set([...prev.enabled, id]))
        : prev.enabled.filter((e) => e !== id)
      let nextLayout = prev.layout
      if (enabled && !prev.layout.some((l) => l.i === id)) {
        const meta = WIDGET_REGISTRY.find((w) => w.id === id)
        if (meta) {
          nextLayout = [...prev.layout, { i: id, w: meta.defaults.w, h: meta.defaults.h, x: 0, y: Infinity } as any]
        }
      }
      return { ...prev, enabled: nextEnabled, layout: nextLayout }
    })

  const reset = () =>
    setConfig(() => ({
      ...DEFAULT_CONFIG,
      theme: config.theme, // keep their theme
    }))

  const resetLayout = () =>
    setConfig((prev) => ({
      ...prev,
      layout: DEFAULT_LAYOUT.filter((l) => prev.enabled.includes(l.i)),
    }))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 cursor-pointer">
          <GripVertical className="h-4 w-4" /> Widgets
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customise your dashboard</DialogTitle>
          <DialogDescription>
            Toggle widgets on/off and rearrange them by dragging their header. Resize from the corner. Your setup is saved locally — no account needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* appearance */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Appearance</h3>
            <div className="flex items-center justify-between">
              <span className="text-sm">Theme</span>
              <div className="inline-flex rounded-md border border-border overflow-hidden">
                {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setConfig((p) => ({ ...p, theme: m }))}
                    className={cn(
                      'px-3 py-1 text-xs cursor-pointer capitalize',
                      config.theme === m ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-accent',
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* location */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Your location</h3>
            <p className="text-xs text-muted-foreground">Used by the aurora widget to pick a default hemisphere and highlight your latitude.</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-muted-foreground">
                Latitude
                <input
                  type="number" min={-90} max={90} step={0.1}
                  value={config.latitude}
                  onChange={(e) => setConfig((p) => ({ ...p, latitude: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Longitude
                <input
                  type="number" min={-180} max={180} step={0.1}
                  value={config.longitude}
                  onChange={(e) => setConfig((p) => ({ ...p, longitude: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            </div>
          </section>

          {/* refresh */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Refresh</h3>
            <div className="flex items-center justify-between">
              <span className="text-sm">Auto-refresh every</span>
              <select
                value={config.refreshSeconds}
                onChange={(e) => setConfig((p) => ({ ...p, refreshSeconds: Number(e.target.value) }))}
                className="rounded-md border border-input bg-background px-2 py-1.5 text-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value={120}>2 minutes</option>
                <option value={300}>5 minutes</option>
                <option value={600}>10 minutes</option>
                <option value={1800}>30 minutes</option>
              </select>
            </div>
          </section>

          {/* widget toggles */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Widgets</h3>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={resetLayout} className="text-xs cursor-pointer">Reset layout</Button>
                <Button size="sm" variant="ghost" onClick={reset} className="text-xs cursor-pointer">
                  <RotateCcw className="h-3 w-3" /> Reset all
                </Button>
              </div>
            </div>

            {CATEGORIES.map((cat) => (
              <div key={cat} className="space-y-2">
                <Badge variant="secondary" className="text-[10px]">{cat}</Badge>
                <div className="space-y-1">
                  {WIDGET_REGISTRY.filter((w) => w.category === cat).map((w) => {
                    const enabled = config.enabled.includes(w.id)
                    const Icon = w.icon
                    return (
                      <label
                        key={w.id}
                        className={cn(
                          'flex items-center gap-3 rounded-md border border-border p-2 cursor-pointer transition-colors',
                          enabled ? 'bg-card' : 'bg-muted/40 opacity-70 hover:opacity-100',
                        )}
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium">{w.title}</div>
                          <div className="text-xs text-muted-foreground line-clamp-1">{w.description}</div>
                        </div>
                        <Switch
                          checked={enabled}
                          onCheckedChange={(c) => toggles(w.id, c)}
                        />
                      </label>
                    )
                  })}
                </div>
              </div>
            ))}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}