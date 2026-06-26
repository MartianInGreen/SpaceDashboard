import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRelativeTime(date: Date | string | number): string {
  const d = new Date(date)
  const diffMs = d.getTime() - Date.now()
  const past = diffMs < 0
  const abs = Math.abs(diffMs)
  const sec = Math.round(abs / 1000)
  const min = Math.round(sec / 60)
  const hr = Math.round(min / 60)
  const day = Math.round(hr / 24)
  let rel: string
  if (sec < 60) rel = `${sec}s`
  else if (min < 60) rel = `${min}m`
  else if (hr < 24) rel = `${hr}h`
  else if (day < 30) rel = `${day}d`
  else rel = `${Math.round(day / 30)}mo`
  return past ? `${rel} ago` : `in ${rel}`
}

export function formatDateTime(date: Date | string | number, opts?: Intl.DateTimeFormatOptions): string {
  const d = new Date(date)
  return d.toLocaleString(undefined, opts ?? {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatCountdown(ms: number): { sign: string; parts: { value: number; label: string }[]; total: string } {
  const future = ms > 0
  const abs = Math.abs(Math.floor(ms / 1000))
  const d = Math.floor(abs / 86400)
  const h = Math.floor((abs % 86400) / 3600)
  const m = Math.floor((abs % 3600) / 60)
  const s = abs % 60
  const parts = [
    { value: d, label: 'days' },
    { value: h, label: 'hrs' },
    { value: m, label: 'min' },
    { value: s, label: 'sec' },
  ]
  const total = `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
  return { sign: future ? '+' : '-', parts, total }
}

export function stripHtml(html: string): string {
  const tmp = document.createElement('div')
  tmp.innerHTML = html
  return (tmp.textContent || tmp.innerText || '').trim()
}