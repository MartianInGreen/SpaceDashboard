import { AlertTriangle, Info } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchSpaceWeatherSnapshot } from '@/lib/dataloader'
import type { SpaceWeatherSnapshot, StormScale } from '@/lib/datatypes'
import { cn } from '@/lib/utils'

/**
 * NOAA Space Weather Scales (R / S / G). The snapshot synthesises
 * current scales from SWPC alerts.json + 3-hour Kp.
 */
const SCALE_INFO: Record<StormScale, { name: string; color: string; description: (n: number) => string }> = {
  R: {
    name: 'Radio Blackout',
    color: 'from-amber-500 to-orange-500',
    description: (n) => ({
      0: 'No radio blackout observed.',
      1: 'Minor HF radio degradation on sunlit side.',
      2: 'Limited blackout of HF radio on sunlit side for tens of minutes.',
      3: 'Wide area blackout of HF radio; loss of radio contact for about an hour.',
      4: 'HF radio outage on the entire sunlit side for one to two hours.',
      5: 'Complete HF radio blackout on sunlit side lasting many hours.',
    } as Record<number, string>)[n] ?? 'No impacts observed.',
  },
  S: {
    name: 'Solar Radiation Storm',
    color: 'from-yellow-400 to-amber-500',
    description: (n) => ({
      0: 'No solar radiation storm active.',
      1: 'Minor impacts on polar HF radio; passengers & crew at high latitudes receive small dose.',
      2: 'Passengers & crew at high altitude and high latitude exposed to elevated radiation risk.',
      3: 'HF radio degraded for hours at high latitudes; passengers exposed to radiation hazard.',
      4: 'Possible radiation hazard to astronauts on EVA; passengers on high-latitude flights advised.',
      5: 'Unequivocal radiation hazard to astronauts on EVA; passengers & crew at high altitudes receive significant dose.',
    } as Record<number, string>)[n] ?? 'No radiation storm.',
  },
  G: {
    name: 'Geomagnetic Storm',
    color: 'from-emerald-500 to-cyan-500',
    description: (n) => ({
      0: 'No geomagnetic storm active.',
      1: 'Weak power grid fluctuations; aurora visible at high latitudes.',
      2: 'Power grid voltage alarms at high latitudes; HF radio fades at polar regions.',
      3: 'Power systems require voltage corrections; satellite orientation may require ground intervention.',
      4: 'Widespread voltage control problems; protective system alarms; aurora seen as low as mid-latitudes.',
      5: 'Widespread voltage control problems; power grid portions may collapse; aurora seen down to the tropics.',
    } as Record<number, string>)[n] ?? 'No geomagnetic activity.',
  },
}

export function ScalesWidget() {
  const state = useApiData<SpaceWeatherSnapshot>('sw:snapshot', () => fetchSpaceWeatherSnapshot())

  if (state.status === 'loading') {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (state.status === 'error') {
    return <div className="p-4 text-sm text-muted-foreground">{state.error}</div>
  }
  const snap = state.data
  const overall = Math.max(snap.scales.R.level, snap.scales.S.level, snap.scales.G.level)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto scroll-thin p-4">
        {(['R', 'S', 'G'] as StormScale[]).map((scale) => {
          const info = SCALE_INFO[scale]
          const level = snap.scales[scale].level
          return (
            <div key={scale} className="rounded-lg border border-border bg-card/60 p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ScaleBadge letter={scale} level={level} color={info.color} />
                  <span className="text-sm font-semibold">{info.name}</span>
                </div>
                <span className={cn(
                  'text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full',
                  level === 0 ? 'bg-muted text-muted-foreground' : 'bg-primary/15 text-primary',
                )}>
                  {level === 0 ? 'None' : `S${level} (${levelName(level)})`}
                </span>
              </div>
              {/* severity bar */}
              <div className="flex gap-1 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-1.5 flex-1 rounded-full',
                      i < level ? `bg-gradient-to-r ${info.color}` : 'bg-muted',
                    )}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{info.description(level)}</p>
            </div>
          )
        })}
      </div>

      <div className="border-t border-border bg-muted/40 px-4 py-2 flex items-center gap-2 text-xs">
        {overall >= 3 ? (
          <>
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400">Active space weather event — S{overall} ({levelName(overall)})</span>
          </>
        ) : (
          <>
            <Info className="h-3.5 w-3.5 text-green-500" />
            <span className="text-muted-foreground">Conditions nominal (Kp shown below).</span>
          </>
        )}
        <span className="ml-auto text-muted-foreground">
          {new Date(snap.generated ?? Date.now()).toLocaleTimeString()}
        </span>
      </div>
    </div>
  )
}

function ScaleBadge({ letter, level, color }: { letter: string; level: number; color: string }) {
  return (
    <div className={cn(
      'flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-white',
      level === 0 ? 'bg-muted text-muted-foreground' : `bg-gradient-to-br ${color}`,
    )}>
      {letter}
    </div>
  )
}

function levelName(n: number): string {
  return ['None', 'Minor', 'Moderate', 'Strong', 'Severe', 'Extreme'][n] ?? 'Unknown'
}