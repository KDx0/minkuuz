'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Coins, Heart, Utensils, Zap, GraduationCap, ShoppingBag, Activity, Trophy, Users, Menu, X, Bell, Shirt, Home as HomeIcon, Target, Crown, Car, Plane, House, Sparkles, Check, Loader2, Gift, Clock, Medal, TrendingUp } from 'lucide-react'

const WorldScene = dynamic(() => import('@/components/WorldScene'), { ssr: false, loading: () => <div className="loading-world">Loading Minku’s world…</div> })

const NAV_ITEMS: [string, any][] = [
  ['World', HomeIcon],
  ['Shop', ShoppingBag],
  ['Tasks', Trophy],
  ['Events', Bell],
  ['Polls', Users],
  ['Goals', Target],
  ['Premium', Crown],
  ['History', Activity],
]

const STORE_SEGMENTS = [
  { id: 'cloths', label: 'Cloths', Icon: Shirt },
  { id: 'car', label: 'Car', Icon: Car },
  { id: 'food', label: 'Food', Icon: Utensils },
  { id: 'travel', label: 'Travel', Icon: Plane },
  { id: 'education', label: 'Education', Icon: GraduationCap },
  { id: 'house', label: 'House', Icon: House, soon: true },
]

const INSTAGRAM_URL = 'https://instagram.com'
const YOUTUBE_URL = 'https://youtube.com'

function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

function YoutubeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  )
}

const istTime = () => new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true,
}).format(new Date())

function istDate(value: string | Date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(value))
}

