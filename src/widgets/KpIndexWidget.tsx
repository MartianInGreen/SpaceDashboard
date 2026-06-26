import { Activity } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchKpIndex } from '@/lib/dataloader'
import type { KpIndexList } from '@/lib/datatypes'
import { cn } from '@/lib/utils'

const KP_THRESHOLDS = [
  { max: 1, label: 'Quiescent', color: 'text-emerald-500', ring: 'bg-emerald-500', desc: 'No significant geomagnetic activity.' },
  { max: 2, label: 'Unsettled', color: 'text-cyan-500', ring: 'bg-cyan-500', desc: 'Minor magnetic disturbance.' },
  { max: 3, label: 'Active', color: 'text-sky-500', ring: 'bg-sky-500', desc: 'Active aurora oval; power systems unaffected.' },
  { max: 4, label: 'Active', color: 'text-violet-500', ring: 'bg-violet-500', desc: 'Power grid voltage alarms possible; aurora extends.' },
  { max: 5, label: 'Minor storm (G1)', color: 'text-amber-500', ring: 'bg-amber-500', desc: 'Weak power-grid fluctuations; aurora at high latitudes.' },
  { max: 6, label: 'Moderate storm (G2)', color: 'text-orange-500', ring: 'bg-orange-500', desc: 'HF radio fades in polar regions; aurora wider.' },
  { max: 7, label: 'Strong storm (G3)', color: 'text-rose-500', ring: 'bg-rose-500', desc: 'Satellite orientation problems; HF radio disrupted.' },
  { max: 8, label: 'Severe storm (G4)', color: 'text-fuchsia-500', ring: 'bg-fuchsia-500', desc: 'Widespread voltage control problems.' },
  { max: 9, label: 'Extreme storm (G5)', color: 'text-red-500', ring: 'bg-red-500', desc: 'Power-grid portions may collapse; aurora to tropics.' },
]

function classifyKp(kp: number) {
  const bucket = KP_THRESHOLDS.find((t) => kp <= t.max) ?? KP_THRESHOLDS[KP_THRESHOLDS.length - 1]
  return bucket
}

export function KpIndexWidget() {
  const state = useApiData<KpIndexList>('sw:kp', () => fetchKpIndex())

  if (state.status === 'loading') return <Skeleton className="m-4 h-40" />
  if (state.status === 'error') return <div className="p-4 text-sm text-muted-foreground">{state.error}</div>

  const list = state.data ?? []
  const recent = list.slice(-24) // last 24 entries (3-hour stamps)
  const current = recent[recent.length - 1]?.estimated_kp ?? 0
  const bucket = classifyKp(current)

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Activity className="h-3.5 w-3.5" /> Current Kp
          </div>
          <div className="flex items-end gap-2 mt-1">
            <span className={cn('text-4xl font-bold tabular-nums leading-none', bucket.color)}>
              {current.toFixed(1)}
            </span>
            <span className={cn('text-sm font-medium pb-1', bucket.color)}>{bucket.label}</span>
          </div>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div>3-hr stations</div>
          <div className="text-foreground text-sm font-medium">{recent[recent.length - 1]?.kp ?? '—'}</div>
        </div>
      </div>

      <KpChart entries={recent.map((e) => ({ t: e.time_tag, kp: e.estimated_kp }))} />

      <p className="text-xs text-muted-foreground leading-relaxed">{bucket.desc}</p>

      <div className="mt-auto flex gap-1">
        {KP_THRESHOLDS.map((t) => (
          <div key={t.max} className="flex flex-col items-center flex-1">
            <div className={cn('h-2 w-full rounded-sm', t.ring, bucket === t ? 'opacity-100' : 'opacity-25')} />
            <span className="mt-1 text-[9px] text-muted-foreground">{t.max}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function KpChart({ entries }: { entries: Array<{ t: string; kp: number }> }) {
  if (!entries.length) return <Skeleton className="h-20 w-full" />
  const w = 320
  const h = 80
  const maxKp = 9
  const stepX = w / Math.max(entries.length - 1, 1)
  const toPoint = (kp: number, i: number) => `${(i * stepX).toFixed(1)},${(h - (kp / maxKp) * h).toFixed(1)}`
  const path = entries.map((e, i) => (i === 0 ? 'M' : 'L') + toPoint(e.kp, i)).join(' ')
  const areaPath = `${path} L ${w},${h} L 0,${h} Z`
  const latest = entries[entries.length - 1]

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24" preserveAspectRatio="none">
      <defs>
        <linearGradient id="kp-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[3, 5, 7].map((lvl) => (
        <line
          key={lvl}
          x1={0} x2={w}
          y1={h - (lvl / maxKp) * h}
          y2={h - (lvl / maxKp) * h}
          stroke="currentColor"
          strokeOpacity={lvl === 5 ? 0.45 : 0.18}
          strokeDasharray="3 3"
          className={lvl >= 5 ? 'text-amber-500' : 'text-muted-foreground'}
        />
      ))}
      <path d={areaPath} fill="url(#kp-area)" />
      <path d={path} fill="none" stroke="var(--chart-1)" strokeWidth={1.5} />
      <circle
        cx={(entries.length - 1) * stepX}
        cy={h - (latest.kp / maxKp) * h}
        r={2.5}
        fill="var(--chart-1)"
      />
    </svg>
  )
}