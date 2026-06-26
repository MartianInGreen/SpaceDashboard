import * as React from 'react'
import { RefreshCw, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, formatRelativeTime } from '@/lib/utils'

export interface WidgetChromeProps {
  title: string
  icon?: React.ComponentType<{ className?: string }>
  onRefresh?: () => void
  onClose?: () => void
  refreshedAt?: number
  error?: boolean
  className?: string
  children: React.ReactNode
}

/**
 * Wrapped by `react-grid-layout` items. The header element is the drag
 * handle (class `widget-drag-handle`). Widgets get their own refresh &
 * close buttons; rearrange + resize is handled by the parent grid.
 */
export const WidgetCard = React.forwardRef<HTMLDivElement, WidgetChromeProps>(
  function WidgetCard({ title, icon: Icon, onRefresh, onClose, refreshedAt, error, children, className }, _ref) {
    return (
      <div className={cn('relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm', className)}>
        <div className="widget-drag-handle flex items-center gap-2 border-b border-border bg-card/80 px-3 py-2 backdrop-blur cursor-move touch-none select-none">
          {Icon ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon className="h-3.5 w-3.5" />
            </span>
          ) : null}
          <h2 className="flex-1 truncate text-sm font-semibold leading-none">{title}</h2>
          {error ? <AlertCircle className="h-3.5 w-3.5 text-destructive" /> : null}
          <span className="hidden sm:inline text-[10px] text-muted-foreground tabular-nums">
            {refreshedAt ? `↻ ${formatRelativeTime(refreshedAt)}` : 'loading'}
          </span>
          {onRefresh ? (
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRefresh} title="Refresh widget">
              <RefreshCw className="h-3 w-3" />
            </Button>
          ) : null}
          {onClose ? (
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose} title="Remove widget">
              <X className="h-3 w-3" />
            </Button>
          ) : null}
        </div>
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    )
  },
)