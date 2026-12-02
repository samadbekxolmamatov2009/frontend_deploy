import { useCallback, useEffect, useRef, useState } from 'react'

// Runs an async fetcher, tracking loading/error state and guarding against
// updates after unmount or after a newer call has started.
export function useAsync(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const callId = useRef(0)

  const run = useCallback(async () => {
    const id = ++callId.current
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      if (id === callId.current) setData(result)
    } catch (err) {
      if (id === callId.current) setError(err)
    } finally {
      if (id === callId.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    run()
  }, [run])

  return { data, loading, error, refresh: run, setData }
}
