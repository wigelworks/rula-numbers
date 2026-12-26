/**
 * Play time: the parents set a limit (minutes, 0 = none) in the parents' screen. The clock runs only while the game
 * is on screen and not in the parents' screen. When it reaches the limit Rula goes to sleep, and stays asleep (also
 * after a reload) until the next day (the time fills up again at midnight) or until a parent wakes her in the
 * parents' screen. Kept on this device. Works like Word hunt's screen time.
 */
import { useEffect, useState } from 'react'

const LIMIT_KEY = 'sigalit.play.limit'
const USED_KEY = 'sigalit.play.used'
const DAY_KEY = 'sigalit.play.day'

export const CHOICES = [0, 10, 15, 20, 30, 45, 60]

export const limit = () => Number(localStorage.getItem(LIMIT_KEY) ?? 0) || 0
/** Today on this device's clock, e.g. "2026-12-25". */
const today = () => new Date().toLocaleDateString('sv')
/** A new day starts the time again. True when it did. */
function newDay(): boolean {
  const was = localStorage.getItem(DAY_KEY)
  if (was === today()) return false
  localStorage.setItem(DAY_KEY, today())
  if (was === null) return false
  localStorage.setItem(USED_KEY, '0')
  return true
}
export const used = () => {
  newDay()
  return Number(localStorage.getItem(USED_KEY) ?? 0) || 0
}
export const asleep = () => limit() > 0 && used() >= limit() * 60

export function setLimit(minutes: number) {
  localStorage.setItem(LIMIT_KEY, String(minutes))
  changed()
}
/** Starts the clock again from zero: Rula is awake. */
export function wake() {
  localStorage.setItem(USED_KEY, '0')
  changed()
}

const listeners = new Set<() => void>()
const changed = () => listeners.forEach((f) => f())

/** Whether Rula is asleep; while `running`, counts the seconds the game is on screen. */
export function usePlayClock(running: boolean): boolean {
  const [sleeping, setSleeping] = useState(asleep)
  useEffect(() => {
    // Asleep at midnight with the game open: wake up then (the counting clock does not run on the parents' screen).
    const midnight = setInterval(() => newDay() && changed(), 30_000)
    const check = () => setSleeping(asleep())
    listeners.add(check)
    check()
    return () => {
      listeners.delete(check)
      clearInterval(midnight)
    }
  }, [])
  useEffect(() => {
    if (!running) return
    const tick = setInterval(() => {
      if (newDay()) changed()
      if (document.visibilityState !== 'visible' || limit() === 0 || asleep()) return
      localStorage.setItem(USED_KEY, String(used() + 1))
      if (asleep()) changed()
    }, 1000)
    return () => clearInterval(tick)
  }, [running])
  return sleeping
}
