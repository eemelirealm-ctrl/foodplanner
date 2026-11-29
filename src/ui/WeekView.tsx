import { useMemo, useState } from 'react'
import { getRecipe } from '../data/recipes'
import { addDays, toISODate } from '../domain/dates'
import { applySwap, generateWeek, rebalanceBreakfasts, swapOptions, type Slot } from '../domain/planner'
import { proteinPerServing } from '../domain/quantities'
import type { WeekPlan } from '../domain/types'
import { useStore } from '../state/store'
import { FavButton, RecipeDetail, RecipeRow, Sheet, useFmtDate, WeekNav } from './common'

const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner', 'snack']

export function WeekView({ week, setWeek }: { week: string; setWeek: (w: string) => void }) {
  const { state, update, t } = useStore()
  const plan = state.plans[week]
  const [open, setOpen] = useState<string | null>(null)
  const [swapping, setSwapping] = useState<{ day: number; slot: Slot } | null>(null)
  const today = toISODate(new Date())

  const savePlan = (p: WeekPlan) => update((s) => ({ ...s, plans: { ...s.plans, [p.weekStart]: p } }))

  const generate = () => {
    if (plan && !confirm(t.regenerateConfirm)) return
    savePlan(generateWeek(state, week))
    update((s) => ({ ...s, checked: { ...s.checked, [week]: [] } }))
  }

  const avgProtein = useMemo(() => {
    if (!plan) return 0
    let total = 0
    for (const d of plan.days)
      for (const slot of SLOTS) {
        const r = d[slot] && getRecipe(d[slot]!.recipeId)
        if (r && (slot !== 'snack' || state.prefs.includeSnack)) total += proteinPerServing(r)
      }
    return total / 7
  }, [plan, state.prefs.includeSnack])

  const fmtDate = useFmtDate()

  const setVariety = (n: number) => {
    update((s) => {
      const next = { ...s, prefs: { ...s.prefs, breakfastVariety: n } }
      const p = next.plans[week]
      return p ? { ...next, plans: { ...next.plans, [week]: rebalanceBreakfasts(next, p, n) } } : next
    })
  }

  return (
    <section>
      <WeekNav week={week} setWeek={setWeek} />

      {!plan ? (
        <div className="empty">
          <p>{t.noPlan}</p>
          <button className="btn primary" onClick={generate}>
            {t.generate}
          </button>
        </div>
      ) : (
        <>
          <div className="summary">
            {t.weekProtein}: <strong>~{Math.round(avgProtein)}</strong> {t.perDay}
          </div>
          {state.prefs.usualBreakfast && (
            <div className="variety-row" title={t.breakfastVarietyHint}>
              <span>🥣 {t.breakfastVariety}</span>
              <div className="segmented" role="group" aria-label={t.breakfastVariety}>
                {[0, 1, 2, 3].map((n) => (
                  <button key={n} className={state.prefs.breakfastVariety === n ? 'on' : ''} aria-pressed={state.prefs.breakfastVariety === n} onClick={() => setVariety(n)}>
                    {n}
                  </button>
                ))}
              </div>
              <span className="muted small">{t.perWeekShort}</span>
            </div>
          )}
          {plan.days.map((day, d) => {
            const date = toISODate(addDays(week, d))
            return (
              <article key={d} className={`day-card ${date === today ? 'today' : ''}`}>
                <h3>
                  {t.days[d]} <span className="muted">{fmtDate(addDays(week, d))}</span>
                </h3>
                {SLOTS.map((slot) => {
                  const meal = day[slot]
                  if (!meal) return null
                  const r = getRecipe(meal.recipeId)
                  if (!r) return null
                  return (
                    <div key={slot} className={`slot slot-${slot}`}>
                      <div className="slot-label">{t.slots[slot]}</div>
                      <RecipeRow
                        recipe={r}
                        onOpen={() => setOpen(r.id)}
                        right={
                          <div className="row-actions">
                            <FavButton id={r.id} />
                            <button
                              className="icon-btn"
                              title={t.swap}
                              aria-label={`${t.swap}: ${t.slots[slot]}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                setSwapping({ day: d, slot })
                              }}
                            >
                              ⇄
                            </button>
                          </div>
                        }
                      />
                      {meal.leftoverOf && (
                        <div className="tag">🍱 {meal.leftoverOf.day === -1 ? t.leftoversPrevWeek : t.leftovers}</div>
                      )}
                      {slot === 'dinner' && d < 6 && plan.days[d + 1].lunch?.leftoverOf?.day === d && (
                        <div className="tag">×2 · {t.makesLunch}</div>
                      )}
                    </div>
                  )
                })}
              </article>
            )
          })}
          <button className="btn ghost wide" onClick={generate}>
            ↻ {t.regenerate}
          </button>
        </>
      )}

      {open && <RecipeDetail id={open} onClose={() => setOpen(null)} />}
      {swapping && plan && (
        <Sheet title={`${t.swapTitle} – ${t.days[swapping.day]}, ${t.slots[swapping.slot].toLowerCase()}`} onClose={() => setSwapping(null)}>
          <div className="list">
            {swapOptions(state, plan, swapping.day, swapping.slot, 10).map((r) => (
              <RecipeRow
                key={r.id}
                recipe={r}
                onOpen={() => {
                  savePlan(applySwap(plan, swapping.day, swapping.slot, r.id))
                  setSwapping(null)
                }}
                right={state.favourites.includes(r.id) ? <span className="fav on">♥</span> : undefined}
              />
            ))}
          </div>
        </Sheet>
      )}
    </section>
  )
}
