'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Car, Crown, House, Plane, Plus, Shirt, Target, Trash2, Utensils, X, Loader2, LogOut, ShoppingBag,
  Vote as VoteIcon, Flag, LayoutDashboard, UserRound, Coins, Bell, ListChecks, Settings, ScrollText,
  Save, TrendingUp, RefreshCw, GraduationCap, Ticket,
} from 'lucide-react'

type Tab =
  | 'dashboard' | 'character' | 'store' | 'events' | 'polls'
  | 'goals' | 'tasks' | 'codes' | 'coins' | 'premium' | 'settings' | 'logs'

const TABS: [Tab, string, any][] = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['character', 'Character', UserRound],
  ['coins', 'Coins', Coins],
  ['store', 'Store', ShoppingBag],
  ['events', 'Events', Bell],
  ['tasks', 'Tasks', ListChecks],
  ['codes', 'Codes', Ticket],
  ['polls', 'Polls', VoteIcon],
  ['goals', 'Goals', Flag],
  ['premium', 'Premium', Crown],
  ['settings', 'Settings', Settings],
  ['logs', 'Logs', ScrollText],
]

const SEGMENTS = [
  { id: 'cloths', label: 'Cloths', Icon: Shirt },
  { id: 'car', label: 'Car', Icon: Car },
  { id: 'food', label: 'Food', Icon: Utensils },
  { id: 'travel', label: 'Travel', Icon: Plane },
  { id: 'education', label: 'Education', Icon: GraduationCap },
  { id: 'house', label: 'House', Icon: House },
]

const ATTRS = ['health', 'hunger', 'happiness', 'energy', 'education', 'social'] as const

async function api(path: string, method: string, body?: any) {
  const r = await fetch(path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await r.json().catch(() => ({}))
  return { ok: r.ok, status: r.status, data } as { ok: boolean; status: number; data: any }
}

function ist(value: string | Date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(value))
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')

  const [loginPhrase, setLoginPhrase] = useState('')
  const [busy, setBusy] = useState(false)

  const check = useCallback(async () => {
    const r = await api('/api/admin/session', 'GET')
    setAuthed(r.ok)
    if (r.ok) setEmail(r.data.email || '')
  }, [])

  useEffect(() => { check() }, [check])

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/login', 'POST', { passphrase: loginPhrase })
    setBusy(false)
    if (r.ok) { setAuthed(true); setEmail(r.data.email || ''); setMsg('') }
    else setMsg(r.data.error || 'Login failed.')
  }

  const logout = async () => {
    await api('/api/admin/logout', 'POST')
    setAuthed(false)
  }

  if (authed === null) {
    return <main className="app-shell admin-shell"><div className="admin-center"><Loader2 className="spin" /> Checking session…</div></main>
  }

  if (!authed) {
    return (
      <main className="app-shell admin-shell">
        <form className="admin-login panel" onSubmit={login}>
          <div className="minku-logo"><span className="logo-hair" /><span className="logo-ear left" /><span className="logo-ear right" /><span className="logo-eye left" /><span className="logo-eye right" /><span className="logo-mouth" /></div>
          <h1>Our Minku · Admin</h1>
          <p>Enter the secret access phrase to manage Minku’s world.</p>
          <label>Access phrase<input type="password" value={loginPhrase} onChange={e => setLoginPhrase(e.target.value)} placeholder="Enter the secret phrase" autoComplete="off" autoFocus required /></label>
          {msg && <div className="admin-msg error">{msg}</div>}
          <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : null} Unlock</button>
        </form>
      </main>
    )
  }

  return (
    <main className="app-shell admin-shell">
      <header className="admin-top">
        <div className="admin-brand"><Crown size={18} /> <strong>Minku Admin</strong><small>{email}</small></div>
        <button className="admin-logout" onClick={logout}><LogOut size={15} /> Log out</button>
      </header>
      {msg && <div className="admin-msg">{msg}</div>}
      <AdminBody setMsg={setMsg} />
    </main>
  )
}

