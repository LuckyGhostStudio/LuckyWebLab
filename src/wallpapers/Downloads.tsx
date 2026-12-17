import { useRef, useState } from 'react'
import { BookOpen, Check, ChevronDown, Download, FileArchive, FileSearch, Info, X } from 'lucide-react'
import release from './windows.json'
import { track } from './analytics'
import lively from './koi-garden.zip?url'

// Pages and the offline edition are built with a verified local copy. Other builds
// can still download the same published version without storing an EXE in source.
const assets = import.meta.glob<string>('../../windows/releases/KoiGarden.{exe,zip}', {
  eager: true, query: '?url', import: 'default',
})
const published = 'https://luckyghoststudio.github.io/LuckyWebLab/downloads/koi-garden/' + release.version + '/'
const local = '../../windows/releases/'
const exe = assets[local + release.file]
const windows = {
  name: release.file,
  href: exe || published + release.file,
}
const backup = {
  name: 'KoiGarden.zip',
  href: (exe && assets[local + 'KoiGarden.zip']) || published + 'KoiGarden.zip',
}
const pack = { name: 'Koi-Garden-Lively-1.1.1.zip', href: lively }

type Guide = 'windows' | 'zip' | 'lively'

function Verify() {
  const [result, setResult] = useState<'waiting' | 'checking' | 'match' | 'different' | 'error'>('waiting')
  const attempt = useRef(0)
  async function check(file: File) {
    const id = ++attempt.current
    if (file.size !== release.bytes) return setResult('different')
    setResult('checking')
    try {
      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      const value = Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('')
      if (attempt.current === id) setResult(value === release.sha256 ? 'match' : 'different')
    } catch {
      if (attempt.current === id) setResult('error')
    }
  }
  return (
    <details className="garden-help">
      <summary>如何核对下载文件？<ChevronDown /></summary>
      <p>独立版尚未签名，Windows 可能提示“未知发布者”。请核对来源，保持系统安全防护开启。</p>
      <p>KoiGarden.exe 的 SHA-256</p>
      <code>{release.sha256}</code>
      {window.crypto?.subtle && (
        <>
          <p>选择下载或解压后的 EXE，在本机比对，不会上传文件。</p>
          <label className="garden-verify">
            <FileSearch size={17} />选择 EXE 校验
            <input type="file" accept=".exe" onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void check(file)
              event.target.value = ''
            }} />
          </label>
          <p role="status" className={'verify-result ' + result}>
            {result === 'checking' && '正在比对…'}
            {result === 'match' && <><Check size={16} />与水庭 v{release.version} 发布文件一致。</>}
            {result === 'different' && '文件不匹配，请确认版本。若来源不明，请勿运行。'}
            {result === 'error' && '未能读取此文件，请重试或手动比对。'}
          </p>
        </>
      )}
    </details>
  )
}

function Instructions({ kind }: { kind: Guide }) {
  if (kind === 'lively') return (
    <>
      <ol>
        <li>在 Windows 上打开 <a href="https://www.rocksdanister.com/lively/" target="_blank" rel="noreferrer">Lively Wallpaper</a>。</li>
        <li>将下载的 <strong>ZIP 原样拖入壁纸库</strong>，无需解压。</li>
        <li>选择「水庭」。右键壁纸可以自定义光线、帧率和互动。</li>
      </ol>
      <p>请保持 Lively 在后台运行。如需投喂，请开启鼠标输入转发。独立版和 Lively 版任选其一即可。</p>
    </>
  )
  return (
    <>
      <ol>
        <li>{kind === 'zip' ? <>先<strong>解压 KoiGarden.zip</strong>，再双击 KoiGarden.exe。</> : <>在 Windows 电脑上双击 <strong>KoiGarden.exe</strong> 即可启用。</>}</li>
        <li>轻点桌面空白处喂鱼，按住画个大圈再松开唤月。</li>
        <li>右键任务栏的锦鲤图标可设置或<strong>退出水庭</strong>。若没看到锦鲤，请展开右下角的隐藏图标。</li>
      </ol>
      <p>同一屏幕上如有其他动态壁纸或旧版水庭，请先退出。</p>
      <Verify />
      <details className="garden-help">
        <summary>打不开或只看到预览窗口？<ChevronDown /></summary>
        <p>适用于 Windows 10 22H2 或 Windows 11 的 x64 电脑，需 .NET Framework 4.8 或更高版本。若提示缺少 WebView2，请安装<a href="https://developer.microsoft.com/microsoft-edge/webview2/#download-section" target="_blank" rel="noreferrer">微软 Evergreen 运行时</a>后重新打开。</p>
        <p>若仅出现窗口预览，请右键任务栏锦鲤，选择「重新连接桌面」。部分电脑启动时会短暂显示水色，首次打开桌面右键菜单可能稍慢。</p>
      </details>
    </>
  )
}

