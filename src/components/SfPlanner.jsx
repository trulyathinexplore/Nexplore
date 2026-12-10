import { useEffect, useMemo, useRef, useState } from 'react'
import { trackEvent } from '../analytics.js'
import {
  TYPES, typeOf, toStop, runsOn, fmtTime, stopCost, familyText, costLine,
  buildDay, closeBy, routeUrl, planToQuery, queryToPlan,
} from '../sfPlannerLogic.js'

// ---------------------------------------------------------------------------
// SF Christmas Day Planner (Dec 10, 2026). Lives at nexplore.us/sf-christmas,
// rendered by main.jsx in place of the app. Deliberately NOT linked from the
// home page yet (RAG wants to play with it first).
//
// Pick an activity tile, pick places under it, get a timed day with travel
// and the cost for the family. The plan is saved on the phone and travels in
// the share link; nothing is stored on a server.
//
// Data: Holiday Events rows in San Francisco. Tiles read tags, numbers read
// the `planner` jsonb column. See sfPlannerLogic.js.
// ---------------------------------------------------------------------------

const SUPABASE_URL = 'https://kgythyenzjmnrzrlxynj.supabase.co'
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtneXRoeWVuemptbnJ6cmx4eW5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzOTY0MzUsImV4cCI6MjA5NDk3MjQzNX0.6qtAjUDmVlOUOTbbfr-YTU3AtsJ172lnBaIL9XlJ-Ys'
const LAST_DAY = '2026-12-31'
const STORE = 'nx-sf-christmas-plan'
const LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js'
const LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css'

const C = { sand: '#F7F4EF', ink: '#2D2D2D', muted: '#6B675F', line: '#E2DDD6', green: '#1A6B4A', red: '#B9382F', warn: '#A8421C' }
const serif = "'Playfair Display', Georgia, serif"

const ART = {
  market: '<path d="M6 20l4-10h28l4 10z" fill="#F7E7C6"/><path d="M6 20c0 3 2.5 5 5 5s5-2 5-5c0 3 2.5 5 5 5s5-2 5-5c0 3 2.5 5 5 5s5-2 5-5c0 3 2 5 4 5" stroke="#B9382F" stroke-width="3" stroke-linecap="round"/><rect x="9" y="25" width="30" height="15" rx="2" fill="#F7E7C6"/><rect x="14" y="29" width="8" height="11" fill="#1A6B4A"/><rect x="26" y="29" width="9" height="6" fill="#F0A03C"/><circle cx="24" cy="6" r="2.5" fill="#F0C36B"/>',
  ice: '<path d="M14 8h10v12l12 5c3 1 4 3 4 6v1H14z" fill="#fff"/><path d="M18 14h6M18 19h6" stroke="#2F6FA8" stroke-width="2" stroke-linecap="round"/><path d="M18 32v6M34 32v6" stroke="#DDEAF5" stroke-width="3" stroke-linecap="round"/><path d="M10 39h32c2 0 3-1 3-3" stroke="#DDEAF5" stroke-width="3" stroke-linecap="round"/>',
  lights: '<path d="M3 10c8 9 34 9 42 0" stroke="#D7CDEE" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="19" r="4" fill="#F0C36B"/><circle cx="21" cy="22" r="4" fill="#E86A5C"/><circle cx="32" cy="21" r="4" fill="#7FD1A6"/><circle cx="41" cy="16" r="4" fill="#F0C36B"/><path d="M24 29l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#F7E7C6"/>',
  classic: '<path d="M6 22L24 7l18 15z" fill="#F7E7C6"/><path d="M6 22c3 3 6 3 9 0 3 3 6 3 9 0 3 3 6 3 9 0 3 3 6 3 9 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="10" y="24" width="28" height="17" rx="2" fill="#E0B27A"/><rect x="20" y="29" width="8" height="12" rx="4" fill="#8A3B22"/><circle cx="15" cy="31" r="2.5" fill="#E86A5C"/><circle cx="33" cy="31" r="2.5" fill="#7FD1A6"/><circle cx="24" cy="15" r="2.5" fill="#E86A5C"/>',
}
const Art = ({ kind }) => (
  <svg width="54" height="54" viewBox="0 0 48 48" fill="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART[kind] }} />
)

