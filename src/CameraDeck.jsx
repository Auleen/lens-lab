import { useEffect, useRef, useState, useMemo } from 'react'
import Dial from './Dial.jsx'
import Ruler from './Ruler.jsx'
import { render, OW, OH } from './engine/pipeline.js'
import { APS, ISOS, SHS, ZOOMS, LENSES, FILMS, SCENES } from './data.js'
import Hist from './Hist.jsx'

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const minAp = (L) => APS.findIndex((a) => a >= L.min - 0.001)

export default function CameraDeck({
  // Bridge provides color/depth frames
  bridgeFrame,
  // Current settings (controlled by parent or locally)
  settings,
  onSettingsChange,
  // Shoot callback
  onShoot,
  // Frames left
  framesLeft,
  // Roll photos
  roll,
  // Film/lens/scene options
  film,
  lens,
  scene,
  onFilmChange,
  onLensChange,
  onSceneChange,
  // Grid toggle
  grid,
  onGridChange,
}) {
  const cv = useRef(null)
  const [st, setSt] = useState({ ev: 0, sp: 0, hist: new Array(48).fill(0) })
  const [tab, setTab] = useState('ap')
  const [flash, setFlash] = useState(false)

  // Render when bridge frame arrives
  useEffect(() => {
    if (!bridgeFrame || !cv.current) return
    const ctx = cv.current.getContext('2d')
    const P = {
      scene: settings.scene,
      fl: ZOOMS[settings.zi],
      ap: APS[settings.ai],
      iso: ISOS[settings.ii],
      sh: 1 / SHS[settings.si],
      ec: (settings.ec - 6) / 2,
      fx: settings.pt[0],
      fy: settings.pt[1],
      L: LENSES[settings.lens],
      F: FILMS[settings.film],
    }
    // Use preview resolution for live view
    const res = bridgeFrame.width / OW
    const result = render(ctx, P, res)
    setSt(result)
  }, [bridgeFrame, settings])

  const pickLens = (k) => {
    const l = LENSES[k]
    onSettingsChange({ lens: k, ai: Math.max(settings.ai, minAp(l)), zi: clamp(settings.zi, l.z[0], l.z[1]) })
  }

  const pickFilm = (k) => {
    onSettingsChange({ film: k })
  }

  const pickScene = (k) => {
    onSettingsChange({ scene: k, pt: SCENES[k].fp })
  }

  const tap = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    onSettingsChange({
      pt: [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)],
    })
  }

  const shoot = () => {
    if (!framesLeft) return
    if (!cv.current) return
    const ctx = cv.current.getContext('2d')
    const P = {
      scene: settings.scene,
      fl: ZOOMS[settings.zi],
      ap: APS[settings.ai],
      iso: ISOS[settings.ii],
      sh: 1 / SHS[settings.si],
      ec: (settings.ec - 6) / 2,
      fx: settings.pt[0],
      fy: settings.pt[1],
      L: LENSES[settings.lens],
      F: FILMS[settings.film],
    }
    render(ctx, P, 1) // Full res
    setFlash(true)
    setTimeout(() => setFlash(false), 160)
    onShoot()
  }

  const S = useMemo(
    () => [
      { k: 'ap', label: 'Aperture', lo: minAp(LENSES[settings.lens]), v: settings.ai, set: (v) => onSettingsChange({ ai: v }), items: APS.map((x) => 'f/' + x) },
      { k: 'sh', label: 'Shutter', v: settings.si, set: (v) => onSettingsChange({ si: v }), items: SHS.map((x) => '1/' + x) },
      { k: 'iso', label: 'ISO', v: settings.ii, set: (v) => onSettingsChange({ ii: v }), items: ISOS },
      { k: 'ec', label: 'Exposure', v: settings.ec, set: (v) => onSettingsChange({ ec: v }), items: Array.from({ length: 13 }, (_, q) => { const e = (q - 6) / 2; return (e > 0 ? '+' : '') + e }) },
      { k: 'zm', label: 'Zoom', lo: LENSES[settings.lens].z[0], hi: LENSES[settings.lens].z[1], v: settings.zi, set: (v) => onSettingsChange({ zi: v }), items: ZOOMS.map((x) => x + 'mm') },
    ],
    [settings.lens, settings.ai, settings.si, settings.ii, settings.ec, settings.zi]
  )

  const cur = S.find((s) => s.k === tab)
  const evT = (st.ev >= 0 ? '+' : '') + st.ev.toFixed(1)
  const L = LENSES[settings.lens]
  const F = FILMS[settings.film]

  return (
    <div className="cam" style={{ position: 'relative', zIndex: 10 }}>
      <div className="top">
        <span className="brand">LENS LAB</span>
        <div className="shoe" />
        <span className="cnt">{framesLeft > 0 ? `${framesLeft} frames left` : 'Roll finished, load new film'}</span>
        <button className="shutter" onClick={shoot} disabled={!framesLeft} aria-label="Take photo" />
      </div>
      <div className="body">
        <section className="bezel">
          <div className={'lcd' + (flash ? ' blink' : '')} onClick={tap}>
            <canvas ref={cv} width={OW} height={OH} aria-label="Simulated photograph" />
            {grid && <div className="grid" />}
            <div className="af" style={{ left: settings.pt[0] * 100 + '%', top: settings.pt[1] * 100 + '%' }} />
            <div className="tb">
              <span className="m">M</span>
              <b>1/{SHS[settings.si]}</b>
              <b>f/{APS[settings.ai]}</b>
              <b>ISO {ISOS[settings.ii]}</b>
              <div className="ev">
                {Array.from({ length: 13 }, (_, i) => <i key={i} className={i % 2 ? '' : 'big'} />)}
                <em style={{ left: (clamp(st.ev, -3, 3) + 3) / 6 * 100 + '%' }} />
              </div>
              <span className={Math.abs(st.ev) > 1.2 ? 'evt bad' : 'evt'}> {evT} EV</span>
            </div>
            <div className="tr">
              <Hist h={st.hist} />
            </div>
            <div className="bb">
              <span>{F.name}</span>
              <span>{L.name}, {ZOOMS[settings.zi]}mm</span>
              {st.sp >= 1 && <span className="warn">Camera shake</span>}
            </div>
          </div>
        </section>
        <aside className="ctrls">
          <div className="dials">
            {S.map((s) => (
              <Dial key={s.k} label={s.label} n={s.items.length} lo={s.lo} hi={s.hi} v={s.v} set={s.set} text={s.items[s.v]} />
            ))}
          </div>
          <label className="sel">
            <span>Lens</span>
            <select value={settings.lens} onChange={(e) => pickLens(e.target.value)}>
              {Object.entries(LENSES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l.name}, {l.sub}
                </option>
              ))}
            </select>
          </label>
          <label className="sel">
            <span>Scene</span>
            <select value={settings.scene} onChange={(e) => pickScene(e.target.value)}>
              {Object.entries(SCENES).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="sel">
            <span>Film</span>
            <select value={settings.film} onChange={(e) => pickFilm(e.target.value)}>
              {Object.entries(FILMS).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="chk">
            <input type="checkbox" checked={grid} onChange={(e) => onGridChange(e.target.checked)} /> Grid lines
          </label>
          <p className="hint">Drag a dial, or use the arrow keys. Tap the screen to move the focus point.</p>
        </aside>
      </div>
      <section className="bay">
        <div className="info" style={{ '--c': F.c }}>
          <h2>{F.name}</h2>
          <p className="spec">{F.spec}</p>
          <p>{F.desc}</p>
          <p>
            <b>Best for:</b> {F.best}
          </p>
          <p className="fine">Looks are approximations inspired by each film stock. Changing film loads a fresh roll of 36.</p>
        </div>
      </section>
      <div className="dock">
        {cur && <Ruler key={cur.k} label={cur.label} items={cur.items} v={cur.v} lo={cur.lo} hi={cur.hi} set={cur.set} />}
        <div className="tabs">
          {S.map((s) => (
            <button key={s.k} className={s.k === tab ? 'on' : ''} onClick={() => setTab(s.k)}>
              <small>{s.label}</small>
              <b>{s.items[s.v]}</b>
            </button>
          ))}
          <button className="shutter" onClick={shoot} disabled={!framesLeft} aria-label="Take photo">
            {framesLeft}
          </button>
        </div>
      </div>
      {roll.length > 0 && (
        <section className="roll" aria-label="Photos taken">
          {roll.map((r, i) => (
            <img key={roll.length - i} src={r.src} alt={r.t} title={r.t} />
          ))}
        </section>
      )}
    </div>
  )
}