import gull from './art/gull.webp'
import { useEffect, useState } from 'react'
import title from './art/title.webp'
import signs from './art/signs.webp'
import controls from './art/controls.webp'
import girl from './art/girl.webp'
import tickets from './art/tickets.webp'
import shop from './art/shop.webp'
import goods from './art/goods.webp'
import ending from './art/ending.webp'

// Keep one decoded copy per texture for the lifetime of this page. CSS, SVG and
// canvas share local URLs even on hosts which revalidate every remote request.
const urls = { gull, title, signs, controls, girl, tickets, shop, goods, ending }
type Name = keyof typeof urls
const groups = {
  note: ['gull'], title: ['title', 'signs'], play: ['girl', 'controls'],
  ticket: ['tickets'], moon: [], ending: ['ending'], shop: ['shop', 'goods', 'controls'],
} as const
type Group = keyof typeof groups
const images = new Map<Name, HTMLImageElement>()
const pending = new Map<Name, Promise<void>>()

async function download(name: Name) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 15000)
  const image = new Image()
  try {
    const url = urls[name]
    if (url.startsWith('data:')) image.src = url
    else {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw new Error('Image unavailable: ' + name)
      image.src = URL.createObjectURL(await response.blob())
    }
    await image.decode()
    images.set(name, image)
  } catch (error) {
    if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src)
    throw error
  } finally {
    window.clearTimeout(timer)
    pending.delete(name)
  }
}

function prepare(group: Group) {
  return Promise.all(groups[group].map(name => {
    if (images.has(name)) return
    if (!pending.has(name)) pending.set(name, download(name))
    return pending.get(name)
  }))
}

export function warmTitle() { void prepare('title').catch(() => {}) }
export function warmEnding() { void prepare('ending').catch(() => {}) }
export function texture(name: Name) { return images.get(name)! }
export function background(name: Name) { return { backgroundImage: 'url("' + texture(name).src + '")' } }

export function useArtwork(group: Group, calendarUnlocked: boolean) {
  const [failure, setFailure] = useState<Group>()
  const [, refresh] = useState(0)
  const ready = groups[group].every(name => images.has(name))
  useEffect(() => {
    if (ready || failure === group) return
    let active = true
    prepare(group).then(() => { if (active) refresh(n => n + 1) },
      () => { if (active) setFailure(group) })
    return () => { active = false }
  }, [group, ready, failure])
  useEffect(() => {
    if (group !== 'title' || !ready) return
    // Returning players open the calendar before they need any play textures.
    if (calendarUnlocked) warmEnding()
    for (const next of ['play', 'ticket', 'shop'] as const) {
      void prepare(next).catch(() => {}) // Retry on entry if speculative loading failed.
    }
  }, [group, ready, calendarUnlocked])
  return { ready, failed: failure === group, retry: () => setFailure(undefined) }
}
