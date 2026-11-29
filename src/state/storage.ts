import { DEFAULT_BREAKFAST } from '../data/recipes'
import { INGREDIENTS } from '../data/ingredients'
import type { UserState } from '../domain/types'

/**
 * Persistence boundary. Today state lives on the device; a future
 * implementation can sync a household's state to a backend (e.g. Supabase)
 * without touching the UI or planner.
 */
export interface StateStorage {
  load(): Promise<UserState | null>
  save(state: UserState): Promise<void>
}

const KEY = 'meal-planner:state:v1'

export class LocalStateStorage implements StateStorage {
  async load(): Promise<UserState | null> {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? migrate(JSON.parse(raw)) : null
    } catch {
      return null
    }
  }
  async save(state: UserState): Promise<void> {
    localStorage.setItem(KEY, JSON.stringify(state))
  }
}

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)
}

export function initialState(lang: 'fi' | 'en' = 'fi'): UserState {
  const memberId = uid()
  return {
    version: 1,
    household: { id: uid(), name: 'Koti', members: [{ id: memberId, name: 'Minä' }] },
    prefs: {
      lang,
      people: 1,
      includeSnack: true,
      usualBreakfast: DEFAULT_BREAKFAST,
      breakfastVariety: 2,
      shoppingTrips: 2,
      secondTripStartDay: 3,
      longLifeOnFirstTrip: true,
      dislikedIngredients: ['olives'],
      maxMinutes: 40,
      repeatGapWeeks: 3,
    },
    favourites: [],
    blocked: [],
    pantry: Object.values(INGREDIENTS)
      .filter((i) => i.staple)
      .map((i) => i.id),
    plans: {},
    checked: {},
  }
}

/** Fill in fields added after a state was first saved. */
export function migrate(raw: Partial<UserState>): UserState {
  const base = initialState(raw.prefs?.lang)
  const oldPrefs = raw.prefs as (Partial<UserState['prefs']> & { varietyBreakfastDays?: number[] }) | undefined
  if (oldPrefs?.varietyBreakfastDays && oldPrefs.breakfastVariety === undefined) {
    oldPrefs.breakfastVariety = oldPrefs.varietyBreakfastDays.length
    delete oldPrefs.varietyBreakfastDays
  }
  return {
    ...base,
    ...raw,
    prefs: { ...base.prefs, ...raw.prefs },
    household: raw.household ?? base.household,
    version: 1,
  }
}