function AdminBody({ setMsg }: { setMsg: (m: string) => void }) {
  const [tab, setTab] = useState<Tab>('dashboard')
  return (
    <>
      <nav className="admin-tabs">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon size={16} /> {label}</button>
        ))}
      </nav>
      {tab === 'dashboard' && <DashboardTab />}
      {tab === 'character' && <CharacterTab setMsg={setMsg} />}
      {tab === 'coins' && <CoinTab setMsg={setMsg} />}
      {tab === 'store' && <StoreTab setMsg={setMsg} />}
      {tab === 'events' && <EventTab setMsg={setMsg} />}
      {tab === 'tasks' && <TaskTab setMsg={setMsg} />}
      {tab === 'codes' && <CodeTab setMsg={setMsg} />}
      {tab === 'polls' && <PollTab setMsg={setMsg} />}
      {tab === 'goals' && <GoalTab setMsg={setMsg} />}
      {tab === 'premium' && <PremiumTab setMsg={setMsg} />}
      {tab === 'settings' && <SettingsTab setMsg={setMsg} />}
      {tab === 'logs' && <LogTab />}
    </>
  )
}

/* -------------------------------- Dashboard ------------------------------- */
function DashboardTab() {
  const [data, setData] = useState<any>(null)

  const load = useCallback(async () => {
    const r = await api('/api/admin/overview', 'GET')
    if (r.ok) setData(r.data)
  }, [])
  useEffect(() => { load() }, [load])

  if (!data) return <div className="admin-center"><Loader2 className="spin" /> Loading dashboard…</div>
  const w = data.world || {}
  const t = data.totals || {}
  const c = data.counts || {}

  const tiles: [string, any][] = [
    ['Net worth', `₹${w.netWorth ?? 0}`],
    ['Balance', `${w.balance ?? 0}`],
    ['Health', `${w.health ?? 0}/100`],
    ['Hunger', `${w.hunger ?? 0}/100`],
    ['Happiness', `${w.happiness ?? 0}/100`],
    ['Energy', `${w.energy ?? 0}/100`],
    ['Education', `${w.education ?? 0}/100`],
    ['Age', `${w.age ?? 0} yrs`],
    ['Life stage', w.lifeStage || '—'],
    ['Coins spent', t.spent ?? 0],
    ['Coins bought', t.coinsBought ?? 0],
    ['Contributed', t.contributed ?? 0],
    ['Task rewards', t.earnedByTasks ?? 0],
    ['Purchases', t.purchases ?? 0],
    ['Tasks done', c.taskCompletions ?? 0],
  ]

  return (
    <div className="admin-stack">
      <section className="panel admin-panel">
        <div className="admin-panel-head">
          <h2><LayoutDashboard size={16} /> World overview</h2>
          <span className="admin-muted">Updated {w.updatedAt ? ist(w.updatedAt) : '—'} · v{w.worldVersion ?? 0}</span>
        </div>
        <div className="dash-grid">
          {tiles.map(([label, value]) => (
            <div className="dash-stat" key={label}><small>{label}</small><strong>{String(value)}</strong></div>
          ))}
        </div>
      </section>

      <div className="admin-grid">
        <section className="panel admin-panel">
          <div className="admin-panel-head"><h2><Bell size={16} /> Active now</h2></div>
          <div className="admin-kv"><span>Active events</span><b>{c.activeEvents ?? 0}</b></div>
          <div className="admin-kv"><span>Active polls</span><b>{c.activePolls ?? 0}</b></div>
          <div className="admin-kv"><span>Active tasks</span><b>{c.activeTasks ?? 0}</b></div>
          <div className="admin-kv"><span>Store items</span><b>{c.products ?? 0}</b></div>
        </section>

        <section className="panel admin-panel">
          <div className="admin-panel-head"><h2><TrendingUp size={16} /> Recent activity</h2></div>
          {data.recentActivity?.length ? (
            <ul className="admin-feed">
              {data.recentActivity.map((a: any) => (
                <li key={a.id}><span>{a.message}</span><small>{ist(a.createdAt)}</small></li>
              ))}
            </ul>
          ) : <p className="admin-empty">No activity yet.</p>}
        </section>
      </div>
    </div>
  )
}

