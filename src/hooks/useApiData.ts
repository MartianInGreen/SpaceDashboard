import { useEffect, useRef, useState } from 'react'
import { subscribe, type ApiState } from '@/lib/dataloader'

/**
 * Like useState but backed by the dataloader cache. Pass a `getter`
 * which kicks off fetching (returns the current ApiState and starts the
 * fetch). The hook subscribes to updates and cleans up its poll timer when
 * unmounted.
 */
export function useApiData<T>(
  key: string,
  getter: () => ApiState<T>,
): ApiState<T> {
  const [state, setState] = useState<ApiState<T>>(() => getter())
  const ref = useRef(setState)
  ref.current = setState

  useEffect(() => {
    const initial = getter()
    ref.current(initial)
    return subscribe<T>(key, initial, (s) => ref.current(s))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state
}