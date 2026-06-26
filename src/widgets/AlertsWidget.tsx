import { Siren, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchAlerts } from '@/lib/dataloader'
import type { AlertsList, AlertEntry } from '@/lib/datatypes'
import { formatRelativeTime } from '@/lib/utils'

const CATEGORY: Record<string, { scale: 'R' | 'S' | 'G' | 'info'; label: string }> = {
  WARK: { scale: 'G', label: 'K-index warning' },
  WARSUD: { scale: 'G', label: 'Sudden impulse' },
  WATA: { scale: 'S', label: 'Proton alert' },
  BHI: { scale: 'info', label: '10cm flux' },
  SUM10R: { scale: 'info', label: 'Flux summary' },
  SUMXM5: { scale: 'R', label: 'M5+ flare' },
  ALTEF: { scale: 'R', label: 'Polar cap absorption' },
  ALTTP: { scale: 'R', label: 'Type II burst' },
  SUMX01: { scale: 'R', label: 'X-ray summary' },
}

function categoryFor(code: string) {
  const upper = code.toUpperCase()
  const prefix = Object.keys(CATEGORY).find((p) => upper.startsWith(p))
  return prefix ? CATEGORY[prefix] : { scale: 'info' as const, label: 'Summary' }
}

const SCALE_BADGE: Record<string, 'warning' | 'danger' | 'secondary' | 'success'> = {
  R: 'danger',
  S: 'warning',
  G: 'warning',
  info: 'secondary',
}

export function AlertsWidget() {
  const state = useApiData<AlertsList>('sw:alerts', () => fetchAlerts())

  const alerts = state.status === 'ok' ? state.data.slice(0, 25) : []

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3 pt-2 space-y-2">
        {state.status === 'loading' && (
          <div className="space-y-2 p-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        )}
        {state.status === 'error' && <div className="p-4 text-sm text-muted-foreground">{state.error}</div>}
        {state.status === 'ok' && alerts.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground">No active alerts.</div>
        )}
        {alerts.map((a, i) => <AlertRow key={`${a.product_id}-${i}`} alert={a} />)}
      </div>
    </div>
  )
}

function AlertRow({ alert }: { alert: AlertEntry }) {
  const code = alert.product_id
  const cat = categoryFor(code)
  const firstLines = alert.message.split('\r').map((l) => l.trim()).filter(Boolean)
  const headline = firstLines.find((l) => /^(WALERT|SUM|ALERT|EXTENDED|NOAA|Space Weather Message)/.test(l)) ?? firstLines[0]
  const body = alert.message.split('Potential Impacts:')[1]?.trim().slice(0, 180)
  return (
    <div className="rounded-md border border-border bg-card/50 p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Siren className={cat.scale === 'info' ? 'h-4 w-4 text-muted-foreground' : 'h-4 w-4 text-amber-500'} />
          <span className="font-mono text-[11px] text-muted-foreground">{code}</span>
        </div>
        <Badge variant={SCALE_BADGE[cat.scale] ?? 'secondary'}>{cat.scale.toUpperCase()} · {cat.label}</Badge>
      </div>
      <div className="mt-1 text-xs leading-relaxed">
        <span className="text-muted-foreground">{formatRelativeTime(alert.issue_datetime)} · </span>
        <span className="text-foreground">{headline}</span>
      </div>
      {body && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{body}</p>}
      <a
        href="https://www.spaceweather.gov/communities/space-weather-enthusiasts-dashboard"
        target="_blank"
        rel="noreferrer"
        className="mt-1 inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
      >
        <ExternalLink className="h-3 w-3" /> Full message
      </a>
    </div>
  )
}