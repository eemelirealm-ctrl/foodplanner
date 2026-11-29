import { useMemo, useState } from 'react'
import { getRecipe } from '../data/recipes'
import { fmtBase } from '../domain/quantities'
import { buildShoppingList, shoppingListText, type ShoppingRow } from '../domain/shopping'
import { toggleIn, useStore } from '../state/store'

export function ShoppingView({ week }: { week: string }) {
  const { state, update, t } = useStore()
  const lang = state.prefs.lang
  const plan = state.plans[week]
  const [showPantry, setShowPantry] = useState(false)
  const [copied, setCopied] = useState(false)
  const checked = state.checked[week] ?? []

  const sections = useMemo(
    () => (plan ? buildShoppingList(plan, state.pantry, state.prefs.people) : []),
    [plan, state.pantry, state.prefs.people],
  )

  if (!plan) return <p className="empty">{t.shoppingEmpty}</p>

  const amount = (r: ShoppingRow) =>
    fmtBase(r.ingredient, r.qty, lang) + (r.packs && r.packs > 1 ? ` (${r.packs} ${t.packs})` : '')

  const copy = async () => {
    await navigator.clipboard.writeText(shoppingListText(sections, lang, amount))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const toggle = (id: string) => update((s) => ({ ...s, checked: { ...s.checked, [week]: toggleIn(s.checked[week] ?? [], id) } }))

  const toNeed = sections.reduce((n, s) => n + s.rows.filter((r) => !r.inPantry && !checked.includes(r.ingredient.id)).length, 0)

  return (
    <section>
      <div className="toolbar">
        <h2>
          {t.shoppingTitle} <span className="muted">({toNeed})</span>
        </h2>
        <button className="btn" onClick={copy}>
          {copied ? t.copied : t.copyList}
        </button>
      </div>
      <label className="check-line">
        <input type="checkbox" checked={showPantry} onChange={(e) => setShowPantry(e.target.checked)} /> {t.showPantryItems}
      </label>
      {sections.map((s) => {
        const rows = s.rows.filter((r) => showPantry || !r.inPantry)
        if (!rows.length) return null
        return (
          <div key={s.section} className="shop-section">
            <h3>{t.sections[s.section]}</h3>
            <ul>
              {rows.map((r) => {
                const done = checked.includes(r.ingredient.id)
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
