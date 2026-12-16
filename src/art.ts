const images = import.meta.glob<string>('./art/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function art(name: string) {
  return images[`./art/${name}.png`]
}
