import { useState } from 'react'
import { INGREDIENTS } from '../data/ingredients'
import { RECIPES } from '../data/recipes'
import type { Preferences } from '../domain/types'
import { initialState, migrate } from '../state/storage'
import { toggleIn, useStore } from '../state/store'

export function SettingsView() {
  const { state, update, replace, t } = useStore()
  const { prefs } = state
  const lang = prefs.lang
  const [dislikeQ, setDislikeQ] = useState('')
  const set = (p: Partial<Preferences>) => update((s) => ({ ...s, prefs: { ...s.prefs, ...p } }))

  const breakfasts = RECIPES.filter((r) => r.type === 'breakfast')
  const matches = dislikeQ.trim()
    ? Object.values(INGREDIENTS)
        .filter((i) => i.name[lang].toLowerCase().includes(dislikeQ.toLowerCase()) && !prefs.dislikedIngredients.includes(i.id))
        .slice(0, 6)
    : []

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `meal-planner-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importData = (file: File) =>
    file.text().then((txt) => {
      try {
        replace(migrate(JSON.parse(txt)))
      } catch {
        alert('Invalid file')
      }
    })

  return (
    <section className="settings">
      <h2>{t.settingsTitle}</h2>

      <div className="field">
        <span>{t.language}</span>
        <div className="chips">
          {(['fi', 'en'] as const).map((l) => (
            <button key={l} className={`chip ${lang === l ? 'on' : ''}`} onClick={() => set({ lang: l })}>
              {l === 'fi' ? 'Suomi' : 'English'}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>{t.people}</span>
        <input type="number" min={1} max={8} value={prefs.people} onChange={(e) => set({ people: Math.max(1, Number(e.target.value) || 1) })} />
      </label>

      <label className="field check-line">
        <input type="checkbox" checked={prefs.includeSnack} onChange={(e) => set({ includeSnack: e.target.checked })} />
        {t.includeSnack}
      </label>

      <label className="field">
        <span>{t.usualBreakfast}</span>
        <select value={prefs.usualBreakfast ?? ''} onChange={(e) => set({ usualBreakfast: e.target.value || null })}>
          <option value="">{t.noUsualBreakfast}</option>
          {breakfasts.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name[lang]}
            </option>
          ))}
        </select>
      </label>

      {prefs.usualBreakfast && (
        <div className="field">
          <span>{t.varietyDays}</span>
          <div className="chips">
            {t.daysShort.map((d, i) => (
              <button
                key={i}
                className={`chip ${prefs.varietyBreakfastDays.includes(i) ? 'on' : ''}`}
                onClick={() => set({ varietyBreakfastDays: prefs.varietyBreakfastDays.includes(i) ? prefs.varietyBreakfastDays.filter((x) => x !== i) : [...prefs.varietyBreakfastDays, i] })}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="field">
        <span>{t.dislikes}</span>
        <div className="chips">
          {prefs.dislikedIngredients.map((id) => (
            <button key={id} className="chip on" onClick={() => set({ dislikedIngredients: toggleIn(prefs.dislikedIngredients, id) })}>
              {INGREDIENTS[id]?.name[lang] ?? id} ✕
            </button>
          ))}
        </div>
        <input type="search" placeholder={t.addDislike} value={dislikeQ} onChange={(e) => setDislikeQ(e.target.value)} />
        {matches.length > 0 && (
          <div className="chips">
            {matches.map((i) => (
              <button
                key={i.id}
                className="chip"
                onClick={() => {
                  set({ dislikedIngredients: [...prefs.dislikedIngredients, i.id] })
                  setDislikeQ('')
                }}
              >
                + {i.name[lang]}
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="field">
        <span>{t.maxMinutes}</span>
        <input type="number" min={10} max={120} step={5} value={prefs.maxMinutes} onChange={(e) => set({ maxMinutes: Number(e.target.value) || 40 })} />
      </label>

      <label className="field">
        <span>{t.repeatGap}</span>
        <input type="number" min={0} max={12} value={prefs.repeatGapWeeks} onChange={(e) => set({ repeatGapWeeks: Math.max(0, Number(e.target.value) || 0) })} />
      </label>

      <div className="field">
        <span>{t.household}</span>
        <p className="hint">{t.householdHint}</p>
      </div>

      <div className="button-row">
        <button className="btn" onClick={exportData}>
          {t.exportData}
        </button>
        <label className="btn">
          {t.importData}
          <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </label>
        <button className="btn danger" onClick={() => confirm(t.resetConfirm) && replace(initialState(lang))}>
          {t.resetData}
        </button>
      </div>
    </section>
  )
}