const pad = (n) => (n < 10 ? '0' : '') + n
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const todayIso = () => isoOf(new Date())
function dateChoices() {
  const out = [], d = new Date(); d.setHours(12, 0, 0, 0)
  for (let i = 0; i < 40; i++) {
    const iso = isoOf(d); if (iso > LAST_DAY) break
    out.push({ iso, dow: d.toLocaleDateString('en-US', { weekday: 'short' }), day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), long: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) })
    d.setDate(d.getDate() + 1)
  }
  return out
}

async function fetchStops() {
  const base = `${SUPABASE_URL}/rest/v1/events?category_id=eq.16&status=eq.published&city=eq.San%20Francisco&limit=500&select=`
  const cols = 'id,title,address,latitude,longitude,start_date,end_date,time_label,is_free,price_label,official_url,image_url'
  const h = { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` }
  // `planner` is added by sf-christmas-planner.sql. If that has not run yet the
  // column does not exist and PostgREST answers 400: fall back to the defaults.
  let res = await fetch(base + encodeURIComponent(`${cols},planner,event_tags(tags(name))`), { headers: h })
  if (!res.ok) res = await fetch(base + encodeURIComponent(`${cols},event_tags(tags(name))`), { headers: h })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return (await res.json()).map(toStop).filter(Boolean)
}

let leafletPromise = null
function loadLeaflet() {
  if (window.L?.map) return Promise.resolve(window.L)
  if (leafletPromise) return leafletPromise
  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet]')) {
      const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = LEAFLET_CSS; link.setAttribute('data-leaflet', ''); document.head.appendChild(link)
    }
    const s = document.createElement('script'); s.src = LEAFLET_JS; s.async = true
    s.onload = () => resolve(window.L); s.onerror = () => { leafletPromise = null; reject(new Error('leaflet')) }
    document.head.appendChild(s)
  })
  return leafletPromise
}

function PlannerMap({ stops, added, selId, onSelect }) {
  const box = useRef(null), map = useRef(null), layer = useRef(null), fitKey = useRef('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let dead = false
    loadLeaflet().then((L) => {
      if (dead || !box.current) return
      if (!map.current) {
        map.current = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([37.79, -122.41], 13)
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map.current)
        layer.current = L.layerGroup().addTo(map.current)
      }
      layer.current.clearLayers()
      // Places that share a spot (Union Square has several) fan out sideways so
      // every pin can be tapped.
      const seen = {}
      stops.forEach((s) => {
        const spot = `${s.lat.toFixed(3)},${s.lng.toFixed(3)}`, k = seen[spot] || 0; seen[spot] = k + 1
        const n = added.indexOf(s.id), on = n >= 0, big = on || s.id === selId
        const size = big ? 34 : 26
        const html = `<div style="width:${size}px;height:${size}px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(32,26,18,.35);background:${on ? C.ink : typeOf(s.type).color};color:#fff;font:800 13px 'DM Sans',sans-serif;display:flex;align-items:center;justify-content:center">${on ? n + 1 : ''}</div>`
        L.marker([s.lat, s.lng + k * 0.0006], { icon: L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }), title: s.title, zIndexOffset: on ? 500 : 0 })
          .on('click', () => onSelect(s.id)).addTo(layer.current)
      })
      const key = stops.map((s) => s.id).join(',')
      if (stops.length && key !== fitKey.current) {
        fitKey.current = key
        map.current.fitBounds(L.latLngBounds(stops.map((s) => [s.lat, s.lng])).pad(0.2), { maxZoom: 16 })
      }
      setTimeout(() => map.current && map.current.invalidateSize(), 0)
    }).catch(() => !dead && setFailed(true))
    return () => { dead = true }
  }, [stops, added, selId, onSelect])
  useEffect(() => () => { if (map.current) { map.current.remove(); map.current = null } }, [])
  if (failed) return <div style={{ padding: 16, borderRadius: 16, background: '#fff', border: `1px solid ${C.line}`, fontSize: 13 }}>The map could not load. The list below still works.</div>
  return <div ref={box} role="application" aria-label="Map of the places for your picked activities" style={{ height: 240, borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.line}`, zIndex: 0 }} />
}

