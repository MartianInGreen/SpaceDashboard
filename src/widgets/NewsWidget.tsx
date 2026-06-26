import { ExternalLink } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiData } from '@/hooks/useApiData'
import { fetchNews } from '@/lib/dataloader'
import type { ApiState } from '@/lib/dataloader'
import { formatRelativeTime, stripHtml } from '@/lib/utils'
import type { NewsListResult, NewsItem } from '@/lib/datatypes'

export function NewsWidget({ config }: { config: { newsSource: 'nasa' | 'esa-md' } }) {
  void config // single keyless source for now
  const state = useApiData<NewsListResult>('news:nasa', () => fetchNews(15))

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto scroll-thin px-3 pb-3 pt-2 space-y-2">
        {state.status === 'loading' && (
          <div className="space-y-2 p-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}
        {state.status === 'error' && (
          <div className="p-4 text-sm text-muted-foreground">{state.error}</div>
        )}
        {state.status === 'ok' && state.data.items.map((item) => <NewsRow key={item.link} item={item} />)}
      </div>
    </div>
  )
}

function NewsRow({ item }: { item: NewsItem }) {
  const text = stripHtml(item.description).slice(0, 160)
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-md border border-border bg-card/50 hover:bg-card transition-colors p-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium leading-tight group-hover:text-primary">
          {item.title}
        </h3>
        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </div>
      {text && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{text}</p>}
      <div className="mt-1 text-[10px] text-muted-foreground">{formatRelativeTime(item.pubDate)}</div>
    </a>
  )
}

function Footer(_: { state: ApiState<NewsListResult> }) {
  return null
}
void Footer