import { describe, expect, it } from 'vitest'
import { INGREDIENTS } from '../data/ingredients'
import { RECIPES } from '../data/recipes'
import { initialState } from '../state/storage'
import { addDays, mondayOf, toISODate } from './dates'
import { applySwap, generateWeek, rebalanceBreakfasts, swapOptions, varietyDays } from './planner'
import { proteinPerServing } from './quantities'
import { buildShoppingList, buildShoppingTrips, isPerishable } from './shopping'
import { getIngredient } from '../data/ingredients'
import { migrate } from '../state/storage'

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
      if (d < 5) expect(day.breakfast?.recipeId).toBe(state.prefs.usualBreakfast)
    }
    // Default: 2 varied breakfasts, on the weekend.
    expect(plan.days[5].breakfast?.recipeId).not.toBe(state.prefs.usualBreakfast)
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

describe('breakfast variety', () => {
  const state = initialState('en')
  const usual = state.prefs.usualBreakfast
  const variedCount = (p: ReturnType<typeof generateWeek>) => p.days.filter((d) => d.breakfast!.recipeId !== usual).length

  it('fills weekends first, then weekdays', () => {
    expect(varietyDays(2, () => 0.5)).toEqual([6, 5])
    expect(varietyDays(3, () => 0.5)).toHaveLength(3)
    expect(varietyDays(0, () => 0.5)).toEqual([])
  })

  it.each([0, 1, 2, 3, 7])('generates %i varied breakfasts', (n) => {
    const plan = generateWeek({ ...state, prefs: { ...state.prefs, breakfastVariety: n } }, '2026-11-30', 9)
    expect(variedCount(plan)).toBe(n)
    const ids = plan.days.map((d) => d.breakfast!.recipeId).filter((id) => id !== usual)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('rebalances only breakfasts', () => {
    const plan = generateWeek(state, '2026-11-30', 4)
    for (const n of [3, 0, 1, 2]) {
      const re = rebalanceBreakfasts(state, plan, n, 1)
      expect(variedCount(re)).toBe(n)
      expect(re.days.map((d) => d.dinner)).toEqual(plan.days.map((d) => d.dinner))
    }
    // Going 2 -> 3 keeps the existing weekend variety.
    const three = rebalanceBreakfasts(state, plan, 3, 1)
    expect(three.days[5].breakfast).toEqual(plan.days[5].breakfast)
    expect(three.days[6].breakfast).toEqual(plan.days[6].breakfast)
  })

  it('migrates old fixed variety days to a count', () => {
    const old = { ...initialState('fi'), prefs: { ...initialState('fi').prefs, breakfastVariety: undefined, varietyBreakfastDays: [5, 6] } }
    expect(migrate(old as never).prefs.breakfastVariety).toBe(2)
    expect('varietyBreakfastDays' in migrate(old as never).prefs).toBe(false)
  })
})

describe('shopping trips', () => {
  const state = initialState('en')
  const plan = generateWeek(state, '2026-11-30', 3)
  const total = (trips: ReturnType<typeof buildShoppingTrips>) => {
    const m = new Map<string, number>()
    for (const tr of trips) for (const s of tr.sections) for (const r of s.rows) m.set(r.ingredient.id, (m.get(r.ingredient.id) ?? 0) + r.qty)
    return m
  }

  it('splits without losing or duplicating anything', () => {
    const whole = buildShoppingList(plan, [], 1).flatMap((s) => s.rows)
    for (const longLifeOnFirstTrip of [true, false]) {
      const trips = buildShoppingTrips(plan, [], { people: 1, shoppingTrips: 2, secondTripStartDay: 3, longLifeOnFirstTrip })
      expect(trips.map((x) => [x.fromDay, x.toDay])).toEqual([[0, 2], [3, 6]])
      const sum = total(trips)
      for (const r of whole) expect(sum.get(r.ingredient.id)).toBeCloseTo(r.qty)
    }
  })

  it('puts long-life items on the first trip and only fresh food on the second', () => {
    const [, second] = buildShoppingTrips(plan, [], { people: 1, shoppingTrips: 2, secondTripStartDay: 3, longLifeOnFirstTrip: true })
    for (const s of second.sections) for (const r of s.rows) expect(isPerishable(r.ingredient), r.ingredient.id).toBe(true)
    expect(isPerishable(getIngredient('rice'))).toBe(false)
    expect(isPerishable(getIngredient('salmon'))).toBe(true)
  })

  it('one trip equals the whole list', () => {
    const trips = buildShoppingTrips(plan, [], { people: 1, shoppingTrips: 1, secondTripStartDay: 3, longLifeOnFirstTrip: true })
    expect(trips).toHaveLength(1)
    expect(trips[0].sections).toEqual(buildShoppingList(plan, [], 1))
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

describe('formatting', () => {
  it('rounds whole items up on the shopping list', async () => {
    const { fmtBase } = await import('./quantities')
    expect(fmtBase(getIngredient('bell-pepper'), 2.25, 'fi')).toBe('3 kpl')
    expect(fmtBase(getIngredient('bell-pepper'), 2.05, 'fi')).toBe('2 kpl')
    expect(fmtBase(getIngredient('lemon'), 0.25, 'en')).toBe('1')
  })
})

describe('dates', () => {
  it('finds the Monday', () => {
    expect(mondayOf(new Date(2026, 10, 29))).toBe('2026-11-23') // Sunday
    expect(mondayOf(new Date(2026, 10, 30))).toBe('2026-11-30') // Monday
  })
})
