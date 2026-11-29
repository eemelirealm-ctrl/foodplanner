import { INGREDIENTS } from '../data/ingredients'
import { RECIPES } from '../data/recipes'
import type { DayPlan, MealType, PlannedMeal, Recipe, UserState, WeekPlan } from './types'
import { addDays, toISODate } from './dates'

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

const nonStaple = (r: Recipe) => r.ingredients.filter((x) => !x.optional && !INGREDIENTS[x.id]?.staple).map((x) => x.id)

/** Recipes allowed by the user's hard constraints. */
export function eligible(type: MealType, state: Pick<UserState, 'prefs' | 'blocked'>): Recipe[] {
  const disliked = new Set(state.prefs.dislikedIngredients)
  const blocked = new Set(state.blocked)
  return RECIPES.filter(
    (r) =>
      r.type === type &&
      !blocked.has(r.id) &&
      r.minutes <= Math.max(state.prefs.maxMinutes, 15) &&
      !r.ingredients.some((x) => !x.optional && disliked.has(x.id)),
  )
}

/** Dinner ids used in the N weeks before `weekStart`. */
export function recentDinnerIds(state: UserState, weekStart: string, weeks: number): Set<string> {
  const ids = new Set<string>()
  for (let w = 1; w <= weeks; w++) {
    const plan = state.plans[toISODate(addDays(weekStart, -7 * w))]
    plan?.days.forEach((d) => d.dinner && ids.add(d.dinner.recipeId))
  }
  return ids
}

interface ScoreCtx {
  favourites: Set<string>
  pantry: Set<string>
  chosen: Recipe[]
  prev?: Recipe
  next?: Recipe
}

/** Soft preferences: variety, favourites, using what's at home, shared ingredients (less waste). */
export function scoreRecipe(r: Recipe, ctx: ScoreCtx): number {
  let s = 1
  if (ctx.favourites.has(r.id)) s *= 3
  const ings = nonStaple(r)
  s += 0.3 * ings.filter((id) => ctx.pantry.has(id)).length
  const chosenIngs = new Set(ctx.chosen.flatMap(nonStaple))
  s += 0.25 * ings.filter((id) => chosenIngs.has(id)).length
  if (r.protein) {
    if (ctx.prev?.protein === r.protein || ctx.next?.protein === r.protein) s *= 0.2
    const sameProtein = ctx.chosen.filter((c) => c.protein === r.protein).length
    if (sameProtein >= 2) s *= 0.15
  }
  if (r.cuisine && (ctx.prev?.cuisine === r.cuisine || ctx.next?.cuisine === r.cuisine)) s *= 0.5
  if (ctx.chosen.some((c) => c.id === r.id)) s *= 0.01
  return s
}

function weightedPick<T>(items: T[], weights: number[], rand: () => number): T {
  const total = weights.reduce((a, b) => a + b, 0)
  let x = rand() * total
  for (let i = 0; i < items.length; i++) {
    x -= weights[i]
    if (x <= 0) return items[i]
  }
  return items[items.length - 1]
}

function pickVaried(pool: Recipe[], used: Recipe[], rand: () => number, ctx: Omit<ScoreCtx, 'chosen'>): Recipe | undefined {
  if (!pool.length) return undefined
  const fresh = pool.filter((r) => !used.some((u) => u.id === r.id))
  const candidates = fresh.length ? fresh : pool
  return weightedPick(candidates, candidates.map((r) => scoreRecipe(r, { ...ctx, chosen: used })), rand)
}

/**
 * Days that get a non-usual breakfast: weekends first (Sun, Sat), then
 * weekdays in a shuffled order so the variety moves around week to week.
 */
export function varietyDays(count: number, rand: () => number): number[] {
  const weekdays = [0, 1, 2, 3, 4]
  for (let i = weekdays.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[weekdays[i], weekdays[j]] = [weekdays[j], weekdays[i]]
  }
  return [6, 5, ...weekdays].slice(0, Math.max(0, Math.min(7, count)))
}

function pickBreakfast(state: UserState, used: Recipe[], rand: () => number): Recipe | undefined {
  const pool = eligible('breakfast', state).filter((r) => r.id !== state.prefs.usualBreakfast)
  return pickVaried(pool, used, rand, { favourites: new Set(state.favourites), pantry: new Set(state.pantry) })
}

/**
 * Change how many days have a varied breakfast in an existing plan, keeping
 * everything else (dinners, lunches, snacks) as it is.
 */
export function rebalanceBreakfasts(state: UserState, plan: WeekPlan, count: number, seed?: number): WeekPlan {
  const usual = state.prefs.usualBreakfast
  if (!usual) return plan
  const rand = mulberry32(seed ?? hashString(plan.weekStart + Date.now()))
  const days = plan.days.map((d) => ({ ...d }))
  const isVaried = (d: number) => !!days[d].breakfast && days[d].breakfast!.recipeId !== usual
  const order = varietyDays(7, rand) // preference order for adding
  let current = order.filter(isVaried)
  // Too many: drop from the least preferred end (weekdays before weekends).
  while (current.length > count) {
    const d = current.pop()!
    days[d].breakfast = { recipeId: usual }
  }
  // Too few: add in preference order.
  const used = current.map((d) => RECIPES.find((r) => r.id === days[d].breakfast!.recipeId)!).filter(Boolean)
  for (const d of order) {
    if (current.length >= count) break
    if (isVaried(d)) continue
    const b = pickBreakfast(state, used, rand)
    if (!b) break
    used.push(b)
    days[d].breakfast = { recipeId: b.id }
    current = [...current, d]
  }
  return { ...plan, days }
}

