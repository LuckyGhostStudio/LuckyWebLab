import { useEffect, useRef, useState } from 'react'
import { Play, Square, Shuffle, Trash2, RotateCcw } from 'lucide-react'
import { Share } from '../Share'
import { melodyLink, sharedMelody } from './melody'
import { tone, unlock, read, store } from '../shared'

const notes = ['高音 Do', 'La', 'Sol', 'Mi', 'Re', 'Do', '低鼓']
const hz = [523.25, 440, 392, 329.63, 293.66, 261.63, 70]
const defaults = [[6, 14], [4, 12], [2, 8, 10], [3, 11, 15], [9], [0, 7], [0, 4, 8, 12]]
const colors = ['#ff7395', '#ff9455', '#ffcf42', '#89de68', '#46dbcb', '#7fb2ff', '#ae93ff']

function soundNote(i: number) {
  const drum = i === 6
  tone(hz[i], drum ? 0.21 : 0.39, drum ? 0.23 : 0.1, drum ? 'sine' : 'triangle')
}

export default function Beats({ sound }: { sound: boolean }) {
  const [shared] = useState(() => sharedMelody(location.hash))
  const [tracks, save] = useState(() => shared?.tracks ?? read('beats', defaults))
  const [tempo, speed] = useState(() => shared?.tempo ?? read('bpm', 105))
  const link = melodyLink(tracks, tempo)
  useEffect(() => {
    if (!shared) {
      store('beats', tracks)
      store('bpm', tempo)
    }
  }, [tracks, tempo, shared])
  const [playing, play] = useState(false)
  const [beat, step] = useState(-1)
  const pattern = useRef(tracks)
  const cursor = useRef(0)
  useEffect(() => {
    pattern.current = tracks
  }, [tracks])
  useEffect(() => {
    if (!playing) return
    function next() {
      const n = cursor.current
      step(n)
      pattern.current.forEach((row, i) => {
        if (row.includes(n)) soundNote(i)
      })
      cursor.current = (n + 1) % 16
    }
    if (!cursor.current && beat === -1) next()
    const timer = setInterval(next, 60000 / tempo / 4)
    return () => clearInterval(timer)
  }, [playing, tempo])

  function toggle(i: number, n: number) {
    const on = tracks[i].includes(n)
    if (!on && !playing) soundNote(i)
    save(tracks.map((row, j) => (i !== j ? row : on ? row.filter((v) => v !== n) : [...row, n])))
  }
  function shuffle() {
    const fresh = notes.map(() => [] as number[])
    for (let i = 0; i < 16; i++) {
      if (Math.random() > 0.25 || i % 4 === 0) fresh[Math.floor(Math.random() * 6)].push(i)
      if (i % 4 === 0 || Math.random() < 0.08) fresh[6].push(i)
    }
    save(fresh)
  }
  return (
    <section className="panel">
      <p>
        每列是一个十六分音符，可以在播放时修改。
        {shared ? '正在试听分享的旋律，修改不会覆盖你的作品。' : '旋律会自动保存在本机。'}
      </p>
      <div className="actions">
        <Share key={link} href={link} label="复制旋律链接" />
        {shared && (
          <a className="button compact" href="#/beats">
            回到我的旋律
          </a>
        )}
      </div>
      {!sound && <p role="status">当前已静音，点击右上角的喇叭开启声音。</p>}
      <div className="sequencer">
        {notes.map((note, i) => (
          <div className="track" key={note}>
            <button onClick={() => soundNote(i)} aria-label={'试听 ' + note}>
              {note}
            </button>
            {Array.from({ length: 16 }, (_, n) => {
              const on = tracks[i].includes(n)
              return (
                <button
                  key={n}
                  aria-pressed={on}
                  aria-label={note + ' 第' + (n + 1) + '格'}
                  className={n === beat ? 'current' : ''}
                  style={{ backgroundColor: on ? colors[i] : undefined }}
                  onClick={() => toggle(i, n)}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="actions">
        <button
          className="button"
          onClick={() => {
            unlock()
            cursor.current = 0
            step(-1)
            play(!playing)
          }}
        >
          {playing ? (
            <>
              <Square size={17} />
              停止
            </>
          ) : (
            <>
              <Play size={17} />
              播放
            </>
          )}
        </button>
        <label className="tempo">
          速度 {tempo} BPM{' '}
          <input
            aria-label="速度"
            type="range"
            min="60"
            max="180"
            value={tempo}
            onChange={(e) => speed(+e.target.value)}
          />
        </label>
      </div>
      <div className="actions">
        <button className="button compact" onClick={shuffle}>
          <Shuffle />
          随机作曲
        </button>
        <button className="button compact" onClick={() => save(defaults)}>
          <RotateCcw />
          示例
        </button>
        <button className="button compact" onClick={() => save(notes.map(() => []))}>
          <Trash2 />
          清空
        </button>
      </div>
    </section>
  )
}
