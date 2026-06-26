import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchEvents } from '@/lib/dataloader'
import type { ApiState } from '@/lib/dataloader'
import { formatRelativeTime, formatDateTime } from '@/lib/utils'
import type { EventListResult, SpaceEvent } from '@/lib/datatypes'

export function EventsWidget() {
  const state = useApiData<EventListResult>('events:upcoming', () => fetchEvents(15))

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3 pt-2 space-y-2">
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
        {state.status === 'ok' && state.data.results.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground">No upcoming events.</div>
        )}
        {state.status === 'ok' && state.data.results.map((ev) => <EventRow key={ev.id} ev={ev} />)}
      </div>
      <Footer state={state} />
    </div>
  )
}

function EventRow({ ev }: { ev: SpaceEvent }) {
  const last = ev.updates?.[0]
  return (
    <div className="rounded-md border border-border bg-card/50 hover:bg-card transition-colors p-2.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium leading-tight">{ev.name}</span>
        <Badge variant="secondary" className="shrink-0">{ev.type?.name}</Badge>
      </div>
      {ev.date && (
        <div className="text-xs text-muted-foreground">{formatDateTime(ev.date, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
      )}
      {ev.description && (
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{ev.description}</p>
      )}
      {/* live commentary thread */}
      {last && (
        <div className="mt-2 rounded-md bg-muted/40 border border-border px-2 py-1.5 text-xs">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-0.5">
            <span className="font-medium text-primary">{last.created_by}</span>
            <span>{formatRelativeTime(last.created_on)}</span>
          </div>
          <p className="text-foreground/90 line-clamp-3">{last.comment}</p>
          {last.info_url && (
            <a href={last.info_url} target="_blank" rel="noreferrer" className="text-[10px] text-primary hover:underline">source ↗</a>
          )}
        </div>
      )}
      {ev.updates && ev.updates.length > 1 && (
        <details className="mt-1 text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            View all {ev.updates.length} updates
          </summary>
          <div className="mt-1 space-y-1.5">
            {ev.updates.slice(1).map((u) => (
              <div key={u.id} className="border-l-2 border-border pl-2">
                <div className="text-[10px] text-muted-foreground">
                  <span className="text-primary">{u.created_by}</span> · {formatRelativeTime(u.created_on)}
                </div>
                <p className="text-foreground/90">{u.comment}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

function Footer({ state }: { state: ApiState<EventListResult> }) {
  if (state.status !== 'ok') return null
  return (
    <div className="border-t border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
      {state.data.count} total upcoming events
    </div>
  )
}