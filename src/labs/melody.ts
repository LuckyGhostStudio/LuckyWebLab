// Seven tracks of sixteen steps fit in seven four-digit hex numbers.
export function melodyLink(tracks: number[][], tempo: number) {
  const encoded = tracks
    .map((row) =>
      row
        .reduce((mask, n) => mask | (1 << n), 0)
        .toString(16)
        .padStart(4, '0'),
    )
    .join('')
  const url = new URL(location.href)
  url.hash = '/beats?mix=' + tempo + '-' + encoded
  return url.href
}

export function sharedMelody(hash: string) {
  const match = /^#\/beats\?mix=(\d{2,3})-([a-f0-9]{28})$/.exec(hash)
  if (!match || +match[1] < 60 || +match[1] > 180) return
  const tracks = Array.from({ length: 7 }, (_, row) => {
    const mask = parseInt(match[2].slice(row * 4, row * 4 + 4), 16)
    return Array.from({ length: 16 }, (_, n) => n).filter((n) => mask & (1 << n))
  })
  return { tracks, tempo: +match[1] }
}
