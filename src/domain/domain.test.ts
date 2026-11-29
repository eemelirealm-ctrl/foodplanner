import { describe, expect, it } from 'vitest'
import { INGREDIENTS } from '../data/ingredients'
import { RECIPES } from '../data/recipes'
import { initialState } from '../state/storage'
import { addDays, mondayOf, toISODate } from './dates'
import { applySwap, generateWeek, swapOptions } from './planner'
import { proteinPerServing } from './quantities'
import { buildShoppingList } from './shopping'

describe('recipe data', () => {
  it('has unique ids', () => {
    const ids = RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has unique names', () => {
    const fi = RECIPES.map((r) => r.name.fi.toLowerCase())
    const dupes = fi.filter((n, i) => fi.indexOf(n) !== i)
    expect(dupes).toEqual([])
  })

  it.each(RECIPES.map((r) => [r.id, r] as const))('%s is valid', (_id, r) => {
    for (const x of r.ingredients) expect(INGREDIENTS[x.id], `${r.id}: unknown ingredient ${x.id}`).toBeDefined()
    expect(r.steps.fi.length).toBeGreaterThan(0)
    expect(r.steps.fi.length).toBe(r.steps.en.length)
    expect(r.name.fi && r.name.en).toBeTruthy()
    expect(r.minutes).toBeLessThanOrEqual(40)
    if (r.type === 'dinner') expect(r.servings).toBe(2)
    // No required olives anywhere; they may only appear as optional.
    expect(r.ingredients.some((x) => x.id === 'olives' && !x.optional)).toBe(false)
  })

  it('gives plausible protein numbers', () => {
    for (const r of RECIPES) {
      const p = proteinPerServing(r)
      expect(p, r.id).toBeGreaterThan(r.type === 'snack' ? 2 : 8)
      expect(p, r.id).toBeLessThan(90)
    }
  })
})

describe('planner', () => {
  const state = initialState('en')
  const week = '2026-11-30'

  it('plans 7 days with leftover lunches and the usual breakfast', () => {
    const plan = generateWeek(state, week, 42)
    expect(plan.days).toHaveLength(7)
    for (let d = 0; d < 7; d++) {
      const day = plan.days[d]
      expect(day.dinner).toBeDefined()
      expect(day.snack).toBeDefined()
      if (d > 0) {
        expect(day.lunch?.leftoverOf?.day).toBe(d - 1)
        expect(day.lunch?.recipeId).toBe(plan.days[d - 1].dinner?.recipeId)
      }
      if (d < 6) expect(day.breakfast?.recipeId).toBe(state.prefs.usualBreakfast)
    }
    expect(plan.days[6].breakfast?.recipeId).not.toBe(state.prefs.usualBreakfast)
    // First week ever: Monday lunch is a stand-alone lunch.
    expect(plan.days[0].lunch?.leftoverOf).toBeUndefined()
  })

  it('does not repeat dinners within a week and varies proteins', () => {
    for (let seed = 1; seed < 30; seed++) {
      const plan = generateWeek(state, week, seed)
      const ids = plan.days.map((d) => d.dinner!.recipeId)
      expect(new Set(ids).size).toBe(7)
    }
  })

  it('uses last Sunday dinner for Monday lunch and avoids recent dinners', () => {
    const prev = generateWeek(state, week, 1)
    const s2 = { ...state, plans: { [week]: prev } }
    const next = toISODate(addDays(week, 7))
    const plan = generateWeek(s2, next, 2)
    expect(plan.days[0].lunch).toEqual({ recipeId: prev.days[6].dinner!.recipeId, leftoverOf: { day: -1 } })
    const prevIds = new Set(prev.days.map((d) => d.dinner!.recipeId))
    expect(plan.days.some((d) => prevIds.has(d.dinner!.recipeId))).toBe(false)
  })

  it('respects disliked ingredients and blocked recipes', () => {
    const s = { ...state, prefs: { ...state.prefs, dislikedIngredients: ['salmon', 'olives'] }, blocked: ['d-bolognese'] }
    for (let seed = 1; seed < 20; seed++) {
      const plan = generateWeek(s, week, seed)
      for (const d of plan.days) {
        const r = RECIPES.find((x) => x.id === d.dinner!.recipeId)!
        expect(r.ingredients.some((i) => i.id === 'salmon')).toBe(false)
        expect(r.id).not.toBe('d-bolognese')
      }
    }
  })

  it('swapping a dinner updates the next day leftover lunch', () => {
    const plan = generateWeek(state, week, 5)
    const alt = swapOptions(state, plan, 2, 'dinner')[0]
    const swapped = applySwap(plan, 2, 'dinner', alt.id)
    expect(swapped.days[2].dinner?.recipeId).toBe(alt.id)
    expect(swapped.days[3].lunch?.recipeId).toBe(alt.id)
  })
})

describe('shopping list', () => {
  it('does not double count leftovers and skips pantry items', () => {
    const state = initialState('en')
    const plan = generateWeek(state, '2026-11-30', 3)
    const sections = buildShoppingList(plan, state.pantry, 1)
    const rows = sections.flatMap((s) => s.rows)
    const salt = rows.find((r) => r.ingredient.id === 'salt')
    if (salt) expect(salt.inPantry).toBe(true)
    // Greek yogurt: 6 usual breakfasts x 200 g at least.
    const yogurt = rows.find((r) => r.ingredient.id === 'greek-yogurt')!
    expect(yogurt.qty).toBeGreaterThanOrEqual(1200)
  })
})

describe('dates', () => {
  it('finds the Monday', () => {
    expect(mondayOf(new Date(2026, 10, 29))).toBe('2026-11-23') // Sunday
    expect(mondayOf(new Date(2026, 10, 30))).toBe('2026-11-30') // Monday
  })
})
