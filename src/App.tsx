import { useEffect, useState } from 'react'
import { addDays, mondayOf } from './domain/dates'
import { StoreProvider, useStore } from './state/store'
import { PantryView } from './ui/PantryView'
import { RecipesView } from './ui/RecipesView'
import { SettingsView } from './ui/SettingsView'
import { ShoppingView } from './ui/ShoppingView'
import { WeekView } from './ui/WeekView'

type Tab = 'week' | 'shopping' | 'recipes' | 'pantry' | 'settings'
const ICONS: Record<Tab, string> = { week: '📅', shopping: '🛒', recipes: '📖', pantry: '🥫', settings: '⚙️' }

function Shell() {
  const { state, t } = useStore()
  const [tab, setTab] = useState<Tab>('week')
  // On Sundays, open the coming week: that's when you plan and shop for it.
  const [week, setWeek] = useState(() => mondayOf(new Date().getDay() === 0 ? addDays(new Date(), 1) : new Date()))

  useEffect(() => {
    document.documentElement.lang = state.prefs.lang
    document.title = t.appName
  }, [state.prefs.lang, t.appName])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  return (
    <div className="app">
      <header className="topbar">
        <h1>{t.appName}</h1>
      </header>
      <main>
        {tab === 'week' && <WeekView week={week} setWeek={setWeek} />}
        {tab === 'shopping' && <ShoppingView week={week} setWeek={setWeek} />}
        {tab === 'recipes' && <RecipesView />}
        {tab === 'pantry' && <PantryView />}
        {tab === 'settings' && <SettingsView />}
      </main>
      <nav className="tabbar">
        {(Object.keys(ICONS) as Tab[]).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} aria-current={tab === k ? 'page' : undefined}>
            <span aria-hidden>{ICONS[k]}</span>
            <span>{t.tabs[k]}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
