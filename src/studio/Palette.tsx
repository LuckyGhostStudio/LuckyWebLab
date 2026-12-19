import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Copy, ImageUp, Pipette } from 'lucide-react'
import { samples } from './catalog'
import { SectionTitle } from './Shared'

function readColor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { width, height } = ctx.canvas
  x = Math.max(0, Math.min(width - 1, Math.floor(x)))
  y = Math.max(0, Math.min(height - 1, Math.floor(y)))
  const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data
  const channels = a < 255 ? [r, g, b, a] : [r, g, b]
  const hex = '#' + channels.map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase()
  const rgb = a < 255 ? 'rgba(' + [r, g, b, +(a / 255).toFixed(3)].join(', ') + ')' : 'rgb(' + [r, g, b].join(', ') + ')'
  return { x, y, hex, rgb, left: (x + 0.5) * 100 / width + '%', top: (y + 0.5) * 100 / height + '%' }
}

const arrows: Record<string, number[]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
}

export function Palette({ initial, standalone }: { initial?: string; standalone?: boolean }) {
  const [sample, setSample] = useState(() => samples.find(item => item.id === initial) ?? samples[0])
  const [local, setLocal] = useState<string>()
  const inViewer = !standalone || !!initial
  const drawing = sample.id !== 'sky' ? sample.id : undefined
  const file = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pixel, setPixel] = useState<ReturnType<typeof readColor>>()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const source = local ?? sample.image
  useEffect(() => {
    const image = new Image()
    setPixel(undefined)
    setMessage('')
    setError('')
    const fail = () => setError('无法读取图片，请换一张 PNG、JPEG 或 WebP 图片。')
    image.onerror = fail
    image.onload = () => {
      const target = canvas.current!
      const ctx = target.getContext('2d', { willReadFrequently: true })
      if (!ctx) return fail()
      if (image.width * image.height > 16_000_000 || Math.max(image.width, image.height) > 8192) {
        return setError('图片尺寸过大，请选用 1600 万像素以内、单边不超过 8192 像素的图片。')
      }
      target.width = image.width
      target.height = image.height
      ctx.drawImage(image, 0, 0)
      setPixel(readColor(ctx, image.width / 2, image.height / 2))
    }
    image.src = source
    return () => {
      image.onload = image.onerror = null
      if (local) URL.revokeObjectURL(source)
    }
  }, [source, local])

  function choose(id: string) {
    const next = samples.find(item => item.id === id)
    if (!next) return
    setLocal(undefined)
    setSample(next)
    // Never put a local URL, file name or picked color in history.
    if (inViewer) history.replaceState(history.state, '', '#/tools/' + next.id)
  }

  function pick(x: number, y: number) {
    const ctx = canvas.current?.getContext('2d')
    if (ctx) setPixel(readColor(ctx, x, y))
    setMessage('')
  }
  async function copy(input: HTMLInputElement) {
    try {
      await navigator.clipboard.writeText(input.value)
      setMessage('已复制 ' + input.value)
    } catch {
      input.focus()
      input.select()
      setMessage('已选中颜色值，可手动复制')
    }
  }
  return <section className="shell page workbench">
    {!standalone && <SectionTitle index={3}/>}
    {inViewer && drawing && <a className="text-link back" href={'#/arcade/gold/' + drawing}><ArrowLeft/>返回画册</a>}
    {standalone && inViewer && !drawing && <a className="text-link back" href="#/lab"><ArrowLeft/>画风对照镜</a>}
    <div className="page-title">
      <h2>图片取色器</h2>
      <button className="action" onClick={() => file.current?.click()}><ImageUp/>打开图片</button>
      <input ref={file} hidden type="file" accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const item = event.target.files?.[0]
          if (item) setLocal(URL.createObjectURL(item))
          event.target.value = ''
        }}/>
    </div>
    <div className="palette">
      <div className="canvas-bed panel">
        <div className="canvas-frame" hidden={!pixel}>
          <canvas ref={canvas} tabIndex={0} aria-label="点击图片取色，方向键微调"
            onClick={event => {
              const target = event.currentTarget
              const rect = target.getBoundingClientRect()
              pick((event.clientX - rect.x) * target.width / rect.width, (event.clientY - rect.y) * target.height / rect.height)
            }}
            onKeyDown={event => {
              if (!pixel || !Object.hasOwn(arrows, event.key)) return
              event.preventDefault()
              const [x, y] = arrows[event.key]
              pick(pixel.x + x, pixel.y + y)
            }}/>
          {pixel && <span className="point" style={{left:pixel.left, top:pixel.top}}/>}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="swatch panel">
        <label>取色图片<select value={local ?? sample.id} onChange={e => choose(e.target.value)}>
          {local && <option value={source}>本地图片</option>}
          {samples.map(item => <option key={item.id} value={item.id}>{item.id === 'sky' ? item.name : item.id + ' · ' + item.name}</option>)}
        </select></label>
        {pixel && <>
          <div className="sample" style={{backgroundColor:pixel.hex}}><Pipette/></div>
          {([['HEX',pixel.hex],['RGB',pixel.rgb]]).map(([type,value]) =>
            <div key={type} className="code">
              <input aria-label={type} value={value} readOnly onFocus={e => e.target.select()}/>
              <button aria-label={'复制 ' + type} onClick={e => copy(e.currentTarget.previousElementSibling as HTMLInputElement)}><Copy/></button>
            </div>)}
          <small role="status">{message}</small>
        </>}
        <p>点一下图片，方向键可微调选点。你的图片仅在本机读取，离开页面就会释放。</p>
      </div>
    </div>
  </section>
}