export function Downloads() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [guide, setGuide] = useState<{ kind: Guide; requested: boolean } | null>(null)
  const [offline, setOffline] = useState(false)
  function open(kind: Guide, event?: React.MouseEvent<HTMLAnchorElement>) {
    const blocked = !!event && !navigator.onLine && event.currentTarget.protocol !== 'data:'
    if (blocked) event.preventDefault()
    setOffline(blocked)
    const requested = !!event && !blocked
    if (!blocked) track(requested ? `download_${kind}` : 'guide')
    setGuide({ kind, requested })
    const box = dialog.current!
    if (!box.open) box.showModal()
    box.scrollTop = 0
  }
  const { kind, requested } = guide ?? { kind: 'windows', requested: false }
  const current = kind === 'lively' ? pack : kind === 'zip' ? backup : windows
  return (
    <>
      <div className="garden-files">
        <div className="garden-release">
          <span>Windows 10 22H2 / 11 · x64</span>
          <span>试用版 v{release.version}</span>
        </div>
        <a className="garden-download" download={windows.name} href={windows.href} onClick={e => open('windows', e)}>
          <Download size={21} /> 下载 Windows 版
          <span>EXE · {(release.bytes / 1000000).toFixed(2)} MB</span>
        </a>
        <p>双击即可使用，无需安装 Lively。</p>
        <p className="garden-sign"><Info size={15} />未签名，系统可能提示“未知发布者”，浏览器也可能提示文件不常下载。可先在线体验。</p>
        <div className="garden-alternatives">
          <button type="button" onClick={() => open('windows')}><BookOpen />使用与校验</button>
          <a href={pack.href} download={pack.name} onClick={e => open('lively', e)}><FileArchive />下载 Lively 版 <span>ZIP</span></a>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby="garden-help-title" className="garden-dialog" onClose={() => setGuide(null)}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}>
        <div className="garden-guide">
          <button className="garden-close" type="button" aria-label="关闭使用说明" onClick={() => dialog.current?.close()}><X size={21} /></button>
          <h2 id="garden-help-title">{kind === 'lively' ? '导入 Lively 壁纸库' : '让水庭出现在桌面上'}</h2>
          <div className="garden-file" role="status">
            <Download size={17} />
            <span>{offline ? '当前离线，联网后可重试下载' : requested ? '已请求下载' : '独立版'} · {current.name}</span>
          </div>
          {guide && <Instructions key={kind} kind={kind} />}
          <div className="garden-retry">
            <a download={current.name} href={current.href} onClick={e => open(kind, e)}>
              <Download size={17} />{requested || offline ? '重新下载' : '下载 EXE'}
            </a>
            {kind === 'windows' && <a download={backup.name} href={backup.href} onClick={e => open('zip', e)}>独立版备用 ZIP</a>}
            {kind === 'zip' && <a download={windows.name} href={windows.href} onClick={e => open('windows', e)}>直接下载 EXE</a>}
          </div>
        </div>
      </dialog>
    </>
  )
}
