// Art for the review only. No imports from the studio or its build scripts.
export const names = { base: '现版', A: '纸团与风', B: '纸团的涂鸦本', C: '纸团的小世界' }
const url = path => new URL(path, import.meta.url).href
const cached = new Map()

async function asset(path) {
  if (!cached.has(path)) cached.set(path, (async () => {
    const response = await fetch(url(path))
    if (!response.ok) throw Error(path)
    return response.blob()
  })())
  return cached.get(path)
}

async function dataUrl(blob) {
  const reader = new FileReader()
  const result = new Promise((resolve, reject) => {
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
  })
  reader.readAsDataURL(blob)
  return result
}

export async function scene(id) {
  const source = await (await asset(id + '.svg')).text()
  // Images nested in an SVG loaded as an image must be embedded.
  const paper = '../../../brand/web/paper-p6.webp'
  const svg = source.replace(paper, await dataUrl(await asset(paper)))
  return dataUrl(new Blob([svg], { type: 'image/svg+xml' }))
}

export const icons = id => id === 'base' ? url('../../../src/studio/art/icons.webp') : url(id + '-icons.svg')
export const skies = {
  A: 'linear-gradient(168deg, #b7e4f7, #cdeffb 78%, #e0f4fa)',
  B: 'transparent',
  C: 'linear-gradient(162deg, #ffe3bc, #ffd3ad 66%, #fff2c8)',
}

const pending = new WeakMap()
export async function paint(doc, art, areas) {
  if (!Object.hasOwn(names, art) || !Object.hasOwn(names, areas)) throw Error('Unknown scene')
  const style = doc.createElement('style')
  pending.set(doc, style)
  style.id = 'art-review'
  const css = []
  if (art !== 'base') {
    const hero = await scene(art)
    css.push(`
      .welcome { background: ${skies[art]}; ${art === 'B' ? 'border-bottom-color: transparent' : ''} }
      .welcome .sky { visibility:hidden }
      .welcome::before {
        content: ''; position:absolute; inset:0 max(0px,50% - 900px) 0 auto;
        z-index:-1; pointer-events:none; width:min(60%,1080px);
        background: url("${hero}") center / contain no-repeat;
      }
      @media(max-width:940px) { .welcome::before { width:56% } }
      @media(max-width:670px) { .welcome::before { width:100%; background-position: center bottom } }
      ${art === 'C' ? '@media(max-width:374px) { .welcome::before { background-size:92% auto; background-position:right bottom } }' : ''}
    `)
  }
  if (areas !== 'base') css.push(`.portal .illustration {background-image:url("${icons(areas)}")}`)
  style.textContent = css.join('\n')
  if (pending.get(doc) !== style) return
  doc.getElementById('art-review')?.remove()
  doc.head.append(style)
}
