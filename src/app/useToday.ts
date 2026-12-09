import { useEffect, useState } from 'react'
import { dailyKey } from '../game/daily'
import { watchVisibility } from '../platform/lifecycle'

/**
 * Today's day key (`YYYY-MM-DD`), kept current when midnight passes on screen
 * and when the app comes back from the background on a later day.
 */
export function useToday() {
  const [today, setToday] = useState(dailyKey)
  useEffect(() => {
    const refresh = () => setToday(dailyKey())
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 1000)
    const offVisibility = watchVisibility(() => {}, refresh)
    return () => {
      clearTimeout(timer)
      offVisibility()
    }
  }, [today])
  return today
}
