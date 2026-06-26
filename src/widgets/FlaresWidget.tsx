import { Flame } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchEditedEvents } from '@/lib/dataloader'
import type { EditedEvents, FlareEvent } from '@/lib/datatypes'
import { formatRelativeTime, formatDateTime } from '@/lib/utils'

const CLASS_COLOR: Record<string, 'default' | 'warning' | 'destructive' | 'secondary'> = {
  C: 'secondary',
  M: 'warning',
  X: 'destructive',
  B: 'default',
  S: 'default',
}

function flareClass(particulars?: string | null): { cls: string; level: number } | null {
  if (!particulars) return null
  const match = particulars.match(/^(\d)?(\d)?([CBMXS])$/i) ?? null
  if (!match) {
    const m = particulars.match(/([CBMXS])(\d+(?:\.\d+)?)/i)
    if (m) {
      return { cls: m[1].toUpperCase(), level: parseFloat(m[2]) }
    }
    return null
  }
  // particulars1 in SWPC format like "SF" "1N" - ambiguous; prefer specifics
  const cls = particulars[0]?.toUpperCase() || 'X'
  const levelMatch = particulars.match(/(\d+(?:\.\d+)?)/)
  return { cls, level: levelMatch ? parseFloat(levelMatch[1]) : 0 }
}

export function FlaresWidget() {
  const state = useApiData<EditedEvents>('sw:flares', () => fetchEditedEvents())

  const flares = state.status === 'ok'
    ? state.data.filter((e) => e.type === 'FLA').slice(0, 30)
    : []

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3 pt-2 space-y-2">
        {state.status === 'loading' && (
          <div className="space-y-2 p-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        )}
        {state.status === 'error' && <div className="p-4 text-sm text-muted-foreground">{state.error}</div>}
        {state.status === 'ok' && flares.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground">No flares in recent edited events.</div>
        )}
        {flares.map((f, i) => <FlareRow key={`${f.begin_datetime}-${i}`} ev={f} />)}
      </div>
    </div>
  )
}

function FlareRow({ ev }: { ev: FlareEvent }) {
  const cls = flareClass(ev.particulars1)
  const isStrong = cls && (cls.cls === 'X' || (cls.cls === 'M' && cls.level >= 5))
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-card/50 p-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Flame className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold font-mono tabular-nums">
            {cls ? `${cls.cls}${Number.isInteger(cls.level) ? cls.level.toFixed(0) : cls.level.toFixed(1)}` : '—'}
          </span>
          <Badge variant={cls ? CLASS_COLOR[cls.cls] ?? 'default' : 'secondary'}>
            {cls?.cls ?? '—'}-class
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground truncate">
          {ev.location ?? 'Unknown location'} · AR{ev.region ?? '—'}
        </div>
        <div className="text-[10px] text-muted-foreground" title={formatDateTime(ev.max_datetime)}>
          peak {formatRelativeTime(ev.max_datetime)} · {isStrong ? 'Significant event' : 'Routine flare'}
        </div>
      </div>
    </div>
  )
}