function loadRazorpay(): Promise<boolean> {
  return new Promise(resolve => {
    if ((window as any).Razorpay) return resolve(true)
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

export default function Home() {
  const [data, setData] = useState<any>(null)
  const [active, setActive] = useState('World')
  const [toast, setToast] = useState('')
  const [clock, setClock] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [theme, setTheme] = useState<'blue' | 'bw'>('blue')
  const [segment, setSegment] = useState('cloths')
  const [visitorId, setVisitorId] = useState('')
  const [pollChoices, setPollChoices] = useState<Record<string, string[]>>({})
  const [goalChoices, setGoalChoices] = useState<Record<string, string[]>>({})
  const [name, setName] = useState('')
  const [tasks, setTasks] = useState<any[]>([])
  const [board, setBoard] = useState<any>(null)
  const [history, setHistory] = useState<any>(null)
  const [contrib, setContrib] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState('')
  const [redeemInput, setRedeemInput] = useState('')
  const [redeemBusy, setRedeemBusy] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem('minku-theme')
    if (saved === 'blue' || saved === 'bw') setTheme(saved)
    setName(window.localStorage.getItem('minku-name') || '')
    let id = window.localStorage.getItem('minku-visitor') || ''
    if (!id) { id = crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2); window.localStorage.setItem('minku-visitor', id) }
    setVisitorId(id)
    /* establish the server-issued signed anonymous session */
    fetch('/api/session', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j?.visitorId) setVisitorId(j.visitorId) }).catch(() => {})
  }, [])

  useEffect(() => { window.localStorage.setItem('minku-theme', theme) }, [theme])
  useEffect(() => { window.localStorage.setItem('minku-name', name) }, [name])

  const load = useCallback(async () => {
    const r = await fetch('/api/world', { cache: 'no-store' })
    if (!r.ok) return
    const next = await r.json()
    setData((old: any) => {
      if (old?.activities && next.activities?.[0]?.id !== old.activities?.[0]?.id) {
        const newest = next.activities[0]
        if (newest) setNotifications(n => [{ ...newest, key: Date.now() }, ...n].slice(0, 2))
      }
      return next
    })
  }, [])

  const loadExtras = useCallback(async () => {
    const [t, l, h] = await Promise.all([
      fetch('/api/tasks', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/leaderboard', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/history', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
    ])
    if (t) setTasks(t.tasks || [])
    if (l) setBoard(l)
    if (h) setHistory(h)
  }, [])

  useEffect(() => {
    load()
    loadExtras()
    const poll = setInterval(load, 5000)
    const extras = setInterval(loadExtras, 15000)
    const tick = setInterval(() => setClock(istTime()), 1000)
    setClock(istTime())
    return () => { clearInterval(poll); clearInterval(extras); clearInterval(tick) }
  }, [load, loadExtras])

  useEffect(() => {
    if (!notifications.length) return
    const timer = setTimeout(() => setNotifications(n => n.slice(1)), 4000)
    return () => clearTimeout(timer)
  }, [notifications])

  const purchase = async (p: any) => {
    setToast('Processing…')
    const r = await fetch('/api/transactions/purchase', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId: p.id, idempotencyKey: crypto.randomUUID(), visitorId, anonymousName: name || undefined }) })
    const j = await r.json()
    setToast(j.error || `${p.name} joined Minku’s life!`)
    if (r.ok) { load(); loadExtras() }
  }

  const completeTask = async (task: any) => {
    setBusyId(task.id)
    setToast('Completing…')
    const r = await fetch('/api/tasks/complete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ taskId: task.id, visitorId, anonymousName: name || undefined }) })
    const j = await r.json()
    setBusyId('')
    setToast(r.ok ? `Task done! +${j.reward} coins` : (j.error || 'Could not complete task.'))
    if (r.ok) { load(); loadExtras() }
  }

  const redeemCode = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = redeemInput.trim()
    if (!code) { setToast('Enter a code to redeem.'); return }
    setRedeemBusy(true)
    setToast('Redeeming…')
    const r = await fetch('/api/codes/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, visitorId, anonymousName: name || undefined }) })
    const j = await r.json()
    setRedeemBusy(false)
    setToast(r.ok ? `Code redeemed! +${j.amount} coins` : (j.error || 'Could not redeem code.'))
    if (r.ok) { setRedeemInput(''); load(); loadExtras() }
  }

  const contribute = async (event: any) => {
    const amount = Math.floor(Number(contrib[event.id] || 0))
    if (!amount || amount <= 0) { setToast('Enter how many coins to contribute.'); return }
    setBusyId(event.id)
    setToast('Contributing…')
    const r = await fetch('/api/events/contribute', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eventId: event.id, amount, visitorId, anonymousName: name || undefined }) })
    const j = await r.json()
    setBusyId('')
    setToast(r.ok ? `Contributed ${amount} coins to ${event.title}!` : (j.error || 'Could not contribute.'))
    if (r.ok) { setContrib(c => ({ ...c, [event.id]: '' })); load(); loadExtras() }
  }

  const buyCoins = async (pkg: any) => {
    setBusyId(pkg.id)
    setToast('Opening checkout…')
    const r = await fetch('/api/coins/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ packageId: pkg.id, visitorId }) })
    const j = await r.json()
    setBusyId('')
    if (!r.ok) { setToast(j.error || 'Could not start purchase.'); return }
    const ok = await loadRazorpay()
    if (!ok) { setToast('Could not load the payment gateway.'); return }
    const rzp = new (window as any).Razorpay({
      key: j.key, amount: j.amount, currency: j.currency, name: 'Our Minku', description: `${j.coins} coins for Minku`,
      order_id: j.orderId,
      handler: async (resp: any) => {
        const v = await fetch('/api/coins/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(resp) })
        const vj = await v.json()
        setToast(v.ok ? `Added ${vj.coins} coins to Minku!` : (vj.error || 'Verification failed.'))
        if (v.ok) { load(); loadExtras() }
      },
      theme: { color: '#4f9dff' },
    })
    rzp.open()
  }

  const toggleChoice = (setter: any, id: string, optionId: string, multi: boolean) => {
    setter((prev: Record<string, string[]>) => {
      const current = prev[id] || []
      const next = multi
        ? (current.includes(optionId) ? current.filter(x => x !== optionId) : [...current, optionId])
        : [optionId]
      return { ...prev, [id]: next }
    })
  }

  const vote = async (kind: 'polls' | 'goals', id: string, optionIds: string[]) => {
    if (!optionIds.length) return
    setToast('Recording vote…')
    const r = await fetch(`/api/${kind}/vote`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [`${kind === 'polls' ? 'pollId' : 'goalId'}`]: id, optionIds, visitorId }) })
    const j = await r.json()
    setToast(r.ok ? 'Vote recorded!' : (j.error || 'Could not record vote.'))
    if (r.ok) load()
  }

  const w = data?.world
  const ownedShirt = data?.products?.some((p: any) => p.owned && (p.segment === 'cloths' || p.category === 'Clothing'))

  const hour = clock ? Number(clock.match(/\d+/)?.[0] || 0) : 0
  const isPm = clock.toLowerCase().includes('pm')
  const hour24 = isPm && hour !== 12 ? hour + 12 : (!isPm && hour === 12 ? 0 : hour)
  const phase = hour24 >= 5 && hour24 < 11 ? 'Morning' : hour24 < 16 ? 'Afternoon' : hour24 < 19 ? 'Evening' : 'Night'

  const stats = w
    ? [['Health', w.health, Heart], ['Hunger', w.hunger, Utensils], ['Happiness', w.happiness, Users], ['Energy', w.energy, Zap], ['Education', w.education, GraduationCap]]
    : [['Health', 85, Heart], ['Hunger', 65, Utensils], ['Happiness', 75, Users], ['Energy', 90, Zap], ['Education', 10, GraduationCap]]

  const products = data?.products?.length ? data.products : [
    { id: 'sample-cloth', name: 'First Shirt', segment: 'cloths', category: 'cloths', price: 30, description: 'A bright shirt for Minku', owned: false, comingSoon: false },
    { id: 'sample-food', name: 'Fruit Meal', segment: 'food', category: 'food', price: 20, description: 'Fresh seasonal fruit', owned: false, comingSoon: false },
    { id: 'sample-travel', name: 'Bus Ticket', segment: 'travel', category: 'travel', price: 60, description: 'A ride across town', owned: false, comingSoon: false },
    { id: 'sample-education', name: 'School Book', segment: 'education', category: 'education', price: 40, description: 'Books to help Minku learn', owned: false, comingSoon: false },
    { id: 'sample-car', name: 'Little Toy Car', segment: 'car', category: 'car', price: 120, description: 'A shiny car for Minku', owned: false, comingSoon: false },
  ]

  const segmentProducts = useMemo(() => products.filter((p: any) => (p.segment || 'cloths') === segment), [products, segment])
  const SegmentIcon = STORE_SEGMENTS.find(s => s.id === segment)?.Icon || Shirt
  const events = data?.events || []
  const coinPackages = data?.coinPackages || []

  const nameField = (
    <label className="name-field">
      <span>Display name (optional)</span>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Anonymous Helper" maxLength={40} />
    </label>
  )

  return (
    <main className="app-shell" data-theme={theme}>
      <header className="topbar">
        <button className="menu-trigger" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={20} /><span>MENU</span>
        </button>

        <button className="brand" onClick={() => setActive('World')}>
          <span className="minku-logo">
            <span className="logo-hair" /><span className="logo-ear left" /><span className="logo-ear right" />
            <span className="logo-eye left" /><span className="logo-eye right" /><span className="logo-mouth" />
          </span>
          <span><small>OUR</small> MINKU</span>
        </button>

        <div className="top-social">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>
          <a href={YOUTUBE_URL} target="_blank" rel="noreferrer" aria-label="YouTube"><YoutubeIcon /></a>
        </div>

        <div className="theme-switch" role="group" aria-label="Theme">
          <button className={theme === 'blue' ? 'on' : ''} onClick={() => setTheme('blue')} aria-pressed={theme === 'blue'}>BLUE</button>
          <button className={theme === 'bw' ? 'on' : ''} onClick={() => setTheme('bw')} aria-pressed={theme === 'bw'}>B&amp;W</button>
        </div>

        <button className="coin" onClick={() => setActive('Coins')}>
          <Coins size={18} /><strong>{w?.balance ?? 0}</strong><small>COINS</small>
        </button>
      </header>

      <aside className={`side-menu ${menuOpen ? 'open' : ''}`}>
        <div className="side-menu-head">
          <div className="minku-logo mini">
            <span className="logo-hair" /><span className="logo-ear left" /><span className="logo-ear right" />
            <span className="logo-eye left" /><span className="logo-eye right" /><span className="logo-mouth" />
          </div>
          <button onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="side-links">
          {NAV_ITEMS.map(([navName, Icon]) => (
            <button key={navName} className={active === navName ? 'active' : ''} onClick={() => { setActive(navName); setMenuOpen(false) }}>
              <Icon size={17} /><span>{navName}</span>
            </button>
          ))}
        </nav>
      </aside>
      {menuOpen && <button className="menu-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}

      <section className="world-layout">
        <div className="scene-wrap">
          <WorldScene ownedShirt={Boolean(ownedShirt)} />
          <div className="scene-label"><span>LIVE WORLD · {phase}</span><strong>{w?.location || 'Roadside dustbin'}</strong></div>
          <div className="scene-hud">
            <div className="networth"><small>NET WORTH</small><strong>₹{w?.netWorth ?? 0}</strong></div>
            <div className="world-clock"><small>INDIA · IST</small><strong>{clock}</strong></div>
          </div>
        </div>

        <aside className="status-card panel">
          <div className="panel-title"><span>MINKU’S CONDITION</span><b>Live</b></div>
          {stats.map(([statName, value, Icon]: any) => {
            const urgency = value < 20 ? 'danger' : value < 30 ? 'warn' : ''
            return (
              <div className={`stat ${urgency}`} key={statName}>
                <div><span><Icon size={15} />{statName}</span><strong>{value}/100</strong></div>
                <div className="bar"><i style={{ width: `${value}%` }} /></div>
              </div>
            )
          })}

          <div className="panel-title sec"><span>TOP HELPERS</span><Medal size={14} /></div>
          {board?.topContributors?.length ? (
            <ol className="leaderboard">
              {board.topContributors.slice(0, 5).map((c: any, i: number) => (
                <li key={i}><span className="rank">{i + 1}</span><span className="lb-name">{c.name}</span><strong>{c.total}</strong></li>
              ))}
            </ol>
          ) : <p className="mini-empty">Be the first helper!</p>}
        </aside>
      </section>

      <div className="history-notifications">
        {notifications.map(n => (
          <article key={n.key}>
            <span className="notification-icon"><Activity size={15} /></span>
            <div><small>REAL-TIME HISTORY</small><strong>{n.message}</strong></div>
          </article>
        ))}
      </div>

      {active !== 'World' && (
        <section className="drawer">
          <div className="drawer-head">
            <h2>{active}</h2>
            <button onClick={() => setActive('World')} aria-label="Close"><X size={19} /></button>
          </div>

          {active === 'Shop' && (
            <>
              <div className="segment-tabs">
                {STORE_SEGMENTS.map(s => (
                  <button key={s.id} className={segment === s.id ? 'on' : ''} onClick={() => setSegment(s.id)}>
                    <s.Icon size={16} /><span>{s.label}</span>{s.soon && <em>Soon</em>}
                  </button>
                ))}
              </div>
              {segmentProducts.length ? (
                <div className="shop-grid">
                  {segmentProducts.map((p: any) => (
                    <article className="product" key={p.id}>
                      <div className="product-art"><SegmentIcon size={38} /></div>
                      <small>{p.segment || p.category}</small>
                      <h3>{p.name}{p.comingSoon && <span className="soon-tag">Coming Soon</span>}</h3>
                      <p>{p.description}</p>
                      <button disabled={p.owned || p.comingSoon} onClick={() => (p.id.startsWith('sample') ? setToast('Configure DATABASE_URL and seed live products to enable purchases.') : purchase(p))}>
                        {p.comingSoon ? 'Coming Soon' : p.owned ? 'Owned' : <><Coins size={15} />{p.price} coins</>}
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state"><House /><h3>{STORE_SEGMENTS.find(s => s.id === segment)?.label} is coming soon</h3><p>This store segment will open shortly. Check back!</p></div>
              )}
            </>
          )}

          {active === 'Tasks' && (
            <>
              {nameField}
              <form className="redeem-code" onSubmit={redeemCode}>
                <div className="redeem-head"><Gift size={16} /> <strong>Have a code?</strong> <span>Redeem it for coins</span></div>
                <div className="event-contribute">
                  <input value={redeemInput} onChange={e => setRedeemInput(e.target.value)} placeholder="Enter code, e.g. MINKU-ABCDE" autoComplete="off" />
                  <button type="submit" disabled={redeemBusy}>{redeemBusy ? <Loader2 className="spin" size={15} /> : <><Gift size={15} /> Redeem</>}</button>
                </div>
              </form>
              {tasks.length ? (
                <div className="task-grid">
                  {tasks.map((task: any) => (
                    <article className={`task-card ${task.completed ? 'done' : ''}`} key={task.id}>
                      <div className="task-icon"><Gift size={20} /></div>
                      <div className="task-body">
                        <h3>{task.title}</h3>
                        <p>{task.description}</p>
                        <small><Clock size={12} /> {task.frequency} · Reward {task.reward} coins</small>
                      </div>
                      <button disabled={task.completed || busyId === task.id} onClick={() => completeTask(task)}>
                        {busyId === task.id ? <Loader2 className="spin" size={15} /> : task.completed ? <><Check size={15} /> Done</> : <><Coins size={15} /> {task.reward}</>}
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state"><Trophy /><h3>No tasks yet</h3><p>Free ways to earn coins will appear here.</p></div>
              )}
            </>
          )}

          {active === 'Events' && (
            <>
              {nameField}
              {events.length ? (
                <div className="event-grid">
                  {events.map((event: any) => {
                    const pct = event.target ? Math.min(100, Math.round((event.current / event.target) * 100)) : 0
                    const completed = event.status === 'completed' || event.current >= event.target
                    return (
                      <article className="event-card" key={event.id}>
                        <div className="event-top">
                          <h3>{event.title}</h3>
                          {completed ? <span className="event-badge done">Completed</span> : <span className="event-badge">{event.status}</span>}
                        </div>
                        <p>{event.description}</p>
                        <div className="event-progress"><i style={{ width: `${pct}%` }} /></div>
                        <div className="event-meta"><span>{event.current} / {event.target} coins</span><strong>{pct}%</strong></div>
                        {event.reward && <p className="event-reward"><Sparkles size={13} /> {event.reward}</p>}
                        {!completed && (
                          <div className="event-contribute">
                            <input type="number" min={1} value={contrib[event.id] ?? ''} placeholder="Coins" onChange={e => setContrib(c => ({ ...c, [event.id]: e.target.value }))} />
                            <button disabled={busyId === event.id} onClick={() => contribute(event)}>
                              {busyId === event.id ? <Loader2 className="spin" size={15} /> : <><TrendingUp size={15} /> Contribute</>}
                            </button>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="empty-state"><Bell /><h3>No active events</h3><p>Community events will appear here.</p></div>
              )}
            </>
          )}

          {active === 'Polls' && (
            data?.polls?.length ? (
              <div className="vote-grid">
                {data.polls.map((poll: any) => {
                  const total = poll.options.reduce((s: number, o: any) => s + (o.votes || 0), 0)
                  const chosen = pollChoices[poll.id] || []
                  return (
                    <article className="vote-card" key={poll.id}>
                      <div className="vote-head"><h3>{poll.question}</h3><span className="vote-mode">{poll.multiSelect ? 'Select all that apply' : 'Choose one'}</span></div>
                      <div className="vote-options">
                        {poll.options.map((o: any) => {
                          const pct = total ? Math.round((o.votes / total) * 100) : 0
                          return (
                            <button key={o.id} className={`vote-option ${chosen.includes(o.id) ? 'sel' : ''}`} onClick={() => toggleChoice(setPollChoices, poll.id, o.id, poll.multiSelect)}>
                              <i className="vote-fill" style={{ width: `${pct}%` }} />
                              <span className="vote-check">{chosen.includes(o.id) && <Check size={13} />}</span>
                              <span className="vote-label">{o.label}</span>
                              <span className="vote-pct">{pct}% · {o.votes}</span>
                            </button>
                          )
                        })}
                      </div>
                      <button className="vote-submit" disabled={!chosen.length} onClick={() => vote('polls', poll.id, chosen)}><Users size={15} /> Vote</button>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="empty-state"><Users /><h3>No active polls</h3><p>Polls will appear here as the community raises new questions.</p></div>
            )
          )}

          {active === 'Goals' && (
            data?.goals?.length ? (
              <div className="vote-grid">
                {data.goals.map((goal: any) => {
                  const total = goal.options.reduce((s: number, o: any) => s + (o.votes || 0), 0)
                  const chosen = goalChoices[goal.id] || []
                  return (
                    <article className="vote-card" key={goal.id}>
                      <div className="vote-head">
                        <h3>{goal.title}</h3>
                        <span className="vote-mode">{goal.duration ? `Duration · ${goal.duration}` : 'Ongoing'}</span>
                      </div>
                      {goal.description && <p className="vote-desc">{goal.description}</p>}
                      <div className="vote-options">
                        {goal.options.map((o: any) => {
                          const pct = total ? Math.round((o.votes / total) * 100) : 0
                          return (
                            <button key={o.id} className={`vote-option ${chosen.includes(o.id) ? 'sel' : ''}`} onClick={() => toggleChoice(setGoalChoices, goal.id, o.id, goal.multiSelect)}>
                              <i className="vote-fill" style={{ width: `${pct}%` }} />
                              <span className="vote-check">{chosen.includes(o.id) && <Check size={13} />}</span>
                              <span className="vote-label">{o.label}</span>
                              <span className="vote-pct">{pct}% · {o.votes}</span>
                            </button>
                          )
                        })}
                      </div>
                      <button className="vote-submit" disabled={!chosen.length} onClick={() => vote('goals', goal.id, chosen)}><Target size={15} /> Support goal</button>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="empty-state"><Target /><h3>No goals yet</h3><p>Community goals will appear here with their durations.</p></div>
            )
          )}

          {active === 'Premium' && (
            data?.premiumPlans?.length ? (
              <div className="premium-grid">
                {data.premiumPlans.map((plan: any) => (
                  <article className={`premium-card ${plan.comingSoon ? 'soon' : ''}`} key={plan.id}>
                    {plan.comingSoon && <span className="soon-ribbon">Coming Soon</span>}
                    <div className="premium-crown"><Crown size={26} /></div>
                    <h3>{plan.name}</h3>
                    <div className="premium-price">₹{plan.price}<small>/month</small></div>
                    {plan.description && <p>{plan.description}</p>}
                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                      <ul>{plan.features.map((f: string, i: number) => <li key={i}><Check size={14} /> {f}</li>)}</ul>
                    )}
                    <button disabled={plan.comingSoon}>{plan.comingSoon ? 'Coming Soon' : 'Upgrade'}</button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state"><Sparkles /><h3>Premium is coming soon</h3><p>Membership perks for Minku’s biggest supporters will launch here shortly.</p></div>
            )
          )}

          {active === 'History' && (
            <div className="history-layout">
              <div className="history-col">
                <h3 className="col-title"><Activity size={16} /> Global activity</h3>
                {history?.activity?.length ? (
                  <ul className="timeline">
                    {history.activity.map((a: any) => (
                      <li key={a.id}><span className={`dot ${a.type}`} /><div><p>{a.message}</p><small>{istDate(a.createdAt)}</small></div></li>
                    ))}
                  </ul>
                ) : <p className="mini-empty">No activity yet.</p>}
              </div>
              <div className="history-col">
                <h3 className="col-title"><Sparkles size={16} /> Minku’s life story</h3>
                {history?.life?.length ? (
                  <ul className="timeline life">
                    {history.life.map((h: any) => (
                      <li key={h.id}><span className="dot life" /><div><p><strong>{h.title}</strong> — {h.description}</p><small>{istDate(h.createdAt)}</small></div></li>
                    ))}
                  </ul>
                ) : <p className="mini-empty">Minku’s story is just beginning.</p>}
              </div>
            </div>
          )}

          {active === 'Coins' && (
            <div className="coin-shop">
              <p className="coin-note"><Coins size={15} /> Coins are virtual and used to help Minku. They cannot be withdrawn as money.</p>
              {coinPackages.length ? (
                <div className="coin-grid">
                  {coinPackages.map((pkg: any) => (
                    <article className={`coin-pack ${pkg.popular ? 'popular' : ''}`} key={pkg.id}>
                      {pkg.popular && <span className="pop-tag">Popular</span>}
                      <div className="pack-coins"><Coins size={22} /><strong>{pkg.coins}</strong></div>
                      <span className="pack-label">{pkg.label || 'Coins'}</span>
                      <button disabled={busyId === pkg.id} onClick={() => buyCoins(pkg)}>
                        {busyId === pkg.id ? <Loader2 className="spin" size={15} /> : <>₹{pkg.priceInr}</>}
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state"><Coins /><h3>Coin packs coming soon</h3><p>Support Minku with coins once packs are configured.</p></div>
              )}
            </div>
          )}
        </section>
      )}

      {toast && <button className="toast" onClick={() => setToast('')}>{toast}</button>}
    </main>
  )
}