export function generateWeek(state: UserState, weekStart: string, seed?: number): WeekPlan {
  const rand = mulberry32(seed ?? hashString(weekStart + Date.now()))
  const { prefs } = state
  const favourites = new Set(state.favourites)
  const pantry = new Set(state.pantry)
  const base = { favourites, pantry }

  // Dinners first: they drive lunches and most of the shopping.
  const allDinners = eligible('dinner', state)
  const recent = recentDinnerIds(state, weekStart, prefs.repeatGapWeeks)
  let dinnerPool = allDinners.filter((r) => !recent.has(r.id))
  if (dinnerPool.length < 7) dinnerPool = allDinners

  const dinners: Recipe[] = []
  for (let d = 0; d < 7; d++) {
    const pick = pickVaried(dinnerPool, dinners, rand, { ...base, prev: dinners[d - 1] })
    if (pick) dinners.push(pick)
  }

  const variedBreakfastDays = new Set(prefs.usualBreakfast ? varietyDays(prefs.breakfastVariety, rand) : [0, 1, 2, 3, 4, 5, 6])
  const lunches = eligible('lunch', state)
  const snacks = eligible('snack', state)
  const usedB: Recipe[] = []
  const usedS: Recipe[] = []

  // Monday lunch: last week's Sunday dinner if that week was planned.
  const prevWeek = state.plans[toISODate(addDays(weekStart, -7))]
  const prevSundayDinner = prevWeek?.days[6]?.dinner?.recipeId

  const days: DayPlan[] = []
  for (let d = 0; d < 7; d++) {
    const day: DayPlan = {}
    if (prefs.usualBreakfast && !variedBreakfastDays.has(d)) day.breakfast = { recipeId: prefs.usualBreakfast }
    else {
      const b = pickBreakfast(state, usedB, rand)
      if (b) {
        usedB.push(b)
        day.breakfast = { recipeId: b.id }
      }
    }

    if (d > 0 && dinners[d - 1]) day.lunch = { recipeId: dinners[d - 1].id, leftoverOf: { day: d - 1 } }
    else if (d === 0 && prevSundayDinner) day.lunch = { recipeId: prevSundayDinner, leftoverOf: { day: -1 } }
    else {
      const l = pickVaried(lunches, [], rand, base)
      if (l) day.lunch = { recipeId: l.id }
    }

    if (dinners[d]) day.dinner = { recipeId: dinners[d].id }

    if (prefs.includeSnack) {
      const s = pickVaried(snacks, usedS, rand, base)
      if (s) {
        usedS.push(s)
        day.snack = { recipeId: s.id }
      }
    }
    days.push(day)
  }

  return { weekStart, days, createdAt: new Date().toISOString() }
}

export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

/** Ranked alternatives for a slot, best first. */
export function swapOptions(state: UserState, plan: WeekPlan, day: number, slot: Slot, limit = 8): Recipe[] {
  const type: MealType = slot
  const current = plan.days[day][slot]?.recipeId
  const dinnersThisWeek = plan.days
    .map((d, i) => (i !== day && d.dinner ? RECIPES.find((r) => r.id === d.dinner!.recipeId) : undefined))
    .filter((r): r is Recipe => !!r)
  const getR = (id?: string) => (id ? RECIPES.find((r) => r.id === id) : undefined)
  const ctx: ScoreCtx = {
    favourites: new Set(state.favourites),
    pantry: new Set(state.pantry),
    chosen: slot === 'dinner' ? dinnersThisWeek : [],
    prev: slot === 'dinner' ? getR(plan.days[day - 1]?.dinner?.recipeId) : undefined,
    next: slot === 'dinner' ? getR(plan.days[day + 1]?.dinner?.recipeId) : undefined,
  }
  let pool = eligible(type, state)
  if (type === 'breakfast' && state.prefs.usualBreakfast) {
    const usual = RECIPES.find((r) => r.id === state.prefs.usualBreakfast)
    if (usual && !pool.includes(usual)) pool = [usual, ...pool]
  }
  return pool
    .filter((r) => r.id !== current)
    .map((r) => ({ r, s: scoreRecipe(r, ctx) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.r)
}

/** Replace a slot; swapping a dinner also updates the next day's leftover lunch. */
export function applySwap(plan: WeekPlan, day: number, slot: Slot, recipeId: string): WeekPlan {
  const days = plan.days.map((d) => ({ ...d }))
  const meal: PlannedMeal = { recipeId }
  days[day][slot] = meal
  if (slot === 'dinner' && day < 6 && days[day + 1].lunch?.leftoverOf?.day === day) {
    days[day + 1].lunch = { recipeId, leftoverOf: { day } }
  }
  return { ...plan, days }
}
