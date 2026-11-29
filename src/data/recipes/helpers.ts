import type { Localized, RecipeIngredient, RecipeUnit } from '../../domain/types'

/** Compact ingredient line: ing('onion', 1, 'pcs'). */
export function ing(id: string, qty: number, unit: RecipeUnit, extra: { note?: Localized; optional?: boolean } = {}): RecipeIngredient {
  return { id, qty, unit, ...extra }
}

export const opt = { optional: true }
