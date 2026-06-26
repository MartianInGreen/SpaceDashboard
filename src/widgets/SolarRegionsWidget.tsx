import { Sun } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchSolarRegions, fetchSolarProbabilities } from '@/lib/dataloader'
import type { SolarRegions, SolarProbabilities } from '@/lib/datatypes'
import { cn } from '@/lib/utils'

function magColor(cls?: string | null): string {
  if (!cls) return 'text-muted-foreground'
  if (cls.startsWith('B')) return 'text-emerald-500'
  if (cls.startsWith('C')) return 'text-cyan-500'
  if (cls.startsWith('D')) return 'text-amber-500'
  if (cls.startsWith('E') || cls.startsWith('F')) return 'text-rose-500'
  return 'text-muted-foreground'
}

export function SolarRegionsWidget() {
  const regions = useApiData<SolarRegions>('sw:regions', () => fetchSolarRegions())
  const probs = useApiData<SolarProbabilities>('sw:probs', () => fetchSolarProbabilities())

  const list = regions.status === 'ok'
    ? dedupeRegions(regions.data).filter((r) => r.status !== 'd' && r.location).slice(0, 25)
    : []

// SWPC's solar_regions.json includes the same AR number across many
// observed_dates. Keep only the most recent entry per region so React keys
// stay unique and the list isn't full of duplicates.
function dedupeRegions(data: SolarRegions): SolarRegions {
  const byRegion = new Map<number, SolarRegions[number]>()
  for (const r of data) {
    const existing = byRegion.get(r.region)
    if (!existing || new Date(r.observed_date) >= new Date(existing.observed_date)) {
      byRegion.set(r.region, r)
    }
  }
  return Array.from(byRegion.values())
}

  const todayProbs = probs.status === 'ok' ? probs.data?.[0] : null

  return (
    <div className="flex h-full flex-col">
      {todayProbs && (
        <div className="grid grid-cols-3 gap-2 px-3 pt-3">
          <ProbTile label="C class" value={todayProbs.c_class_1_day} tone="text-cyan-500" />
          <ProbTile label="M class" value={todayProbs.m_class_1_day} tone="text-amber-500" />
          <ProbTile label="X class" value={todayProbs.x_class_1_day} tone="text-rose-500" />
        </div>
      )}
      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3 pt-2 space-y-1.5">
        {regions.status === 'loading' && (
          <div className="space-y-2 p-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}
        {regions.status === 'error' && <div className="p-4 text-sm text-muted-foreground">{regions.error}</div>}
        {regions.status === 'ok' && list.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground">No tracked regions today.</div>
        )}
        {list.map((r, i) => (
          <div key={`${r.region}-${i}`} className="flex items-center gap-2 rounded-md border border-border bg-card/50 px-2 py-1.5">
            <Sun className={cn('h-3.5 w-3.5 shrink-0', magColor(r.spot_class))} />
            <span className="font-mono text-xs font-semibold tabular-nums">AR{r.region}</span>
            <span className="font-mono text-xs text-muted-foreground">{r.location}</span>
            {(r.m_xray_events ?? 0) > 0 && <Badge variant="warning" className="ml-auto px-1.5 py-0">M×{r.m_xray_events}</Badge>}
            {(r.x_xray_events ?? 0) > 0 && <Badge variant="destructive" className="px-1.5 py-0">X×{r.x_xray_events}</Badge>}
          </div>
        ))}
      </div>
    </div>
  )
}

function ProbTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-md border border-border bg-card/50 px-2 py-1.5 text-center">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn('text-lg font-bold tabular-nums', tone)}>{value}%</div>
      <div className="text-[9px] text-muted-foreground">flares today</div>
    </div>
  )
}