import { Wind, Compass, Gauge as GaugeIcon, ThermometerSun } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchSolarWindMag, fetchSolarWindPlasma } from '@/lib/dataloader'
import type { MagList, PlasmaList } from '@/lib/datatypes'
import { cn } from '@/lib/utils'

export function SolarWindWidget() {
  const mag = useApiData<MagList>('sw:mag', () => fetchSolarWindMag())
  const plasma = useApiData<PlasmaList>('sw:plasma', () => fetchSolarWindPlasma())

  const loading = mag.status === 'loading' || plasma.status === 'loading'
  const err = mag.status === 'error' || plasma.status === 'error'
  const latestMag = mag.status === 'ok' ? mag.data[mag.data.length - 1] : null
  const latestPlasma = plasma.status === 'ok' ? plasma.data[plasma.data.length - 1] : null

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
          <Wind className="h-3.5 w-3.5" /> Solar wind @ L1
        </div>
        <div className="text-[10px] text-muted-foreground">
          {latestMag?.time_tag ? new Date(latestMag.time_tag).toLocaleTimeString() : '—'}
        </div>
      </div>

      {loading ? <Skeleton className="h-32 w-full" /> : err ? <div className="text-sm text-muted-foreground">L1 stream unavailable.</div> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Metric
              label="Bt"
              unit="nT"
              value={latestMag ? num(latestMag.bt) : null}
              icon={<Compass className="h-3.5 w-3.5" />}
              tone={(v) => (v > 10 ? 'danger' : v > 5 ? 'warning' : 'friendly')}
            />
            <Metric
              label="Bz"
              unit="nT"
              value={latestMag ? num(latestMag.bz_gsm) : null}
              icon={<Compass className="h-3.5 w-3.5" />}
              tone={(v) => (v < -10 ? 'danger' : v < -5 ? 'warning' : v > 5 ? 'calm' : 'friendly')}
              hint="Southward Bz drives storms"
            />
            <Metric
              label="Speed"
              unit="km/s"
              value={latestPlasma ? num(latestPlasma.speed) : null}
              icon={<GaugeIcon className="h-3.5 w-3.5" />}
              tone={(v) => (v > 700 ? 'danger' : v > 500 ? 'warning' : 'friendly')}
            />
            <Metric
              label="Density"
              unit="p/cm³"
              value={latestPlasma ? num(latestPlasma.density) : null}
              icon={<ThermometerSun className="h-3.5 w-3.5" />}
              tone={(v) => (v > 15 ? 'warning' : 'friendly')}
            />
          </div>

          {mag.status === 'ok' && plasma.status === 'ok' && (
            <>
              <Sparkline
                title="Bz (south = storm friendly)"
                color="var(--chart-5)"
                data={mag.data.slice(-40).map((m) => num(m.bz_gsm))}
                zero
              />
              <Sparkline
                title="Speed (km/s)"
                color="var(--chart-3)"
                data={plasma.data.slice(-40).map((p) => num(p.speed))}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}

function Metric({
  label,
  unit,
  value,
  icon,
  tone,
  hint,
}: {
  label: string
  unit: string
  value: number | null
  icon: React.ReactNode
  tone: (v: number) => 'danger' | 'warning' | 'calm' | 'friendly'
  hint?: string
}) {
  const colorMap = {
    danger: 'text-rose-500 border-rose-500/40 bg-rose-500/10',
    warning: 'text-amber-500 border-amber-500/40 bg-amber-500/10',
    calm: 'text-sky-500 border-sky-500/40 bg-sky-500/10',
    friendly: 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10',
  } as const
  const toneClass = value != null ? colorMap[tone(value)] : ''
  return (
    <div className="rounded-md border border-border bg-card/50 px-2.5 py-2">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">{icon}{label}</div>
      <div className={cn('mt-1 text-lg font-bold tabular-nums inline-block rounded px-1.5 py-0.5 border', toneClass)}>
        {value == null ? '—' : value.toFixed(value < 10 ? 2 : 0)}
        <span className="ml-1 text-[10px] text-muted-foreground font-normal">{unit}</span>
      </div>
      {hint && <div className="mt-0.5 text-[10px] text-muted-foreground leading-tight">{hint}</div>}
    </div>
  )
}

function Sparkline({ data, title, color, zero }: { data: number[]; title: string; color: string; zero?: boolean }) {
  // Drop any non-finite values (null/NaN from missing samples) so the
  // resulting path/line never emit NaN y1/y2 warnings.
  const clean = data.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)).filter((v) => Number.isFinite(v))
  if (!clean.length) return null
  const w = 320
  const h = 36
  const min = zero ? Math.min(...clean, 0) : Math.min(...clean)
  const max = zero ? Math.max(...clean, 0) : Math.max(...clean)
  const range = Number.isFinite(max - min) && max > min ? max - min : 1
  const stepX = w / Math.max(clean.length - 1, 1)
  const yOf = (v: number) => {
    const y = h - ((v - min) / range) * h
    return Number.isFinite(y) ? y : h
  }
  const line = clean.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * stepX).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ')
  return (
    <div>
      <div className="text-[10px] text-muted-foreground mb-0.5">{title}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-9" preserveAspectRatio="none">
        {zero && (
          <line x1={0} x2={w} y1={yOf(0)} y2={yOf(0)} stroke="currentColor" className="text-border" strokeDasharray="2 3" />
        )}
        <path d={line} fill="none" stroke={color} strokeWidth={1.5} />
      </svg>
    </div>
  )
}

function num(v: number | string): number {
  return typeof v === 'string' ? parseFloat(v) : v
}