const btn = (on) => ({ flex: 'none', minWidth: 84, minHeight: 44, padding: '0 12px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: `1px solid ${C.green}`, background: on ? '#E8F5EE' : C.green, color: on ? C.green : '#fff' })
const cardBox = { display: 'flex', alignItems: 'center', gap: 10, background: '#fff', borderRadius: 14, padding: '11px 10px 11px 14px', boxShadow: '0 1px 2px rgba(32,26,18,.05), 0 4px 12px rgba(32,26,18,.07)' }
const small = { minWidth: 44, height: 36, padding: '0 8px', borderRadius: 8, border: `1px solid ${C.line}`, background: C.sand, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', color: C.ink }

function StopCard({ stop, order, eyebrow, adults, kids, onToggle }) {
  const on = order >= 0
  const meta = [stop.address, stop.hours].filter(Boolean).join(' · ')
  return (
    <article style={cardBox}>
      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {eyebrow && <div style={{ fontSize: 11, fontWeight: 800, color: C.green, textTransform: 'uppercase', letterSpacing: '.03em' }}>{eyebrow}</div>}
        <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.28 }}>{stop.title}</h3>
        {meta && <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.35 }}>{meta}</div>}
        <div style={{ fontSize: 11.5, fontWeight: 700 }}>{costLine(stop, adults, kids)}</div>
        {stop.url && <a href={stop.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11.5, fontWeight: 700, color: C.green, alignSelf: 'flex-start', padding: '6px 0' }}>Event site</a>}
      </div>
      <button onClick={() => onToggle(stop.id)} aria-pressed={on} style={btn(on)}>{on ? `Added · ${order + 1}` : 'Add'}</button>
    </article>
  )
}

function CloseBy({ items, within, setWithin, added, adults, kids, onToggle }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 16, background: '#EFE9DD' }}>
      <h2 style={{ margin: 0, fontFamily: serif, fontSize: 18, fontWeight: 700 }}>Close by your stops</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#5F5B54' }}>Within a</span>
        {[5, 10, 15, 20].map((m) => (
          <button key={m} onClick={() => setWithin(m)} aria-pressed={within === m} style={{ minWidth: 56, minHeight: 44, padding: '0 10px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: `1px solid ${within === m ? C.green : '#D7D2CA'}`, background: within === m ? C.green : '#fff', color: within === m ? '#fff' : C.ink }}>{m} min</button>
        ))}
        <span style={{ fontSize: 12, fontWeight: 700, color: '#5F5B54' }}>walk</span>
      </div>
      {items.length === 0 && <div style={{ fontSize: 12.5, lineHeight: 1.45, color: '#5F5B54' }}>Nothing else that close on this day. Try a longer walk.</div>}
      {items.map((x) => (
        <StopCard key={x.stop.id} stop={x.stop} order={added.indexOf(x.stop.id)} adults={adults} kids={kids} onToggle={onToggle}
          eyebrow={`${typeOf(x.stop.type).one} · ${x.mins} min walk from stop ${added.indexOf(x.from.id) + 1}${x.stop.open != null && x.stop.open >= 1020 ? ' · evening only' : ''}`} />
      ))}
    </section>
  )
}

function loadSaved() {
  try { const v = JSON.parse(window.localStorage.getItem(STORE) || 'null'); return v && typeof v === 'object' ? v : null } catch { return null }
}

