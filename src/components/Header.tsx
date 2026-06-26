import { useState } from 'react'
import { RefreshCw, Rocket } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { refreshAll } from '@/lib/dataloader'
import { SettingsDialog } from '@/components/SettingsDialog'
import { cn } from '@/lib/utils'
import type { DashboardConfig } from '@/lib/config'

interface Props {
  config: DashboardConfig
  setConfig: (updater: (prev: DashboardConfig) => DashboardConfig) => void
}

export function Header({ config, setConfig }: Props) {
  const [spinning, setSpinning] = useState(false)

  const onRefresh = () => {
    setSpinning(true)
    refreshAll()
    setTimeout(() => setSpinning(false), 1200)
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-background/85 px-3 py-2 backdrop-blur md:px-6',
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-chart-1 to-chart-2 text-primary-foreground shadow">
          <Rocket className="h-5 w-5" />
        </span>
        <div className="leading-none">
          <h1 className="text-base font-bold tracking-tight">Space Dashboard</h1>
          <p className="hidden sm:block text-[10px] text-muted-foreground">
            Launches · News · Space weather — no account, no keys.
          </p>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <a
          href="https://www.spaceweather.gov/communities/space-weather-enthusiasts-dashboard"
          target="_blank"
          rel="noreferrer"
          className="hidden md:inline-flex text-xs text-muted-foreground hover:text-foreground"
        >
          SWMC ↗
        </a>
        <a
          href="https://nextspaceflight.com/"
          target="_blank"
          rel="noreferrer"
          className="hidden md:inline-flex text-xs text-muted-foreground hover:text-foreground"
        >
          NextSpaceflight ↗
        </a>
        <Button variant="outline" size="icon" onClick={onRefresh} title="Refresh all" className="cursor-pointer">
          <RefreshCw className={cn('h-4 w-4', spinning && 'animate-spin')} />
          <span className="sr-only">Refresh all</span>
        </Button>
        <SettingsDialog config={config} setConfig={setConfig} />
      </div>
    </header>
  )
}