import { useState } from 'react'

export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('lucky.' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}

export function store(key: string, value: unknown) {
  try {
    localStorage.setItem('lucky.' + key, JSON.stringify(value))
  } catch {
    /* Private browsing */
  }
}

export function useSaved<T>(key: string, initial: T) {
  const [value, update] = useState<T>(() => read(key, initial))
  function save(next: T) {
    update(next)
    store(key, next)
  }
  return [value, save] as const
}

let audio: AudioContext | undefined
let enabled = read('sound', true)

export function setSound(on: boolean) {
  enabled = on
  store('sound', on)
  if (!on) void audio?.suspend()
}

export function unlock() {
  if (!enabled || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

export function tone(
  hz: number,
  duration = 0.14,
  volume = 0.05,
  type: OscillatorType = 'sine',
  delay = 0,
) {
  const ctx = unlock()
  if (!ctx) return
  const time = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = hz
  gain.gain.setValueAtTime(0, time)
  gain.gain.linearRampToValueAtTime(volume, time + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(time)
  osc.stop(time + duration)
}
