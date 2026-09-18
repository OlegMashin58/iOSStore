import { useEffect, useState } from 'react'

interface IUseCountdownResult {
  timeLeftMs: number
  isExpired: boolean
}

const getTimeLeft = (targetDate?: string | Date | null): number => {
  if (!targetDate) return 0

  const target = new Date(targetDate).getTime()

  return Math.max(target - Date.now(), 0)
}

export const useCountdown = (
  targetDate?: string | Date | null,
): IUseCountdownResult => {
  const [timeLeftMs, setTimeLeftMs] = useState(() => getTimeLeft(targetDate))

  useEffect(() => {
    setTimeLeftMs(getTimeLeft(targetDate))

    if (!targetDate) return

    const interval = setInterval(() => {
      setTimeLeftMs(getTimeLeft(targetDate))
    }, 1000)

    return () => clearInterval(interval)
  }, [targetDate])

  return {
    timeLeftMs,
    isExpired: Boolean(targetDate) && timeLeftMs <= 0,
  }
}
