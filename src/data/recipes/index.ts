import type { Recipe } from '../../domain/types'
import { breakfasts } from './breakfasts'
import { dinners } from './dinners'
import { lunches } from './lunches'
import { snacks } from './snacks'

export const RECIPES: Recipe[] = [...breakfasts, ...lunches, ...dinners, ...snacks]

const byId = new Map(RECIPES.map((r) => [r.id, r]))

export function getRecipe(id: string): Recipe | undefined {
  return byId.get(id)
}

export const DEFAULT_BREAKFAST = 'b-yogurt-berries-granola'