/* -------------------------------- Character ------------------------------- */
function CharacterTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [world, setWorld] = useState<any>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/overview', 'GET')
    if (r.ok) setWorld(r.data.world || null)
  }, [])
  useEffect(() => { load() }, [load])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/character', 'PATCH', {
      health: world.health, hunger: world.hunger, happiness: world.happiness, energy: world.energy,
      education: world.education, social: world.social,
      age: world.age, lifeStage: world.lifeStage, location: world.location,
      animation: world.animation, netWorth: world.netWorth,
    })
    setBusy(false)
    setMsg(r.ok ? 'Character updated — live for everyone.' : (r.data.error || 'Could not update character.'))
    if (r.ok) load()
  }

  if (!world) return <div className="admin-center"><Loader2 className="spin" /> Loading character…</div>

  return (
    <form className="panel admin-panel admin-form-wide" onSubmit={save}>
      <div className="admin-panel-head"><h2><UserRound size={16} /> Minku's live condition</h2></div>
      <div className="slider-grid">
        {ATTRS.map(key => (
          <label className="slider" key={key}>
            <span>{key} <b>{world[key] ?? 0}</b></span>
            <input type="range" min={0} max={100} value={world[key] ?? 0} onChange={e => setWorld({ ...world, [key]: Number(e.target.value) })} />
          </label>
        ))}
      </div>
      <div className="admin-grid-2">
        <label>Age<input type="number" min={0} max={120} value={world.age ?? 0} onChange={e => setWorld({ ...world, age: Number(e.target.value) })} /></label>
        <label>Life stage<input value={world.lifeStage || ''} onChange={e => setWorld({ ...world, lifeStage: e.target.value })} placeholder="Childhood" /></label>
        <label>Location<input value={world.location || ''} onChange={e => setWorld({ ...world, location: e.target.value })} placeholder="Roadside dustbin" /></label>
        <label>Animation<input value={world.animation || ''} onChange={e => setWorld({ ...world, animation: e.target.value })} placeholder="idle" /></label>
        <label>Net worth (₹)<input type="number" min={0} value={world.netWorth ?? 0} onChange={e => setWorld({ ...world, netWorth: Number(e.target.value) })} /></label>
      </div>
      <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Save character</button>
    </form>
  )
}

