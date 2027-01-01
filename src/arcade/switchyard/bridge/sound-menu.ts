import type { Effects } from '../effects.ts'

const key = 'rust-sea.sound.v1'
const defaults = { music: 60, effects: 80, ambience: 40, muted: false }
const channels = [
  ['music', '背景音乐', 'M9 17V5l11-2v12M9 8l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['effects', '游戏音效', 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4'],
  ['ambience', '环境声音', 'M2 8q2 2 5 0t5 0 5 0 5 0M2 13q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0'],
] as const

function readSettings() {
  const values = { ...defaults }
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '{}')
    for (const [id] of channels) {
      const level = stored[id]
      if (Number.isInteger(level) && level >= 0 && level <= 100 && level % 10 === 0) values[id] = level
    }
    values.muted = stored.muted === true
  } catch {
    // Private windows and local files can disable storage.
  }
  return values
}

export function soundMenu(button: HTMLElement, pause: () => void, activate: () => void) {
  const values = readSettings()
  const dialog = document.createElement('dialog')
  dialog.id = 'soundPanel'
  dialog.setAttribute('aria-labelledby', 'soundTitle')
  dialog.innerHTML = `
    <header>
      <h2 id="soundTitle">声音设置</h2>
      <span lang="en">SOUND</span>
      <button id="soundClose" aria-label="关闭声音设置">✕</button>
    </header>
    <div class="soundLevels">
      ${channels.map(([id, label, path]) => `
        <div class="soundRow">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>
          <label for="${id}Volume">${label}</label>
          <button class="quieter" aria-label="降低${label}">−</button>
          <span class="soundMeter">
            <input type="range" id="${id}Volume" aria-label="${label}" min="0" max="100" step="10">
          </span>
          <button class="louder" aria-label="提高${label}">+</button>
          <b aria-hidden="true"></b>
        </div>`).join('')}
      <button id="muteAll" role="switch">全部静音<span aria-hidden="true"></span></button>
    </div>
    <footer><button id="soundReset">恢复默认</button><button id="soundDone">完成</button></footer>`
  document.getElementById('cabinet')!.append(dialog)
  const mute = dialog.querySelector<HTMLButtonElement>('#muteAll')!
  const rows = channels.map(([id]) => {
    const input = dialog.querySelector<HTMLInputElement>('#' + id + 'Volume')!
    const meter = input.parentElement!
    const row = meter.parentElement!
    const level = row.querySelector('b')!
    const down = row.querySelector<HTMLButtonElement>('.quieter')!
    const up = row.querySelector<HTMLButtonElement>('.louder')!
    function update() {
      values[id] = input.valueAsNumber
      save()
    }
    input.oninput = update
    down.onclick = () => {
      input.stepDown()
      update()
    }
    up.onclick = () => {
      input.stepUp()
      update()
    }
    return () => {
      const value = String(values[id])
      input.value = value
      input.setAttribute('aria-valuetext', value + '%')
      meter.style.setProperty('--level', value + '%')
      level.textContent = value + '%'
      down.disabled = value === input.min
      up.disabled = value === input.max
    }
  })
  function render() {
    for (const row of rows) row()
    mute.setAttribute('aria-checked', String(values.muted))
    const silent = values.muted || channels.every(([id]) => values[id] === 0)
    button.classList.toggle('silent', silent)
    button.title = silent ? '声音设置（已静音）' : '声音设置'
    button.setAttribute('aria-label', button.title)
  }
  function save() {
    render()
    try {
      localStorage.setItem(key, JSON.stringify(values))
    } catch {
      // In-memory changes still apply until the page closes.
    }
    activate()
  }
  function apply(mixer: Effects, initial = false) {
    const t = mixer.audio.currentTime
    const set = (node: GainNode, volume: number) => {
      const gain = node.gain
      gain.cancelScheduledValues(t)
      if (initial || mixer.audio.state !== 'running') gain.setValueAtTime(volume, t)
      else gain.setTargetAtTime(volume, t, 0.008)
    }
    set(mixer.musicLevel, values.music / 100)
    set(mixer.effects, values.effects / 100)
    set(mixer.ambience, values.ambience / 100)
    set(mixer.master, values.muted ? 0 : 1)
  }
  mute.onclick = () => {
    values.muted = !values.muted
    save()
  }
  dialog.querySelector<HTMLButtonElement>('#soundReset')!.onclick = () => {
    Object.assign(values, defaults)
    save()
  }
  for (const id of ['#soundClose', '#soundDone'])
    dialog.querySelector<HTMLButtonElement>(id)!.onclick = () => dialog.close()
  button.setAttribute('aria-haspopup', 'dialog')
  button.onclick = () => {
    pause()
    dialog.showModal()
  }
  render()
  return { dialog, values, apply }
}
