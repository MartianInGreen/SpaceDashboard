import { useEffect } from 'react'
import { Header } from '@/components/Header'
import { Dashboard } from '@/components/Dashboard'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import {
  DEFAULT_CONFIG,
  DEFAULT_LAYOUT,
  type DashboardConfig,
  type WidgetLayoutItem,
} from '@/lib/config'

export default function App() {
  const [config, setConfig] = useLocalStorage<DashboardConfig>('sd:config', DEFAULT_CONFIG)

  // backfill missing layout entries for enabled widgets (post-upgrade safety)
  useEffect(() => {
    setConfig((prev) => {
      let changed = false
      const next: WidgetLayoutItem[] = prev.layout.slice()
      for (const id of prev.enabled) {
        if (!next.some((l) => l.i === id)) {
          const def = DEFAULT_LAYOUT.find((l) => l.i === id)
          if (def) {
            next.push({ ...def, x: 0, y: 999 })
            changed = true
          }
        }
      }
      // prune disabled
      const pruned: WidgetLayoutItem[] = next.filter((l) => prev.enabled.includes(l.i))
      if (pruned.length !== next.length) changed = true
      if (!changed) return prev
      return { ...prev, layout: pruned }
    })
  }, [setConfig])

  // theme application
  useEffect(() => {
    const mode = config.theme
    const root = document.documentElement
    const setDark = (v: boolean) => root.classList.toggle('dark', v)
    if (mode === 'dark') setDark(true)
    else if (mode === 'light') setDark(false)
    else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      setDark(mq.matches)
      const handler = (e: MediaQueryListEvent) => setDark(e.matches)
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
  }, [config.theme])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header config={config} setConfig={setConfig} />
      <main className="px-3 py-4 md:px-6 md:py-6">
        <Dashboard
          config={config}
          setConfig={setConfig}
          editMode={false}
        />
        <Footer />
      </main>
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 justify-between">
      <span>
        Data: NOAA SWPC · Launch Library 2 · NASA RSS · All open &amp; keyless.
      </span>
      <span className="opacity-70">Config stored only in your browser.</span>
    </footer>
  )
}