/* ---------------------------------- Coins --------------------------------- */
function CoinTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [balance, setBalance] = useState(0)
  const [amount, setAmount] = useState(0)
  const [reason, setReason] = useState('')
  const [packages, setPackages] = useState<any[]>([])
  const [pkg, setPkg] = useState({ coins: 100, priceInr: 89, label: '', popular: false })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [o, p] = await Promise.all([api('/api/admin/overview', 'GET'), api('/api/admin/packages', 'GET')])
    if (o.ok) setBalance(o.data.world?.balance ?? 0)
    if (p.ok) setPackages(p.data.packages || [])
  }, [])
  useEffect(() => { load() }, [load])

  const adjust = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number(amount)) { setMsg('Enter a non-zero amount.'); return }
    setBusy(true)
    const r = await api('/api/admin/coins', 'POST', { amount: Number(amount), reason: reason || 'Manual admin adjustment' })
    setBusy(false)
    setMsg(r.ok ? `Balance is now ${r.data.balance} coins.` : (r.data.error || 'Could not adjust coins.'))
    if (r.ok) { setAmount(0); setReason(''); load() }
  }

  const addPackage = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/packages', 'POST', { ...pkg, coins: Number(pkg.coins), priceInr: Number(pkg.priceInr) })
    setBusy(false)
    if (r.ok) { setMsg('Coin package created.'); setPkg({ coins: 100, priceInr: 89, label: '', popular: false }); load() }
    else setMsg(r.data.error || 'Could not create package.')
  }

  const removePackage = async (id: string) => {
    const r = await api(`/api/admin/packages?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Package removed.'); load() } else setMsg(r.data.error || 'Could not remove package.')
  }

  return (
    <div className="admin-stack">
      <div className="admin-grid">
        <form className="admin-form panel" onSubmit={adjust}>
          <h2><Coins size={16} /> Adjust balance</h2>
          <p className="admin-muted">Current balance: <b>{balance}</b> coins</p>
          <label>Amount (+ to add, − to deduct)<input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} /></label>
          <label>Reason<input value={reason} onChange={e => setReason(e.target.value)} placeholder="Promo campaign, correction…" /></label>
          <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Apply adjustment</button>
        </form>

        <form className="admin-form panel" onSubmit={addPackage}>
          <h2><Plus size={16} /> Add coin package</h2>
          <label>Coins<input type="number" min={1} value={pkg.coins} onChange={e => setPkg({ ...pkg, coins: Number(e.target.value) })} /></label>
          <label>Price (₹)<input type="number" min={0} value={pkg.priceInr} onChange={e => setPkg({ ...pkg, priceInr: Number(e.target.value) })} /></label>
          <label>Label<input value={pkg.label} onChange={e => setPkg({ ...pkg, label: e.target.value })} placeholder="Starter pack" /></label>
          <label className="admin-check"><input type="checkbox" checked={pkg.popular} onChange={e => setPkg({ ...pkg, popular: e.target.checked })} /> Mark as <b>Popular</b></label>
          <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Plus size={15} />} Add package</button>
        </form>
      </div>

      <section className="panel admin-panel">
        <div className="admin-panel-head"><h2><Coins size={16} /> Coin packages ({packages.length})</h2></div>
        {packages.length === 0 && <p className="admin-empty">No packages yet — add one on the left.</p>}
        {packages.map(p => (
          <div className="admin-row" key={p.id}>
            <div><strong>{p.coins} coins {p.popular && <span className="pop-tag mini">Popular</span>}</strong><small>{p.label || 'Coin pack'} · ₹{p.priceInr} · {p.active ? 'Active' : 'Disabled'}</small></div>
            <button className="admin-del" onClick={() => removePackage(p.id)} aria-label="Delete"><Trash2 size={15} /></button>
          </div>
        ))}
      </section>
    </div>
  )
}

/* ---------------------------------- Store --------------------------------- */
function StoreTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ name: '', segment: 'cloths', price: 0, description: '', image: '', comingSoon: false })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/store', 'GET')
    if (r.ok) setItems(r.data.products || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/store', 'POST', { ...form, price: Number(form.price) || 0 })
    setBusy(false)
    if (r.ok) { setMsg(`Added "${r.data.product.name}" to the store.`); setForm({ name: '', segment: form.segment, price: 0, description: '', image: '', comingSoon: false }); load() }
    else setMsg(r.data.error || 'Could not add item.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/store?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Item removed.'); load() } else setMsg(r.data.error || 'Could not remove item.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Add store item</h2>
        <label>Name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Denim Jacket" required /></label>
        <label>Segment
          <select value={form.segment} onChange={e => setForm({ ...form, segment: e.target.value })}>
            {SEGMENTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label>Price (coins)<input type="number" min={0} value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} /></label>
        <label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="A warm jacket for cold evenings." rows={3} /></label>
        <label>Image URL (optional)<input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="https://…" /></label>
        <label className="admin-check"><input type="checkbox" checked={form.comingSoon} onChange={e => setForm({ ...form, comingSoon: e.target.checked })} /> Mark as <b>Coming Soon</b></label>
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Plus size={15} />} Add item</button>
      </form>

      <div className="admin-list panel">
        <h2>Store items ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No items yet. Add the first one.</p>}
        {SEGMENTS.map(seg => {
          const group = items.filter(i => i.segment === seg.id)
          if (!group.length) return null
          return (
            <div key={seg.id} className="admin-group">
              <div className="admin-group-head"><seg.Icon size={15} /> {seg.label}<span>{group.length}</span></div>
              {group.map(item => (
                <div className="admin-row" key={item.id}>
                  <div><strong>{item.name}</strong><small>{item.comingSoon ? 'Coming soon · ' : ''}{item.price} coins</small></div>
                  <button className="admin-del" onClick={() => remove(item.id)} aria-label="Delete"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------------------------------- Events -------------------------------- */
function EventTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ title: '', description: '', target: 100, reward: '', endAt: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/events', 'GET')
    if (r.ok) setItems(r.data.events || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/events', 'POST', { ...form, target: Number(form.target), endAt: form.endAt || null })
    setBusy(false)
    if (r.ok) { setMsg('Event created.'); setForm({ title: '', description: '', target: 100, reward: '', endAt: '' }); load() }
    else setMsg(r.data.error || 'Could not create event.')
  }

  const setStatus = async (id: string, status: string) => {
    const r = await api('/api/admin/events', 'PATCH', { id, status })
    if (r.ok) { setMsg(`Event marked ${status}.`); load() } else setMsg(r.data.error || 'Could not update event.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/events?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Event deleted.'); load() } else setMsg(r.data.error || 'Could not delete event.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Create event</h2>
        <label>Title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="First Shirt Campaign" required /></label>
        <label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} placeholder="The community raises enough for Minku's first shirt." /></label>
        <label>Target (coins)<input type="number" min={1} value={form.target} onChange={e => setForm({ ...form, target: Number(e.target.value) })} /></label>
        <label>Reward / outcome<input value={form.reward} onChange={e => setForm({ ...form, reward: e.target.value })} placeholder="Minku wears his first shirt" /></label>
        <label>Ends at<input type="datetime-local" value={form.endAt} onChange={e => setForm({ ...form, endAt: e.target.value })} /></label>
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Plus size={15} />} Create event</button>
      </form>

      <div className="admin-list panel">
        <h2>Events ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No events yet.</p>}
        {items.map(event => {
          const pct = event.target ? Math.min(100, Math.round((event.current / event.target) * 100)) : 0
          return (
            <div className="admin-row col" key={event.id}>
              <div className="admin-row-main">
                <div><strong>{event.title}</strong><small>{event.current}/{event.target} coins · {pct}% · {event.status}</small></div>
                <button className="admin-del" onClick={() => remove(event.id)} aria-label="Delete"><Trash2 size={15} /></button>
              </div>
              <div className="admin-actions">
                <button onClick={() => setStatus(event.id, 'active')}>Active</button>
                <button onClick={() => setStatus(event.id, 'paused')}>Pause</button>
                <button onClick={() => setStatus(event.id, 'completed')}>Complete</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------------------------------- Tasks --------------------------------- */
function TaskTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ title: '', description: '', reward: 5, frequency: 'daily' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/tasks', 'GET')
    if (r.ok) setItems(r.data.tasks || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/tasks', 'POST', { ...form, reward: Number(form.reward) })
    setBusy(false)
    if (r.ok) { setMsg('Task created.'); setForm({ title: '', description: '', reward: 5, frequency: 'daily' }); load() }
    else setMsg(r.data.error || 'Could not create task.')
  }

  const toggle = async (task: any) => {
    const r = await api('/api/admin/tasks', 'PATCH', { id: task.id, active: !task.active })
    if (r.ok) { setMsg(`Task ${!task.active ? 'enabled' : 'disabled'}.`); load() } else setMsg(r.data.error || 'Could not update task.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/tasks?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Task deleted.'); load() } else setMsg(r.data.error || 'Could not delete task.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Create task</h2>
        <label>Title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Daily check-in" required /></label>
        <label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Visit Minku and say hello." /></label>
        <label>Reward (coins)<input type="number" min={0} value={form.reward} onChange={e => setForm({ ...form, reward: Number(e.target.value) })} /></label>
        <label>Frequency
          <select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="once">Once</option>
          </select>
        </label>
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Plus size={15} />} Create task</button>
      </form>

      <div className="admin-list panel">
        <h2>Tasks ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No tasks yet.</p>}
        {items.map(task => (
          <div className="admin-row" key={task.id}>
            <div><strong>{task.title}</strong><small>{task.frequency} · {task.reward} coins · {task.active ? 'Active' : 'Disabled'}</small></div>
            <div className="admin-row-actions">
              <button className="admin-mini" onClick={() => toggle(task)}>{task.active ? 'Disable' : 'Enable'}</button>
              <button className="admin-del" onClick={() => remove(task.id)} aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* --------------------------------- Codes ---------------------------------- */
function CodeTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ code: '', amount: 50, maxUses: 1, durationDays: 0 })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/codes', 'GET')
    if (r.ok) setItems(r.data.codes || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/codes', 'POST', {
      code: form.code, amount: Number(form.amount), maxUses: Number(form.maxUses), durationDays: Number(form.durationDays),
    })
    setBusy(false)
    if (r.ok) { setMsg(`Code ${r.data.code.code} created — ${r.data.code.amount} coins.`); setForm({ code: '', amount: 50, maxUses: 1, durationDays: 0 }); load() }
    else setMsg(r.data.error || 'Could not create code.')
  }

  const toggle = async (c: any) => {
    const r = await api('/api/admin/codes', 'PATCH', { id: c.id, active: !c.active })
    if (r.ok) { setMsg(`Code ${!c.active ? 'enabled' : 'disabled'}.`); load() } else setMsg(r.data.error || 'Could not update code.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/codes?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Code deleted.'); load() } else setMsg(r.data.error || 'Could not delete code.')
  }

  const status = (c: any) => {
    if (!c.active) return 'Disabled'
    if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) return 'Expired'
    if (c.usedCount >= c.maxUses) return 'Used up'
    return 'Active'
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Create code</h2>
        <label>Code<input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Leave blank to auto-generate" /></label>
        <label>Amount (coins)<input type="number" min={1} value={form.amount} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} /></label>
        <label>Usage (max redemptions)<input type="number" min={1} value={form.maxUses} onChange={e => setForm({ ...form, maxUses: Number(e.target.value) })} /></label>
        <label>Duration (days · 0 = never expires)<input type="number" min={0} value={form.durationDays} onChange={e => setForm({ ...form, durationDays: Number(e.target.value) })} /></label>
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Ticket size={15} />} Create code</button>
      </form>

      <div className="admin-list panel">
        <h2>Codes ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No codes yet.</p>}
        {items.map(c => (
          <div className="admin-row" key={c.id}>
            <div>
              <strong>{c.code}</strong>
              <small>{c.amount} coins · {c.usedCount}/{c.maxUses} used · {c.expiresAt ? `expires ${ist(c.expiresAt)}` : 'never expires'} · {status(c)}</small>
            </div>
            <div className="admin-row-actions">
              <button className="admin-mini" onClick={() => toggle(c)}>{c.active ? 'Disable' : 'Enable'}</button>
              <button className="admin-del" onClick={() => remove(c.id)} aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------- Options form ----------------------------- */
function OptionsEditor({ options, setOptions }: { options: string[]; setOptions: (o: string[]) => void }) {
  return (
    <div className="admin-options">
      {options.map((opt, i) => (
        <div className="admin-option" key={i}>
          <input value={opt} onChange={e => { const n = [...options]; n[i] = e.target.value; setOptions(n) }} placeholder={`Option ${i + 1}`} />
          {options.length > 1 && <button type="button" onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label="Remove option"><X size={14} /></button>}
        </div>
      ))}
      <button type="button" className="admin-addopt" onClick={() => setOptions([...options, ''])}><Plus size={14} /> Add option</button>
    </div>
  )
}

/* ---------------------------------- Polls --------------------------------- */
function PollTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [question, setQuestion] = useState('')
  const [multiSelect, setMultiSelect] = useState(false)
  const [options, setOptions] = useState<string[]>(['', ''])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/polls', 'GET')
    if (r.ok) setItems(r.data.polls || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/polls', 'POST', { question, multiSelect, options })
    setBusy(false)
    if (r.ok) { setMsg('Poll published.'); setQuestion(''); setOptions(['', '']); setMultiSelect(false); load() }
    else setMsg(r.data.error || 'Could not create poll.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/polls?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Poll deleted.'); load() } else setMsg(r.data.error || 'Could not delete poll.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Add poll</h2>
        <label>Question or statement<textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="What should Minku learn next?" rows={3} required /></label>
        <label className="admin-check"><input type="checkbox" checked={multiSelect} onChange={e => setMultiSelect(e.target.checked)} /> Allow selecting <b>multiple</b> options</label>
        <span className="admin-field-label">Options</span>
        <OptionsEditor options={options} setOptions={setOptions} />
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Plus size={15} />} Publish poll</button>
      </form>

      <div className="admin-list panel">
        <h2>Polls ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No polls yet.</p>}
        {items.map(poll => (
          <div className="admin-row" key={poll.id}>
            <div>
              <strong>{poll.question}</strong>
              <small>{poll.multiSelect ? 'Multi-select' : 'Single choice'} · {poll.options?.length || 0} options · {poll.status}</small>
              <div className="admin-chips">{poll.options?.map((o: any) => <span key={o.id}>{o.label} · {o.votes}</span>)}</div>
            </div>
            <button className="admin-del" onClick={() => remove(poll.id)} aria-label="Delete"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------------- Goals --------------------------------- */
function GoalTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ title: '', description: '', duration: '', multiSelect: false })
  const [options, setOptions] = useState<string[]>([''])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/goals', 'GET')
    if (r.ok) setItems(r.data.goals || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/goals', 'POST', { ...form, options })
    setBusy(false)
    if (r.ok) { setMsg('Goal created.'); setForm({ title: '', description: '', duration: '', multiSelect: false }); setOptions(['']); load() }
    else setMsg(r.data.error || 'Could not create goal.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/goals?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Goal deleted.'); load() } else setMsg(r.data.error || 'Could not delete goal.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Add goal</h2>
        <label>Goal title<textarea value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Help Minku save for school" rows={2} required /></label>
        <label>Description<input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional context" /></label>
        <label>Duration<input value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} placeholder="e.g. 7 days / 1 month" /></label>
        <label className="admin-check"><input type="checkbox" checked={form.multiSelect} onChange={e => setForm({ ...form, multiSelect: e.target.checked })} /> Allow selecting <b>multiple</b> options</label>
        <span className="admin-field-label">Options</span>
        <OptionsEditor options={options} setOptions={setOptions} />
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Target size={15} />} Create goal</button>
      </form>

      <div className="admin-list panel">
        <h2>Goals ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No goals yet.</p>}
        {items.map(goal => (
          <div className="admin-row" key={goal.id}>
            <div>
              <strong>{goal.title}</strong>
              <small>{goal.duration ? `${goal.duration} · ` : ''}{goal.multiSelect ? 'Multi-select' : 'Single choice'} · {goal.status}</small>
              <div className="admin-chips">{goal.options?.map((o: any) => <span key={o.id}>{o.label} · {o.votes}</span>)}</div>
            </div>
            <button className="admin-del" onClick={() => remove(goal.id)} aria-label="Delete"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* --------------------------------- Premium -------------------------------- */
function PremiumTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [form, setForm] = useState({ name: '', description: '', price: 0, features: '', comingSoon: true })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/premium', 'GET')
    if (r.ok) setItems(r.data.plans || [])
  }, [])
  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/premium', 'POST', { ...form, price: Number(form.price) || 0, features: form.features })
    setBusy(false)
    if (r.ok) { setMsg('Premium plan saved.'); setForm({ name: '', description: '', price: 0, features: '', comingSoon: true }); load() }
    else setMsg(r.data.error || 'Could not save plan.')
  }

  const remove = async (id: string) => {
    const r = await api(`/api/admin/premium?id=${encodeURIComponent(id)}`, 'DELETE')
    if (r.ok) { setMsg('Plan deleted.'); load() } else setMsg(r.data.error || 'Could not delete plan.')
  }

  return (
    <div className="admin-grid">
      <form className="admin-form panel" onSubmit={submit}>
        <h2><Plus size={16} /> Add premium plan</h2>
        <label>Name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Minku Plus" required /></label>
        <label>Price (₹/month)<input type="number" min={0} value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} /></label>
        <label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Extra perks for supporters." rows={2} /></label>
        <label>Features (one per line)<textarea value={form.features} onChange={e => setForm({ ...form, features: e.target.value })} placeholder={'Exclusive outfits\nPriority wishes\nFounder badge'} rows={4} /></label>
        <label className="admin-check"><input type="checkbox" checked={form.comingSoon} onChange={e => setForm({ ...form, comingSoon: e.target.checked })} /> Mark as <b>Coming Soon</b></label>
        <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Crown size={15} />} Save plan</button>
      </form>

      <div className="admin-list panel">
        <h2>Premium plans ({items.length})</h2>
        {items.length === 0 && <p className="admin-empty">No premium plans yet.</p>}
        {items.map(plan => (
          <div className="admin-row" key={plan.id}>
            <div><strong>{plan.name}</strong><small>{plan.comingSoon ? 'Coming soon · ' : ''}₹{plan.price}/month</small></div>
            <button className="admin-del" onClick={() => remove(plan.id)} aria-label="Delete"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* --------------------------------- Settings ------------------------------- */
const DECAY_KEYS: [string, string][] = [
  ['hungerDecaySeconds', 'Hunger decay (seconds)'],
  ['healthDecaySeconds', 'Health decay (seconds)'],
  ['happinessDecaySeconds', 'Happiness decay (seconds)'],
  ['energyDecaySeconds', 'Energy decay (seconds)'],
  ['educationDecaySeconds', 'Education decay (seconds)'],
]

function SettingsTab({ setMsg }: { setMsg: (m: string) => void }) {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [maintenance, setMaintenance] = useState(false)
  const [purchasesPaused, setPurchasesPaused] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await api('/api/admin/settings', 'GET')
    if (r.ok) {
      setSettings(r.data.settings || {})
      setMaintenance(Boolean(r.data.world?.maintenance))
      setPurchasesPaused(Boolean(r.data.world?.purchasesPaused))
    }
  }, [])
  useEffect(() => { load() }, [load])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api('/api/admin/settings', 'PATCH', {
      settings: {
        ...Object.fromEntries(DECAY_KEYS.map(([k]) => [k, settings[k] ?? ''])),
        timezone: settings.timezone || 'Asia/Kolkata',
      },
      maintenance, purchasesPaused,
    })
    setBusy(false)
    setMsg(r.ok ? 'Settings saved.' : (r.data.error || 'Could not save settings.'))
  }

  return (
    <form className="panel admin-panel admin-form-wide" onSubmit={save}>
      <div className="admin-panel-head"><h2><Settings size={16} /> Global settings</h2></div>
      <div className="admin-grid-2">
        {DECAY_KEYS.map(([key, label]) => (
          <label key={key}>{label}<input type="number" min={5} value={settings[key] ?? ''} onChange={e => setSettings({ ...settings, [key]: e.target.value })} /></label>
        ))}
        <label>Timezone<input value={settings.timezone ?? 'Asia/Kolkata'} onChange={e => setSettings({ ...settings, timezone: e.target.value })} /></label>
      </div>
      <label className="admin-check"><input type="checkbox" checked={maintenance} onChange={e => setMaintenance(e.target.checked)} /> <b>Maintenance mode</b> — pause world-changing actions</label>
      <label className="admin-check"><input type="checkbox" checked={purchasesPaused} onChange={e => setPurchasesPaused(e.target.checked)} /> <b>Pause purchases</b> — emergency brake without taking the site offline</label>
      <button type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Save settings</button>
    </form>
  )
}

/* ----------------------------------- Logs --------------------------------- */
function LogTab() {
  const [data, setData] = useState<any>(null)
  const load = useCallback(async () => {
    const r = await api('/api/admin/logs', 'GET')
    if (r.ok) setData(r.data)
  }, [])
  useEffect(() => { load() }, [load])

  if (!data) return <div className="admin-center"><Loader2 className="spin" /> Loading logs…</div>

  return (
    <div className="admin-stack">
      <section className="panel admin-panel">
        <div className="admin-panel-head">
          <h2><ScrollText size={16} /> Admin audit log</h2>
          <button className="admin-mini" onClick={load}><RefreshCw size={13} /> Refresh</button>
        </div>
        {data.logs?.length ? (
          <ul className="admin-feed">
            {data.logs.map((l: any) => (
              <li key={l.id}><span><b>{l.action}</b> — {l.adminId}</span><small>{ist(l.createdAt)}</small></li>
            ))}
          </ul>
        ) : <p className="admin-empty">No admin actions recorded.</p>}
      </section>

      <section className="panel admin-panel">
        <div className="admin-panel-head"><h2><Coins size={16} /> Recent transactions</h2></div>
        {data.transactions?.length ? (
          <div className="admin-table">
            {data.transactions.map((t: any) => (
              <div className="admin-trow" key={t.id}>
                <span className="tag">{t.type}</span>
                <span className="amt">{t.amount > 0 ? '+' : ''}{t.amount}</span>
                <span className="who">{t.anonymousName || '—'}</span>
                <span className="desc">{t.description}</span>
                <small>{ist(t.createdAt)}</small>
              </div>
            ))}
          </div>
        ) : <p className="admin-empty">No transactions yet.</p>}
      </section>
    </div>
  )
}
