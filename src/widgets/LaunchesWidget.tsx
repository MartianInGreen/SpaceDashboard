import { useMemo, useState } from 'react'
import { Search, ChevronDown, ChevronUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchLaunches } from '@/lib/dataloader'
import { formatRelativeTime, formatDateTime } from '@/lib/utils'
import type { Launch, LaunchListResult } from '@/lib/datatypes'

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'secondary' | 'destructive' | 'danger'> = {
  Go: 'success',
  'TBD': 'warning',
  Success: 'secondary',
  Fail: 'destructive',
  Hold: 'danger',
  Cancel: 'destructive',
  PartialFailure: 'destructive',
}

export function LaunchesWidget() {
  const state = useApiData<LaunchListResult>('launches:upcoming', () => fetchLaunches(30))
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'net' | 'name' | 'provider'>('net')

  const launches = state.status === 'ok' ? state.data.results ?? [] : []

  const filtered = useMemo(() => {
    let out = launches
    if (query.trim()) {
      const q = query.toLowerCase()
      out = out.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.launch_service_provider?.name?.toLowerCase().includes(q) ||
          l.mission?.name?.toLowerCase().includes(q) ||
          l.pad?.location?.name?.toLowerCase().includes(q),
      )
    }
    out = [...out].sort((a, b) => {
      if (sort === 'net') return new Date(a.net).getTime() - new Date(b.net).getTime()
      if (sort === 'name') return a.name.localeCompare(b.name)
      return (a.launch_service_provider?.name ?? '').localeCompare(b.launch_service_provider?.name ?? '')
    })
    return out.slice(0, 50)
  }, [launches, query, sort])

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 pb-2 pt-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter launches…"
            className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-xs focus-visible:ring-2 focus-visible:ring-ring outline-none"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="rounded-md border border-input bg-background px-2 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          title="Sort by"
        >
          <option value="net">Soonest</option>
          <option value="name">Name</option>
          <option value="provider">Provider</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3">
        {state.status === 'loading' && (
          <div className="space-y-2 p-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        )}
        {state.status === 'error' && (
          <div className="p-4 text-sm text-muted-foreground">{state.error}</div>
        )}
        {state.status === 'ok' && filtered.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground">No launches match your filter.</div>
        )}
        <div className="space-y-2">
          {filtered.map((l) => (
            <LaunchRow key={l.id} launch={l} />
          ))}
        </div>
      </div>
    </div>
  )
}

function LaunchRow({ launch }: { launch: Launch }) {
  const [open, setOpen] = useState(false)
  const launchName = launch.name.split('|').map((s, i) => i === 0 ? s : s.trim())
  const vehicle = launchName[0]
  const missionName = launchName[1] ?? launch.rocket?.configuration?.name ?? ''
  const status = launch.status
  const color = STATUS_COLOR[status?.abbrev ?? ''] ?? STATUS_COLOR[status?.name ?? ''] ?? 'secondary'
  const net = new Date(launch.net)

  return (
    <div className="rounded-md border border-border bg-card/50 hover:bg-card transition-colors">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start gap-3 p-2.5 text-left"
      >
        <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary text-xs font-bold tabular-nums">
          {formatRelativeTime(net)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium">{missionName || vehicle}</span>
            <Badge variant={color} className="shrink-0">{status?.abbrev ?? status?.name ?? '—'}</Badge>
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {vehicle} · {launch.launch_service_provider?.name}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {launch.pad?.location?.name ?? launch.pad?.name ?? 'Pad TBD'}
          </div>
        </div>
        <div className="self-center text-muted-foreground">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>
      {open && <LaunchExpansion launch={launch} />}
    </div>
  )
}

function LaunchExpansion({ launch }: { launch: Launch }) {
  return (
    <div className="border-t border-border p-3 space-y-2 text-xs">
      <Row label="Launch time" value={formatDateTime(launch.net, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })} />
      <Row label="Window" value={`${formatDateTime(launch.window_start)} → ${formatDateTime(launch.window_end)}`} />
      <Row label="Vehicle" value={launch.rocket?.configuration?.full_name ?? launch.rocket?.configuration?.name ?? '—'} />
      <Row label="Provider" value={launch.launch_service_provider?.name ?? '—'} />
      {launch.mission?.type && <Row label="Mission type" value={launch.mission.type} />}
      {launch.mission?.orbit?.name && <Row label="Orbit" value={launch.mission.orbit.name} />}
      {launch.mission?.description && (
        <div>
          <div className="text-muted-foreground mb-1">Description</div>
          <p className="leading-relaxed text-foreground/90">{launch.mission.description}</p>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        {(launch.webcast_live || launch.image) && (
          <a href={launch.infographic ?? 'https://nextspaceflight.com/'} target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline">Infographic</Button>
          </a>
        )}
        <a
          href={`https://www.google.com/search?q=${encodeURIComponent(launch.name)}`}
          target="_blank"
          rel="noreferrer"
        >
          <Button size="sm" variant="ghost">More info</Button>
        </a>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  )
}