export default function SfPlanner() {
  const dates = useMemo(dateChoices, [])
  const initial = useMemo(() => {
    const fromLink = queryToPlan(window.location.search), saved = fromLink ? null : loadSaved()
    const p = fromLink || saved || {}
    const ok = (iso) => iso && dates.some((d) => d.iso === iso)
    return {
      date: ok(p.date) ? p.date : (dates[0]?.iso || todayIso()),
      added: Array.isArray(p.ids) ? p.ids : [], start: p.start ?? 600, adults: p.adults ?? 2, kids: p.kids ?? 2, mode: p.mode || 'walk',
      shared: !!fromLink,
    }
  }, [dates])

  const [stops, setStops] = useState(null)
  const [error, setError] = useState(false)
  const [date, setDate] = useState(initial.date)
  const [added, setAdded] = useState(initial.added)
  const [types, setTypes] = useState([])
  const [tab, setTab] = useState(initial.added.length ? 'day' : 'pick')
  const [adults, setAdults] = useState(initial.adults)
  const [kids, setKids] = useState(initial.kids)
  const [start, setStart] = useState(initial.start)
  const [mode, setMode] = useState(initial.mode)
  const [dur, setDur] = useState({})
  const [within, setWithin] = useState(10)
  const [selId, setSelId] = useState(null)
  const [shareMsg, setShareMsg] = useState('')

  useEffect(() => {
    document.title = 'SF Christmas Day Planner · Nexplore'
    trackEvent('planner_open', { planner: 'sf-christmas', source: initial.shared ? 'shared_link' : 'direct' })
    fetchStops().then(setStops).catch(() => setError(true))
  }, [initial.shared])

  const today = useMemo(() => (stops || []).filter((s) => runsOn(s, date)), [stops, date])
  const byId = useMemo(() => Object.fromEntries(today.map((s) => [s.id, s])), [today])
  // A stop that does not run on the picked day drops out of the plan view but
  // stays in `added`, so switching the date back brings it back.
  const ids = useMemo(() => added.filter((id) => byId[id]), [added, byId])
  const dropped = stops ? added.length - ids.length : 0

  useEffect(() => {
    if (!stops) return
    try { window.localStorage.setItem(STORE, JSON.stringify({ date, ids: added, start, adults, kids, mode })) } catch { /* private mode */ }
  }, [stops, date, added, start, adults, kids, mode])

  // Open the tiles of whatever is already in the plan (a shared or saved one).
  useEffect(() => {
    if (!stops) return
    setTypes((cur) => (cur.length ? cur : [...new Set(ids.map((id) => byId[id].type))]))
  }, [stops]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id) => {
    setShareMsg('')
    setAdded((cur) => {
      const on = cur.includes(id)
      const s = (stops || []).find((x) => x.id === id)
      trackEvent(on ? 'planner_stop_removed' : 'planner_stop_added', { planner: 'sf-christmas', share_label: s?.title, kind: s?.type })
      return on ? cur.filter((x) => x !== id) : [...cur, id]
    })
  }
  const move = (id, by) => setAdded((cur) => {
    const order = cur.filter((x) => byId[x]), i = order.indexOf(id), j = i + by
    if (i < 0 || j < 0 || j >= order.length) return cur
    const a = cur.slice(), ia = a.indexOf(order[i]), ib = a.indexOf(order[j]); [a[ia], a[ib]] = [a[ib], a[ia]]; return a
  })
  const toggleType = (key) => setTypes((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]))

  const day = useMemo(() => buildDay(ids, byId, { start, mode, adults, kids, dur }), [ids, byId, start, mode, adults, kids, dur])
  const near = useMemo(() => closeBy(today, ids, byId, within), [today, ids, byId, within])
  const mapStops = useMemo(() => today.filter((s) => types.includes(s.type) || ids.includes(s.id)), [today, types, ids])
  const fam = familyText(adults, kids)
  const budgetBig = `$${day.total}${day.unknown ? ` + ${day.unknown} to check` : ''}`
  const dateLong = dates.find((d) => d.iso === date)?.long || date
  const sel = selId != null ? byId[selId] : null

  const share = async () => {
    const url = `${window.location.origin}/sf-christmas?${planToQuery({ date, ids, start, adults, kids, mode })}`
    trackEvent('planner_share', { planner: 'sf-christmas', stops: ids.length })
    try {
      if (navigator.share) { await navigator.share({ title: 'Our SF Christmas day', text: `Our SF Christmas day, ${dateLong}`, url }); return }
      await navigator.clipboard.writeText(url); setShareMsg('Link copied')
    } catch { setShareMsg('') }
  }

  const seg = (on) => ({ flex: 1, minHeight: 44, borderRadius: 9, border: 0, fontSize: 13, fontWeight: 700, cursor: 'pointer', background: on ? '#fff' : 'transparent', color: on ? C.ink : '#5F5B54', boxShadow: on ? '0 1px 3px rgba(32,26,18,.15)' : 'none' })
  const step = { width: 44, height: 36, borderRadius: 8, border: `1px solid ${C.line}`, background: C.sand, fontSize: 16, fontWeight: 700, cursor: 'pointer', color: C.ink }
  const Stepper = ({ label, value, set, min }) => (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px 6px 12px', borderRadius: 12, background: '#fff', border: `1px solid ${C.line}` }}>
      <span style={{ fontSize: 12, fontWeight: 700 }}>{label} {value}</span>
      <span style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => set(Math.max(min, value - 1))} aria-label={`One fewer ${label.toLowerCase()}`} style={step}>−</button>
        <button onClick={() => set(Math.min(8, value + 1))} aria-label={`One more ${label.toLowerCase()}`} style={step}>+</button>
      </span>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: C.sand, color: C.ink }}>
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 6px' }}>
          <a href="/" style={{ fontFamily: serif, fontSize: 20, fontWeight: 800, color: C.green, textDecoration: 'none' }}>Nexplore</a>
          <button onClick={share} disabled={!ids.length} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', minHeight: 44, borderRadius: 999, border: `1px solid ${C.line}`, background: '#fff', color: C.ink, fontSize: 12, fontWeight: 700, cursor: ids.length ? 'pointer' : 'default', opacity: ids.length ? 1 : 0.5 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 15V3M8 7l4-4 4 4" /></svg>
            {shareMsg || 'Share my day'}
          </button>
        </div>

        <div style={{ padding: '2px 16px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', color: C.red }}>SAN FRANCISCO · {dateLong.toUpperCase()}</div>
          <h1 style={{ margin: 0, fontFamily: serif, fontSize: 27, fontWeight: 800, lineHeight: 1.12 }}>Plan your SF Christmas day</h1>
          <div style={{ fontSize: 13, lineHeight: 1.45, color: '#5F5B54' }}>Choose what you feel like doing. We show the options for each, then put your picks in order with times, travel and what it costs your family.</div>

          <div role="group" aria-label="Pick the day" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, margin: '0 -16px', paddingLeft: 16, paddingRight: 16 }}>
            {dates.map((d) => (
              <button key={d.iso} onClick={() => setDate(d.iso)} aria-pressed={d.iso === date} style={{ flex: 'none', minWidth: 58, minHeight: 52, padding: '6px 8px', borderRadius: 12, cursor: 'pointer', border: `1px solid ${d.iso === date ? C.green : C.line}`, background: d.iso === date ? C.green : '#fff', color: d.iso === date ? '#fff' : C.ink, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.85 }}>{d.dow}</span>
                <span style={{ fontSize: 12.5, fontWeight: 800 }}>{d.day}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <Stepper label="Adults" value={adults} set={setAdults} min={1} />
            <Stepper label="Kids" value={kids} set={setKids} min={0} />
          </div>

          <div style={{ display: 'flex', padding: 4, borderRadius: 12, background: '#EDE9E1', gap: 4 }}>
            <button onClick={() => setTab('pick')} style={seg(tab === 'pick')}>Pick stops</button>
            <button onClick={() => setTab('day')} style={seg(tab === 'day')}>My day{ids.length ? ` · ${ids.length}` : ''}</button>
          </div>
        </div>

        {error && <div style={{ margin: '0 16px 24px', padding: 18, borderRadius: 14, background: '#fff', border: `1px solid ${C.line}`, fontSize: 13, lineHeight: 1.45 }}>We could not load the SF holiday listings. Check your connection and refresh.</div>}
        {!stops && !error && <div style={{ padding: '24px 16px', fontSize: 13, color: C.muted }}>Loading San Francisco holiday stops…</div>}
        {stops && dates.length === 0 && <div style={{ margin: '0 16px 24px', padding: 18, borderRadius: 14, background: '#fff', border: `1px solid ${C.line}`, fontSize: 13 }}>The SF Christmas planner has wrapped up for this season.</div>}

        {stops && tab === 'pick' && (
          <div style={{ padding: '0 16px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>What do you want to do?</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {TYPES.map((t) => {
                const on = types.includes(t.key), cnt = today.filter((s) => s.type === t.key).length
                return (
                  <button key={t.key} onClick={() => toggleType(t.key)} aria-pressed={on} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, minHeight: 132, padding: '12px 12px 14px', borderRadius: 16, textAlign: 'left', color: '#fff', border: 0, cursor: 'pointer', background: t.color, opacity: cnt ? 1 : 0.55, boxShadow: on ? `0 0 0 3px ${C.sand}, 0 0 0 6px ${t.color}` : '0 2px 8px rgba(32,26,18,.15)' }}>
                    <span style={{ display: 'flex', width: '100%', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Art kind={t.key} />
                      <span style={{ padding: '4px 8px', borderRadius: 999, fontSize: 10.5, fontWeight: 800, background: on ? '#fff' : 'rgba(255,255,255,.18)', color: on ? t.color : '#fff' }}>{on ? 'Showing' : 'Tap to see'}</span>
                    </span>
                    <span style={{ fontSize: 15, fontWeight: 800, lineHeight: 1.2 }}>{t.label}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 600 }}>{cnt ? `${cnt} place${cnt === 1 ? '' : 's'} this day` : 'Nothing this day'}</span>
                  </button>
                )
              })}
            </div>

            {types.length === 0 && <div style={{ padding: '20px 16px', borderRadius: 14, border: '1.5px dashed #D7D2CA', background: '#fff', fontSize: 13, lineHeight: 1.45, textAlign: 'center' }}>Tap an activity above to see the places you can go for it on {dateLong}.</div>}

            {mapStops.length > 0 && <PlannerMap stops={mapStops} added={ids} selId={selId} onSelect={setSelId} />}
            {sel && mapStops.includes(sel) && <StopCard stop={sel} order={ids.indexOf(sel.id)} eyebrow={`On the map · ${typeOf(sel.type).one}`} adults={adults} kids={kids} onToggle={toggle} />}

            {TYPES.filter((t) => types.includes(t.key)).map((t) => {
              const list = today.filter((s) => s.type === t.key), picked = list.filter((s) => ids.includes(s.id)).length
              return (
                <section key={t.key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 4 }}>
                    <h2 style={{ margin: 0, fontFamily: serif, fontSize: 18, fontWeight: 700 }}>{t.label}</h2>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: C.muted }}>{picked ? `${picked} added` : 'Pick one or more'}</span>
                  </div>
                  {list.length === 0 && <div style={{ fontSize: 12.5, color: C.muted }}>Nothing for this on {dateLong}. Try another day.</div>}
                  {list.map((s) => <StopCard key={s.id} stop={s} order={ids.indexOf(s.id)} adults={adults} kids={kids} onToggle={toggle} />)}
                </section>
              )
            })}

            {ids.length > 0 && <CloseBy items={near} within={within} setWithin={setWithin} added={ids} adults={adults} kids={kids} onToggle={toggle} />}

            {ids.length > 0 && (
              <div style={{ position: 'sticky', bottom: 12, zIndex: 5, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 12px 12px 16px', borderRadius: 16, background: C.ink, color: '#fff', boxShadow: '0 8px 24px rgba(32,26,18,.28)' }}>
                <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.08em', color: '#F0C36B' }}>BUDGET SO FAR</div>
                  <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.15 }}>{budgetBig}</div>
                  <div style={{ fontSize: 11.5, color: '#D7D2CA' }}>{fam} · {ids.length} stop{ids.length === 1 ? '' : 's'} · tickets only</div>
                </div>
                <button onClick={() => { setTab('day'); window.scrollTo(0, 0) }} style={{ flex: 'none', minHeight: 44, padding: '0 14px', borderRadius: 12, border: 0, background: C.green, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>See my day</button>
              </div>
            )}
          </div>
        )}

        {stops && tab === 'day' && (
          <div style={{ padding: '0 16px 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dropped > 0 && <div style={{ padding: '10px 14px', borderRadius: 12, background: '#FBEDE6', color: C.warn, fontSize: 12.5, fontWeight: 700, lineHeight: 1.4 }}>{dropped} saved stop{dropped === 1 ? ' is' : 's are'} not on for {dateLong}, so {dropped === 1 ? 'it is' : 'they are'} left out. Pick another day to bring {dropped === 1 ? 'it' : 'them'} back.</div>}
            {ids.length === 0 && <div style={{ padding: '22px 16px', borderRadius: 14, border: '1.5px dashed #D7D2CA', background: '#fff', fontSize: 13, lineHeight: 1.45, textAlign: 'center' }}>Your day is empty. Go to Pick stops and add two or three places.</div>}

            {ids.length > 0 && (
              <>
                <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                  <label style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 12px', borderRadius: 12, background: '#fff', border: `1px solid ${C.line}`, fontSize: 11, fontWeight: 700, color: C.muted }}>Start at
                    <select value={start} onChange={(e) => setStart(Number(e.target.value))} style={{ height: 36, border: `1px solid ${C.line}`, borderRadius: 8, font: "700 13px 'DM Sans', sans-serif", color: C.ink, background: C.sand }}>
                      {[540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080].map((m) => <option key={m} value={m}>{fmtTime(m)}</option>)}
                    </select>
                  </label>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 12px', borderRadius: 12, background: '#fff', border: `1px solid ${C.line}`, fontSize: 11, fontWeight: 700, color: C.muted }}>Getting around
                    <div style={{ display: 'flex', gap: 4 }}>
                      {['walk', 'drive'].map((m) => <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} style={{ flex: 1, height: 36, borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: `1px solid ${mode === m ? C.green : C.line}`, background: mode === m ? C.green : C.sand, color: mode === m ? '#fff' : C.ink }}>{m === 'walk' ? 'Walk' : 'Drive'}</button>)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '12px 14px', borderRadius: 12, background: C.ink, color: '#fff' }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{fmtTime(day.items[0].arrive)} start · done by {fmtTime(day.end)} · {ids.length} stop{ids.length === 1 ? '' : 's'}</div>
                  <div style={{ fontSize: 12, color: '#D7D2CA' }}>{dateLong} · {budgetBig} for {fam} · tickets only</div>
                </div>

                {day.items.map((d) => (
                  <div key={d.stop.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {d.leg && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 12, fontSize: 11.5, color: C.muted }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 4v16M8 16l4 4 4-4" /></svg>
                        {mode === 'walk' ? `${d.leg.mins} min walk · ${d.leg.miles.toFixed(1)} mi${d.leg.long ? ' · long walk, Muni or a ride is easier' : ''}` : `${d.leg.mins} min drive and park · ${d.leg.miles.toFixed(1)} mi`}
                      </div>
                    )}
                    <article style={{ display: 'flex', alignItems: 'stretch', background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 2px rgba(32,26,18,.05), 0 4px 12px rgba(32,26,18,.07)' }}>
                      <div style={{ flex: 'none', width: 36, display: 'flex', justifyContent: 'center', paddingTop: 14, background: '#E8F5EE', color: C.green, fontSize: 13, fontWeight: 800 }}>{d.n}</div>
                      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4, padding: '11px 12px' }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: C.green }}>{fmtTime(d.arrive)} to {fmtTime(d.leave)} · {d.mins} min</div>
                        <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.28 }}>{d.stop.title}</h3>
                        <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.35 }}>{[d.stop.address, d.cost == null ? 'price on the event site' : d.cost === 0 ? 'Free' : `$${d.cost} for ${fam}`].filter(Boolean).join(' · ')}</div>
                        {d.notes.map((n) => <div key={n} style={{ fontSize: 11.5, fontWeight: 700, color: C.warn }}>{n}</div>)}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
                          <button onClick={() => setDur((c) => ({ ...c, [d.stop.id]: Math.max(15, d.mins - 15) }))} aria-label="15 minutes less here" style={small}>−15</button>
                          <button onClick={() => setDur((c) => ({ ...c, [d.stop.id]: d.mins + 15 }))} aria-label="15 minutes more here" style={small}>+15</button>
                          <button onClick={() => move(d.stop.id, -1)} aria-label="Move earlier" style={{ ...small, background: '#fff' }}>Up</button>
                          <button onClick={() => move(d.stop.id, 1)} aria-label="Move later" style={{ ...small, background: '#fff' }}>Down</button>
                          <button onClick={() => toggle(d.stop.id)} style={{ ...small, background: '#fff', color: C.warn, padding: '0 10px' }}>Remove</button>
                        </div>
                      </div>
                    </article>
                  </div>
                ))}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 14px', borderRadius: 12, background: '#fff', border: `1px solid ${C.line}` }}>
                  <div style={{ fontSize: 12, fontWeight: 800 }}>Budget for {fam}</div>
                  {day.items.map((d) => (
                    <div key={d.stop.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, lineHeight: 1.35 }}>
                      <span style={{ minWidth: 0, color: '#5F5B54' }}>{d.stop.title}{d.cost ? ` · ${costLine(d.stop, adults, kids).split(' = ')[0]}` : ''}</span>
                      <span style={{ flex: 'none', fontWeight: 700 }}>{d.cost == null ? 'check site' : d.cost === 0 ? 'Free' : `$${stopCost(d.stop, adults, kids)}`}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: `1px solid ${C.line}`, fontSize: 13, fontWeight: 800 }}><span>Total, tickets only</span><span>{budgetBig}</span></div>
                </div>

                <CloseBy items={near} within={within} setWithin={setWithin} added={ids} adults={adults} kids={kids} onToggle={toggle} />

                <a href={routeUrl(ids, byId, mode)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('planner_route_opened', { planner: 'sf-christmas', stops: ids.length, mode })} style={{ display: 'block', textAlign: 'center', padding: '14px 0', borderRadius: 14, background: C.green, color: '#fff', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>Open route in Google Maps</a>
                <button onClick={() => { setTab('pick'); window.scrollTo(0, 0) }} style={{ padding: '13px 0', borderRadius: 14, border: `1px solid ${C.green}`, background: '#fff', color: C.green, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Add another stop</button>
                <div style={{ fontSize: 11, lineHeight: 1.45, color: C.muted, textAlign: 'center', padding: '4px 8px' }}>Times are estimates from event hours and typical visits. Prices are per person from each event's listing. Check each event's site before you go.</div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
