import { getIngredient } from '../data/ingredients'
import type { Ingredient, Lang, Recipe, RecipeIngredient, RecipeUnit } from './types'

const ML_PER: Partial<Record<RecipeUnit, number>> = { ml: 1, dl: 100, l: 1000, tbsp: 15, tsp: 5, pinch: 0.3 }
const G_PER: Partial<Record<RecipeUnit, number>> = { g: 1, kg: 1000 }

/** Convert a recipe quantity to the ingredient's base unit. */
export function toBase(ing: Ingredient, qty: number, unit: RecipeUnit): number {
  const density = ing.density ?? 1
  if (ing.base === 'pcs') {
    if (unit === 'pcs') return qty
    // Spoon measures of a piece-based item (rare): treat as fraction of one.
    return qty
  }
  if (unit === 'pcs') return qty // recipe author mismatch; keep as-is
  if (ing.base === 'g') {
    if (G_PER[unit]) return qty * G_PER[unit]!
    return qty * (ML_PER[unit] ?? 1) * density
  }
  // base ml
  if (ML_PER[unit]) return qty * ML_PER[unit]!
  return (qty * (G_PER[unit] ?? 1)) / density
}

export function baseQty(ri: RecipeIngredient): number {
  return toBase(getIngredient(ri.id), ri.qty, ri.unit)
}

/** Approximate protein (g) per serving. */
export function proteinPerServing(recipe: Recipe): number {
  let total = 0
  for (const ri of recipe.ingredients) {
    if (ri.optional) continue
    const ing = getIngredient(ri.id)
    const q = baseQty(ri)
    total += ing.base === 'pcs' ? q * ing.protein : (q / 100) * ing.protein
  }
  return total / recipe.servings
}

const UNIT_LABEL: Record<Lang, Record<RecipeUnit, string>> = {
  fi: { g: 'g', kg: 'kg', ml: 'ml', dl: 'dl', l: 'l', tbsp: 'rkl', tsp: 'tl', pcs: 'kpl', pinch: 'ripaus' },
  en: { g: 'g', kg: 'kg', ml: 'ml', dl: 'dl', l: 'l', tbsp: 'tbsp', tsp: 'tsp', pcs: '', pinch: 'pinch' },
}

export function fmtNumber(n: number): string {
  if (n >= 100) return String(Math.round(n / 5) * 5)
  if (n >= 10) return String(Math.round(n))
  const r = Math.round(n * 4) / 4
  const whole = Math.floor(r)
  const frac = r - whole
  const fracStr = frac === 0.25 ? '¼' : frac === 0.5 ? '½' : frac === 0.75 ? '¾' : ''
  if (whole === 0 && fracStr) return fracStr
  return `${whole}${fracStr}`
}

export function fmtQty(qty: number, unit: RecipeUnit, lang: Lang): string {
  const label = UNIT_LABEL[lang][unit]
  return label ? `${fmtNumber(qty)} ${label}` : fmtNumber(qty)
}

/** Format a base-unit amount for the shopping list. */
export function fmtBase(ing: Ingredient, qty: number, lang: Lang): string {
  if (ing.base === 'pcs') {
    // You can't buy a quarter of a pepper: round whole items up.
    const n = Math.max(1, Math.ceil(qty - 0.1))
    return lang === 'fi' ? `${n} kpl` : String(n)
  }
  if (ing.base === 'g') return qty >= 1000 ? `${fmtNumber(qty / 1000)} kg` : `${fmtNumber(qty)} g`
  if (qty >= 1000) return `${fmtNumber(qty / 1000)} l`
  if (qty >= 100) return `${fmtNumber(qty / 100)} dl`
  return `${fmtNumber(qty)} ml`
}
