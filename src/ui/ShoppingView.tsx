import { useMemo, useState } from 'react'
import { getRecipe } from '../data/recipes'
import { mondayOf } from '../domain/dates'
import { generateWeek } from '../domain/planner'
import { fmtBase } from '../domain/quantities'
import { buildShoppingTrips, shoppingListText, type ShoppingRow } from '../domain/shopping'
import { toggleIn, useStore } from '../state/store'
import { WeekNav } from './common'

/** Which trip to show first: the second one once its day is near. */
function defaultTrip(week: string, split: number, trips: number): number {
  if (trips < 2 || week !== mondayOf(new Date())) return 1
  const today = (new Date().getDay() + 6) % 7
  return today >= split - 1 ? 2 : 1
}

export function ShoppingView({ week, setWeek }: { week: string; setWeek: (w: string) => void }) {
  const { state, update, t } = useStore()
  const { prefs } = state
  const lang = prefs.lang
  const plan = state.plans[week]
  const [showPantry, setShowPantry] = useState(false)
  const [copied, setCopied] = useState(false)
  const [tripSel, setTripSel] = useState<{ week: string; trip: number } | null>(null)
  const checked = state.checked[week] ?? []

  const trips = useMemo(
    () => (plan ? buildShoppingTrips(plan, state.pantry, prefs) : []),
    [plan, state.pantry, prefs],
  )
  const activeTrip = tripSel?.week === week ? tripSel.trip : defaultTrip(week, prefs.secondTripStartDay, prefs.shoppingTrips)
  const trip = trips.find((x) => x.trip === activeTrip) ?? trips[0]

  const header = <WeekNav week={week} setWeek={setWeek} />

  if (!plan || !trip)
    return (
      <section>
        {header}
        <div className="empty">
          <p>{t.planThisWeekFirst}</p>
          <button className="btn primary" onClick={() => update((s) => ({ ...s, plans: { ...s.plans, [week]: generateWeek(s, week) } }))}>
            {t.generate}
          </button>
        </div>
      </section>
    )

  const key = (id: string) => `${trip.trip}:${id}`
  const amount = (r: ShoppingRow) => fmtBase(r.ingredient, r.qty, lang) + (r.packs && r.packs > 1 ? ` (${r.packs} ${t.packs})` : '')
  const range = (from: number, to: number) => (from === to ? t.daysShort[from] : `${t.daysShort[from]}–${t.daysShort[to]}`)
  const whenToBuy = (n: number) =>
    n === 1 ? t.tripBuyWeekend : `${t.tripBuyOn} ${t.daysOn[Math.max(0, prefs.secondTripStartDay - 1)]}`

  const copy = async () => {
    await navigator.clipboard.writeText(shoppingListText(trip.sections, lang, amount))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const toggle = (id: string) =>
    update((s) => ({ ...s, checked: { ...s.checked, [week]: toggleIn(s.checked[week] ?? [], key(id)) } }))

  const toNeed = trip.sections.reduce((n, s) => n + s.rows.filter((r) => !r.inPantry && !checked.includes(key(r.ingredient.id))).length, 0)

  return (
    <section>
      {header}
      {trips.length > 1 && (
        <div className="segmented wide" role="tablist">
          {trips.map((x) => (
            <button key={x.trip} role="tab" aria-selected={x.trip === trip.trip} className={x.trip === trip.trip ? 'on' : ''} onClick={() => setTripSel({ week, trip: x.trip })}>
              {t.trip} {x.trip} · {range(x.fromDay, x.toDay)}
            </button>
          ))}
        </div>
      )}
      <div className="toolbar">
        <div>
          <h2>
            {t.shoppingTitle} <span className="muted">({toNeed})</span>
          </h2>
          {trips.length > 1 && (
            <div className="hint">
              🛒 {whenToBuy(trip.trip)}
              {trip.trip === 1 && prefs.longLifeOnFirstTrip ? ` · ${t.tripLongLifeNote}` : ''}
            </div>
          )}
        </div>
        <button className="btn" onClick={copy}>
          {copied ? t.copied : t.copyList}
        </button>
      </div>
      <label className="check-line">
        <input type="checkbox" checked={showPantry} onChange={(e) => setShowPantry(e.target.checked)} /> {t.showPantryItems}
      </label>
      {trip.sections.length === 0 && <p className="empty">{t.tripEmpty}</p>}
      {trip.sections.map((s) => {
        const rows = s.rows.filter((r) => showPantry || !r.inPantry)
        if (!rows.length) return null
        return (
          <div key={s.section} className="shop-section">
            <h3>{t.sections[s.section]}</h3>
            <ul>
              {rows.map((r) => {
                const done = checked.includes(key(r.ingredient.id))
                return (
                  <li key={r.ingredient.id} className={`shop-row ${done ? 'done' : ''} ${r.inPantry ? 'pantry' : ''}`}>
                    <label>
                      <input type="checkbox" checked={done} onChange={() => toggle(r.ingredient.id)} />
                      <span className="shop-name">{r.ingredient.name[lang]}</span>
                      <span className="shop-qty">{r.inPantry ? t.inPantry : amount(r)}</span>
                    </label>
                    <div className="shop-used">
                      {r.usedIn
                        .map((id) => getRecipe(id)?.name[lang])
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
