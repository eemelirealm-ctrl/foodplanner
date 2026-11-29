import { useMemo, useState } from 'react'
import { getIngredient } from '../data/ingredients'
import { RECIPES } from '../data/recipes'
import type { MealType } from '../domain/types'
import { useStore } from '../state/store'
import { FavButton, RecipeDetail, RecipeRow } from './common'

const TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

export function RecipesView() {
  const { state, t } = useStore()
  const lang = state.prefs.lang
  const [type, setType] = useState<MealType | 'all'>('all')
  const [favOnly, setFavOnly] = useState(false)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return RECIPES.filter(
      (r) =>
        (type === 'all' || r.type === type) &&
        (!favOnly || state.favourites.includes(r.id)) &&
        (!needle ||
          r.name[lang].toLowerCase().includes(needle) ||
          r.ingredients.some((x) => getIngredient(x.id).name[lang].toLowerCase().includes(needle))),
    ).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
  }, [type, favOnly, q, lang, state.favourites])

  return (
    <section>
      <input className="search" type="search" placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips">
        <button className={`chip ${type === 'all' ? 'on' : ''}`} onClick={() => setType('all')}>
          {t.allTypes}
        </button>
        {TYPES.map((x) => (
          <button key={x} className={`chip ${type === x ? 'on' : ''}`} onClick={() => setType(x)}>
            {t.slots[x]}
          </button>
        ))}
        <button className={`chip ${favOnly ? 'on' : ''}`} onClick={() => setFavOnly(!favOnly)}>
          ♥ {t.favouritesOnly}
        </button>
      </div>
      <div className="list">
        {list.map((r) => (
          <RecipeRow
            key={r.id}
            recipe={r}
            onOpen={() => setOpen(r.id)}
            right={
              <div className="row-actions">
                {state.blocked.includes(r.id) && <span title={t.block}>🚫</span>}
                <FavButton id={r.id} />
              </div>
            }
          />
        ))}
      </div>
      {open && <RecipeDetail id={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
