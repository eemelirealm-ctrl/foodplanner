import { getIngredient, SECTION_ORDER } from '../data/ingredients'
import { getRecipe } from '../data/recipes'
import { baseQty } from './quantities'
import type { Ingredient, Section, WeekPlan } from './types'

export interface ShoppingRow {
  ingredient: Ingredient
  /** Total amount in base units across the week. */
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

/**
 * Sum every ingredient needed for the week. Leftover lunches add nothing:
 * the dinner the day before already cooked enough for both.
 * `people` scales recipes relative to a 1-person household.
 */
export function buildShoppingList(plan: WeekPlan, pantry: string[], people: number): ShoppingSection[] {
  const totals = new Map<string, { qty: number; usedIn: Set<string> }>()
  const pantrySet = new Set(pantry)

  for (const day of plan.days) {
    for (const meal of [day.breakfast, day.lunch, day.dinner, day.snack]) {
      if (!meal || meal.leftoverOf) continue
      const recipe = getRecipe(meal.recipeId)
      if (!recipe) continue
      // Dinners are written for 2 portions (dinner + leftover lunch) for one
      // person; other meals for 1. Scale by household size.
      const scale = people
      for (const ri of recipe.ingredients) {
        if (ri.optional) continue
        const cur = totals.get(ri.id) ?? { qty: 0, usedIn: new Set<string>() }
        cur.qty += baseQty(ri) * scale
        cur.usedIn.add(recipe.id)
        totals.set(ri.id, cur)
      }
    }
  }

  const bySection = new Map<Section, ShoppingRow[]>()
  for (const [id, { qty, usedIn }] of totals) {
    const ingredient = getIngredient(id)
    const packs = ingredient.pack && !ingredient.staple ? Math.max(1, Math.ceil(qty / ingredient.pack - 0.05)) : undefined
    const row: ShoppingRow = { ingredient, qty, packs, usedIn: [...usedIn], inPantry: pantrySet.has(id) }
    const arr = bySection.get(ingredient.section) ?? []
    arr.push(row)
    bySection.set(ingredient.section, arr)
  }

  return SECTION_ORDER.filter((s) => bySection.has(s)).map((section) => ({
    section,
    rows: bySection.get(section)!.sort((a, b) => a.ingredient.name.fi.localeCompare(b.ingredient.name.fi, 'fi')),
  }))
}

/** Plain-text export for pasting into notes/messages. */
export function shoppingListText(sections: ShoppingSection[], lang: 'fi' | 'en', fmt: (r: ShoppingRow) => string): string {
  return sections
    .map((s) => s.rows.filter((r) => !r.inPantry).map((r) => `- ${r.ingredient.name[lang]} ${fmt(r)}`).join('\n'))
    .filter(Boolean)
    .join('\n')
}
