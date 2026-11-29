import { useMemo, useState } from 'react'
import { INGREDIENTS, SECTION_ORDER } from '../data/ingredients'
import { toggleIn, useStore } from '../state/store'

export function PantryView() {
  const { state, update, t } = useStore()
  const lang = state.prefs.lang
  const [q, setQ] = useState('')

  const grouped = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const all = Object.values(INGREDIENTS).filter((i) => !needle || i.name[lang].toLowerCase().includes(needle))
    return SECTION_ORDER.map((s) => ({
      section: s,
      items: all.filter((i) => i.section === s).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang)),
    })).filter((g) => g.items.length)
  }, [q, lang])

  return (
    <section>
      <h2>{t.pantryTitle}</h2>
      <p className="hint">{t.pantryHint}</p>
      <input className="search" type="search" placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
      {grouped.map((g) => (
        <div key={g.section} className="shop-section">
          <h3>{t.sections[g.section]}</h3>
          <div className="pantry-grid">
            {g.items.map((i) => {
              const on = state.pantry.includes(i.id)
              return (
                <label key={i.id} className={`pantry-item ${on ? 'on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => update((s) => ({ ...s, pantry: toggleIn(s.pantry, i.id) }))} />
                  {i.name[lang]}
                </label>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}
