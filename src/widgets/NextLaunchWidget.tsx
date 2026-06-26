import { useEffect, useMemo, useState } from 'react'
import { MapPin, Rocket, Radio, Clock, Target, Orbit as OrbitIcon, Layers } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchNextLaunch } from '@/lib/dataloader'
import type { ApiState } from '@/lib/dataloader'
import { cn, formatCountdown, formatDateTime } from '@/lib/utils'
import type { LaunchListResult } from '@/lib/datatypes'

type StatusVariant = 'success' | 'warning' | 'secondary' | 'destructive' | 'danger'
const STATUS_COLOR: Record<string, StatusVariant> = {
  Go: 'success',
  'TBD': 'warning',
  Success: 'secondary',
  Fail: 'destructive',
  Cancel: 'destructive',
  Hold: 'danger',
}

export function NextLaunchWidget() {
  const state = useApiData<LaunchListResult>('launches:next', () => fetchNextLaunch())
  const launch = state.status === 'ok' ? state.data.results?.[0] : undefined
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <NextLaunchBody state={state} />
      {launch && (
        <div className="mt-auto border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground flex justify-between items-center">
          <span>Last updated {state.status === 'ok' ? new Date(state.refreshed).toLocaleTimeString() : '—'}</span>
          <a
            href={`https://nextspaceflight.com/launches?search=${encodeURIComponent(launch.name.split('|').pop()?.trim() ?? launch.name)}`}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            Follow ↗
          </a>
        </div>
      )}
    </div>
  )
}

function NextLaunchBody({ state }: { state: ApiState<LaunchListResult> }) {
  if (state.status === 'loading') {
    return (
      <div className="flex-1 space-y-4 p-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }
  if (state.status === 'error' || !state.data?.results?.length) {
    const msg = state.status === 'error' ? state.error : 'No upcoming launches scheduled.'
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-sm text-muted-foreground text-center">
        {msg}
      </div>
    )
  }
  const launch = state.data.results[0]
  return <NextLaunchDetailed launch={launch} />
}

function NextLaunchDetailed({ launch }: { launch: LaunchListResult['results'][number] }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const netMs = new Date(launch.net).getTime()
  const diff = netMs - now

  const cd = useMemo(() => formatCountdown(diff), [diff])
  const status = launch.status?.abbrev ?? launch.status?.name ?? ''
  const statusColor: StatusVariant = STATUS_COLOR[launch.status?.abbrev ?? ''] ?? 'secondary'
  const config = launch.rocket?.configuration
  const provider = launch.launch_service_provider
  const mission = launch.mission
  const orbit = mission?.orbit?.name

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto scroll-thin p-4">
      {/* Countdown hero */}
      <div className="relative overflow-hidden rounded-lg border border-border bg-gradient-to-br from-chart-1/10 via-card to-card p-4 text-center">
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">T{cd.sign === '-' ? '+' : '−'} Countdown</div>
        <div className="font-mono text-2xl md:text-3xl font-bold tabular-nums tracking-tight text-foreground">
          {cd.sign === '−' ? 'T+' : 'T−'} {cd.parts[0].value}d {String(cd.parts[1].value).padStart(2, '0')}h {String(cd.parts[2].value).padStart(2, '0')}m {String(cd.parts[3].value).padStart(2, '0')}s
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {formatDateTime(launch.net, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })}
        </div>
      </div>

      {/* Mission identity */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight text-foreground">
            {mission?.name ?? launch.name.split('|').pop()?.trim()}
          </h3>
          <Badge variant={statusColor}>{status || 'TBD'}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">{provider?.name ?? 'Unknown'}</p>
      </div>

      {/* Payload description */}
      {mission?.description && (
        <div className="rounded-md border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1">
            <Target className="h-3.5 w-3.5" /> Payload
          </div>
          <p className="text-xs leading-relaxed text-foreground/90">{mission.description}</p>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <Stat label="Rocket" value={`${config?.full_name ?? config?.name ?? '—'}`} icon={<Rocket className="h-3.5 w-3.5" />} />
        <Stat label="Provider" value={provider?.name ?? '—'} icon={<Layers className="h-3.5 w-3.5" />} />
        <Stat label="Orbit" value={orbit ?? '—'} icon={<OrbitIcon className="h-3.5 w-3.5" />} />
        <Stat label="Mission Type" value={mission?.type ?? '—'} icon={<Clock className="h-3.5 w-3.5" />} />
        <Stat
          label="Launch Site"
          value={launch.pad?.location?.name ?? launch.pad?.name ?? '—'}
          icon={<MapPin className="h-3.5 w-3.5" />}
          full
        />
      </div>

      {/* Webcast */}
      {(launch.webcast_live ?? launch.infographic) && (
        <div className={cn('flex items-center gap-2 rounded-md border px-3 py-2 text-xs', launch.webcast_live ? 'border-rose-500/40 bg-rose-500/10 text-rose-500' : 'border-border bg-muted/30')}>
          <Radio className="h-4 w-4" />
          {launch.webcast_live ? 'LIVE webcast available now' : 'Webcast infographic prepared'}
        </div>
      )}

      {/* Mission commentary placeholder (feed by events widget — link) */}
      <a
        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${config?.name ?? launch.name} launch live`)}`}
        target="_blank"
        rel="noreferrer"
        className="mt-auto"
      >
        <Button variant="outline" size="sm" className="w-full">Watch / Find webcast</Button>
      </a>
    </div>
  )
}

function Stat({ label, value, icon, full }: { label: string; value: string; icon: React.ReactNode; full?: boolean }) {
  return (
    <div className={cn('rounded-md border border-border bg-card/50 px-2.5 py-1.5 flex flex-col gap-0.5', full && 'col-span-2')}>
      <div className="flex items-center gap-1 text-muted-foreground text-[10px] uppercase tracking-wide">{icon}{label}</div>
      <div className="font-medium text-foreground truncate" title={value}>{value}</div>
    </div>
  )
}