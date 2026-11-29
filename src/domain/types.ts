// Core domain types. Kept free of UI/storage concerns so the same model can
// later be served from a shared backend (family/household sharing).

export type Lang = 'fi' | 'en'
export type Localized = { fi: string; en: string }
export type LocalizedList = { fi: string[]; en: string[] }

/** Store aisle / section used to group the shopping list. */
export type Section =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'fish'
  | 'bread'
  | 'dry'
  | 'canned'
  | 'frozen'
  | 'spices'
  | 'oils'
  | 'asian'
  | 'other'

export type BaseUnit = 'g' | 'ml' | 'pcs'
export type RecipeUnit = 'g' | 'kg' | 'ml' | 'dl' | 'l' | 'tbsp' | 'tsp' | 'pcs' | 'pinch'

export interface Ingredient {
  id: string
  name: Localized
  section: Section
  /** Unit used for shopping totals and nutrition. */
  base: BaseUnit
  /** Approximate protein per 100 g / 100 ml, or per piece when base is 'pcs'. */
  protein: number
  /** Grams per ml, for converting spoon/dl measures of solids. Default 1. */
  density?: number
  /** Typical retail pack size in base units, used to suggest pack counts. */
  pack?: number
  /** Items most kitchens always have (salt, oil, spices). Pre-ticked in pantry. */
  staple?: boolean
}

export interface RecipeIngredient {
  id: string
  qty: number
  unit: RecipeUnit
  /** Optional preparation note, e.g. "diced". */
  note?: Localized
  optional?: boolean
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type MainProtein =
  | 'chicken'
  | 'beef'
  | 'pork'
  | 'fish'
  | 'seafood'
  | 'egg'
  | 'dairy'
  | 'legume'
  | 'tofu'
  | 'mixed'

export interface Recipe {
  id: string
  type: MealType
  name: Localized
  /** Total active + passive minutes. */
  minutes: number
  /** Portions the listed quantities make. Dinners make 2 = dinner + next-day lunch. */
  servings: number
  ingredients: RecipeIngredient[]
  steps: LocalizedList
  protein?: MainProtein
  cuisine?: string
  /** Cooking methods used, e.g. oven, stovetop, no-cook. */
  methods?: string[]
  tags?: string[]
  /** Link to an external recipe this is based on / similar to (e.g. Valio). */
  link?: { url: string; label: string }
}

/** One planned slot in a week. */
export interface PlannedMeal {
  recipeId: string
  /** Lunch made from the previous day's dinner leftovers. */
  leftoverOf?: { day: number }
}

export interface DayPlan {
  breakfast?: PlannedMeal
  lunch?: PlannedMeal
  dinner?: PlannedMeal
  snack?: PlannedMeal
}

export interface WeekPlan {
  /** ISO date (YYYY-MM-DD) of the Monday the week starts on. */
  weekStart: string
  days: DayPlan[] // 7 entries, Monday..Sunday
  createdAt: string
}

export interface Preferences {
  lang: Lang
  /** People eating; scales quantities. */
  people: number
  includeSnack: boolean
  /** Fixed breakfast eaten most days, or null for variety. */
  usualBreakfast: string | null
  /** How many days per week get a different breakfast (weekends first). */
  breakfastVariety: number
  /** Split the week's shopping into two trips. */
  shoppingTrips: 1 | 2
  /** First day (0=Mon) covered by the second trip, e.g. 3 = Thursday. */
  secondTripStartDay: number
  /** Buy long-life items (dry, canned, frozen, spices) for the whole week on the first trip. */
  longLifeOnFirstTrip: boolean
  /** Ingredient ids never to plan. */
  dislikedIngredients: string[]
  maxMinutes: number
  /** Weeks before the same dinner may reappear. */
  repeatGapWeeks: number
}

export interface UserState {
  version: 1
  /** Household container; today a single member, later shared. */
  household: { id: string; name: string; members: { id: string; name: string }[] }
  prefs: Preferences
  favourites: string[]
  blocked: string[]
  /** Ingredient ids currently at home. */
  pantry: string[]
  /** Saved plans keyed by weekStart. */
  plans: Record<string, WeekPlan>
  /** Checked shopping list rows per week: weekStart -> ingredient ids. */
  checked: Record<string, string[]>
}
