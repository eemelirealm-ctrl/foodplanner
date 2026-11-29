import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { UserState } from '../domain/types'
import { DICTS, type Dict } from '../i18n'
import { initialState, LocalStateStorage, type StateStorage } from './storage'

interface Store {
  state: UserState
  update: (fn: (s: UserState) => UserState) => void
  replace: (s: UserState) => void
  t: Dict
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children, storage = new LocalStateStorage() }: { children: ReactNode; storage?: StateStorage }) {
  const [state, setState] = useState<UserState | null>(null)
  const storageRef = useRef(storage)

  useEffect(() => {
    storageRef.current.load().then((s) => {
      const lang = navigator.language?.toLowerCase().startsWith('fi') ? 'fi' : 'en'
      setState(s ?? initialState(lang))
    })
  }, [])

  useEffect(() => {
    if (state) void storageRef.current.save(state)
  }, [state])

  const update = useCallback((fn: (s: UserState) => UserState) => setState((s) => (s ? fn(s) : s)), [])
  const replace = useCallback((s: UserState) => setState(s), [])

  const value = useMemo(() => (state ? { state, update, replace, t: DICTS[state.prefs.lang] } : null), [state, update, replace])
  if (!value) return null
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
}

export function toggleIn(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}
