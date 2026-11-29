import type { Recipe } from '../../domain/types'
import { breakfasts } from './breakfasts'
import { dinners } from './dinners'
import { lunches } from './lunches'
import { snacks } from './snacks'
import { dinnersChicken } from './dinnersChicken'
import { dinnersFish } from './dinnersFish'
import { dinnersMeat } from './dinnersMeat'
import { dinnersVeg } from './dinnersVeg'
import { extras } from './extras'

export const RECIPES: Recipe[] = [
  ...breakfasts,
  ...lunches,
  ...dinners,
  ...snacks,
  ...dinnersChicken,
  ...dinnersFish,
  ...dinnersMeat,
  ...dinnersVeg,
  ...extras,
]

const byId = new Map(RECIPES.map((r) => [r.id, r]))

export function getRecipe(id: string): Recipe | undefined {
  return byId.get(id)
}

export const DEFAULT_BREAKFAST = 'b-yogurt-berries-granola'
