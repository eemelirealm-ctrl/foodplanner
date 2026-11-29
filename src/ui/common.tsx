import { useEffect, type ReactNode } from 'react'
import { getIngredient } from '../data/ingredients'
import { addDays, fromISODate, mondayOf, toISODate } from '../domain/dates'
import { getRecipe } from '../data/recipes'
import { fmtQty, proteinPerServing } from '../domain/quantities'
import type { Recipe } from '../domain/types'
import { toggleIn, useStore } from '../state/store'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="close">
            ✕
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function ProteinBadge({ recipe }: { recipe: Recipe }) {
  const { t } = useStore()
  return (
    <span className="badge" title={t.proteinNote}>
      ~{Math.round(proteinPerServing(recipe))} g {t.proteinShort}
    </span>
  )
}

export function FavButton({ id }: { id: string }) {
  const { state, update, t } = useStore()
  const on = state.favourites.includes(id)
  return (
    <button
      className={`icon-btn fav ${on ? 'on' : ''}`}
      aria-pressed={on}
      aria-label={t.favourite}
      title={t.favourite}
      onClick={(e) => {
        e.stopPropagation()
        update((s) => ({ ...s, favourites: toggleIn(s.favourites, id) }))
      }}
    >
      {on ? '♥' : '♡'}
    </button>
  )
}

export function RecipeDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, update, t } = useStore()
  const recipe = getRecipe(id)
  if (!recipe) return null
  const lang = state.prefs.lang
  const scale = state.prefs.people
  const blocked = state.blocked.includes(id)
  return (
    <Sheet title={recipe.name[lang]} onClose={onClose}>
      <div className="meta-row">
        <span className="badge">⏱ {recipe.minutes} {t.minutes}</span>
        <ProteinBadge recipe={recipe} />
        <span className="badge">
          {recipe.servings * scale} {t.servings}
        </span>
        <FavButton id={id} />
      </div>
      {recipe.type === 'dinner' && <p className="hint">🍱 {t.makesLunch}</p>}
      <h3>{t.ingredients}</h3>
      <ul className="ing-list">
        {recipe.ingredients.map((x, i) => {
          const ing = getIngredient(x.id)
          return (
            <li key={i} className={x.optional ? 'muted' : ''}>
              <span className="qty">{fmtQty(x.qty * scale, x.unit, lang)}</span> {ing.name[lang]}
              {x.note ? `, ${x.note[lang]}` : ''}
              {x.optional ? ` (${t.optional})` : ''}
            </li>
          )
        })}
      </ul>
      <h3>{t.steps}</h3>
      <ol className="steps">
        {recipe.steps[lang].map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
      {recipe.link && (
        <p>
          {t.link}:{' '}
          <a href={recipe.link.url} target="_blank" rel="noreferrer">
            {recipe.link.label}
          </a>
        </p>
      )}
      <p className="hint">{t.proteinNote}</p>
      <button className="btn ghost" onClick={() => update((s) => ({ ...s, blocked: toggleIn(s.blocked, id) }))}>
        {blocked ? t.unblock : `🚫 ${t.block}`}
      </button>
    </Sheet>
  )
}

export function RecipeRow({ recipe, onOpen, right }: { recipe: Recipe; onOpen: () => void; right?: ReactNode }) {
  const { state, t } = useStore()
  return (
    <div className="recipe-row" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
      <div className="recipe-row-main">
        <div className="recipe-name">{recipe.name[state.prefs.lang]}</div>
        <div className="recipe-sub">
          {recipe.minutes} {t.minutes} · ~{Math.round(proteinPerServing(recipe))} g {t.proteinShort}
        </div>
      </div>
      {right}
    </div>
  )
}

export function useFmtDate() {
  const { state } = useStore()
  return (d: Date) => d.toLocaleDateString(state.prefs.lang === 'fi' ? 'fi-FI' : 'en-GB', { day: 'numeric', month: 'numeric' })
}

/** ‹ week range › with a hint whether it is this or next week. */
export function WeekNav({ week, setWeek }: { week: string; setWeek: (w: string) => void }) {
  const { t } = useStore()
  const fmtDate = useFmtDate()
  const thisWeek = mondayOf(new Date())
  const nextWeek = toISODate(addDays(thisWeek, 7))
  return (
    <div className="week-nav">
      <button className="icon-btn" aria-label={t.prevWeek} onClick={() => setWeek(toISODate(addDays(week, -7)))}>
        ‹
      </button>
      <div className="week-label">
        <strong>
          {fmtDate(fromISODate(week))}–{fmtDate(addDays(week, 6))}
        </strong>
        {week === thisWeek ? (
          <span className="muted small">{t.thisWeek}</span>
        ) : week === nextWeek ? (
          <span className="muted small">{t.nextWeek}</span>
        ) : (
          <button className="link-btn" onClick={() => setWeek(thisWeek)}>
            {t.thisWeek}
          </button>
        )}
      </div>
      <button className="icon-btn" aria-label={t.nextWeek} onClick={() => setWeek(toISODate(addDays(week, 7)))}>
        ›
      </button>
    </div>
  )
}
