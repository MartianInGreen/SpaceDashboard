import { useState } from 'react'
import { MapPin, RadioTower } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

type Hemisphere = 'north' | 'south'

const IMG = {
  // OVATION forecast (latest 30-min) — image proxy via world map edges are
  // already framed pictorially.
  north: 'https://services.swpc.noaa.gov/images/animations/ovation/north/latest.jpg',
  south: 'https://services.swpc.noaa.gov/images/animations/ovation/south/latest.jpg',
}
const VIEWLINE = {
  // Static "Tonight's Aurora Viewline" forecasts appear as estimated polar
  // charts. We use OVATION latest as the live-view map and allow the user to
  // share focus hemisphere.
  north: 'https://services.swpc.noaa.gov/experimental/images/aurora_dashboard/tonights_static_viewline_forecast.png',
  south: 'https://services.swpc.noaa.gov/experimental/images/aurora_dashboard/tomorrow_nights_static_viewline_forecast.png',
}

export function AuroraMapWidget({ config }: { config: { latitude: number; longitude: number } }) {
  const [view, setView] = useState<'live' | 'tonight'>('live')
  const [hemisphere, setHemisphere] = useState<Hemisphere>(() => (config.latitude >= 0 ? 'north' : 'south'))
  const [loading, setLoading] = useState(true)
  const url = view === 'live' ? IMG[hemisphere] : VIEWLINE[hemisphere]

  return (
    <div className="flex h-full flex-col">
      <Tabs value={view} onValueChange={(v) => { setView(v as typeof view); setLoading(true) }}>
        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <TabsList className="h-8">
            <TabsTrigger value="live" className="text-xs">Live 30-min</TabsTrigger>
            <TabsTrigger value="tonight" className="text-xs">Viewline</TabsTrigger>
          </TabsList>
          <HemisphereToggle hemisphere={hemisphere} setHemisphere={setHemisphere} setLoading={setLoading} />
        </div>

        <TabsContent value="live" className="mt-0">
          <AuroraImage url={url} loading={loading} setLoading={setLoading} />
        </TabsContent>
        <TabsContent value="tonight" className="mt-0">
          <AuroraImage url={url} loading={loading} setLoading={setLoading} />
        </TabsContent>
      </Tabs>

      <div className="mt-auto border-t border-border bg-muted/40 px-4 py-2 text-xs flex items-center gap-2">
        <RadioTower className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-muted-foreground">OVATION model · NOAA/NWS SWPC</span>
        <a
          href="https://www.spaceweather.gov/products/aurora-30-minute-forecast"
          target="_blank"
          rel="noreferrer"
          className="ml-auto text-primary hover:underline"
        >
          » Live forecast
        </a>
      </div>
      <NearMeLabel lat={config.latitude} lon={config.longitude} hemisphere={hemisphere} />
    </div>
  )
}

function AuroraImage({ url, loading, setLoading }: { url: string; loading: boolean; setLoading: (b: boolean) => void }) {
  return (
    <div className="relative px-4 pb-2">
      {loading && <Skeleton className="absolute inset-x-4 bottom-2 top-0" />}
      <img
        key={url}
        src={url}
        alt="Aurora forecast"
        onLoad={() => setLoading(false)}
        onError={() => setLoading(false)}
        className="w-full rounded-md border border-border bg-black/30"
        loading="lazy"
        style={{ maxHeight: 360, objectFit: 'contain' }}
      />
    </div>
  )
}

function HemisphereToggle({ hemisphere, setHemisphere, setLoading }: { hemisphere: Hemisphere; setHemisphere: (h: Hemisphere) => void; setLoading: (b: boolean) => void }) {
  return (
    <div className="inline-flex rounded-md border border-border overflow-hidden">
      {(['north', 'south'] as Hemisphere[]).map((h) => (
        <button
          key={h}
          onClick={() => { setHemisphere(h); setLoading(true) }}
          className={
            'px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ' +
            (hemisphere === h ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-accent')
          }
        >
          {h === 'north' ? 'N' : 'S'}
        </button>
      ))}
    </div>
  )
}

function NearMeLabel({ lat, lon, hemisphere }: { lat: number; lon: number; hemisphere: Hemisphere }) {
  const myHemi = lat >= 0 ? 'north' : 'south'
  return (
    <div className="absolute right-3 top-1 flex items-center gap-1 rounded-full bg-card/80 backdrop-blur px-2 py-1 text-[10px] text-muted-foreground border border-border">
      <MapPin className="h-3 w-3" />{lat.toFixed(1)}°, {lon.toFixed(1)}° {hemisphere === myHemi ? '' : `· viewing ${hemisphere === 'north' ? 'Arctic' : 'Antarctic'}`}
    </div>
  )
}