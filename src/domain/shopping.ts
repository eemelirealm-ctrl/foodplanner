import { getIngredient, SECTION_ORDER } from '../data/ingredients'
import { getRecipe } from '../data/recipes'
import { baseQty } from './quantities'
import type { Ingredient, Preferences, Section, WeekPlan } from './types'

export interface ShoppingRow {
  ingredient: Ingredient
  /** Total amount in base units. */
  qty: number
  /** Suggested number of retail packs, when pack size is known. */
  packs?: number
  /** Recipe ids that use it. */
  usedIn: string[]
  inPantry: boolean
}

export interface ShoppingSection {
  section: Section
  rows: ShoppingRow[]
}

export interface ShoppingTrip {
  /** 1-based trip number. */
  trip: number
  /** Inclusive day range (0=Mon) whose fresh food this trip covers. */
  fromDay: number
  toDay: number
  sections: ShoppingSection[]
}

/** Sections that spoil within days; everything else keeps for the week. */
const PERISHABLE: ReadonlySet<Section> = new Set(['produce', 'meat', 'fish', 'dairy', 'bread', 'other'])

export function isPerishable(ing: Ingredient): boolean {
  return PERISHABLE.has(ing.section)
}

/** One ingredient use on a given day. */
interface Use {
  day: number
  id: string
  qty: number
  recipeId: string
}

/**
 * Every ingredient used, per day. Leftover lunches add nothing: the dinner
 * the day before already cooked enough for both. `people` scales recipes.
 */
function weekUses(plan: WeekPlan, people: number): Use[] {
  const uses: Use[] = []
  plan.days.forEach((day, d) => {
    for (const meal of [day.breakfast, day.lunch, day.dinner, day.snack]) {
      if (!meal || meal.leftoverOf) continue
      const recipe = getRecipe(meal.recipeId)
      if (!recipe) continue
      for (const ri of recipe.ingredients) {
        if (ri.optional) continue
        uses.push({ day: d, id: ri.id, qty: baseQty(ri) * people, recipeId: recipe.id })
      }
    }
  })
  return uses
}

function group(uses: Use[], pantry: Set<string>): ShoppingSection[] {
  const totals = new Map<string, { qty: number; usedIn: Set<string> }>()
  for (const u of uses) {
    const cur = totals.get(u.id) ?? { qty: 0, usedIn: new Set<string>() }
    cur.qty += u.qty
    cur.usedIn.add(u.recipeId)
    totals.set(u.id, cur)
  }
  const bySection = new Map<Section, ShoppingRow[]>()
  for (const [id, { qty, usedIn }] of totals) {
    const ingredient = getIngredient(id)
    const packs = ingredient.pack && !ingredient.staple ? Math.max(1, Math.ceil(qty / ingredient.pack - 0.05)) : undefined
    const row: ShoppingRow = { ingredient, qty, packs, usedIn: [...usedIn], inPantry: pantry.has(id) }
    const arr = bySection.get(ingredient.section) ?? []
    arr.push(row)
    bySection.set(ingredient.section, arr)
  }
  return SECTION_ORDER.filter((s) => bySection.has(s)).map((section) => ({
    section,
    rows: bySection.get(section)!.sort((a, b) => a.ingredient.name.fi.localeCompare(b.ingredient.name.fi, 'fi')),
  }))
}

/** The whole week's list in one go. */
export function buildShoppingList(plan: WeekPlan, pantry: string[], people: number): ShoppingSection[] {
  return group(weekUses(plan, people), new Set(pantry))
}

/**
 * Split the week into shopping trips. Trip 1 (e.g. on the weekend) covers
 * fresh food for the first days plus, optionally, every long-life item for
 * the whole week. Trip 2 covers fresh food from `secondTripStartDay` on.
 */
export function buildShoppingTrips(
  plan: WeekPlan,
  pantry: string[],
  prefs: Pick<Preferences, 'people' | 'shoppingTrips' | 'secondTripStartDay' | 'longLifeOnFirstTrip'>,
): ShoppingTrip[] {
  const uses = weekUses(plan, prefs.people)
  const pantrySet = new Set(pantry)
  const split = Math.min(6, Math.max(1, prefs.secondTripStartDay))
  if (prefs.shoppingTrips === 1) return [{ trip: 1, fromDay: 0, toDay: 6, sections: group(uses, pantrySet) }]

  const onFirst = (u: Use) => u.day < split || (prefs.longLifeOnFirstTrip && !isPerishable(getIngredient(u.id)))
  return [
    { trip: 1, fromDay: 0, toDay: split - 1, sections: group(uses.filter(onFirst), pantrySet) },
    { trip: 2, fromDay: split, toDay: 6, sections: group(uses.filter((u) => !onFirst(u)), pantrySet) },
  ]
}

/** Plain-text export for pasting into notes/messages. */
export function shoppingListText(sections: ShoppingSection[], lang: 'fi' | 'en', fmt: (r: ShoppingRow) => string): string {
  return sections
    .map((s) => s.rows.filter((r) => !r.inPantry).map((r) => `- ${r.ingredient.name[lang]} ${fmt(r)}`).join('\n'))
    .filter(Boolean)
    .join('\n')
}
