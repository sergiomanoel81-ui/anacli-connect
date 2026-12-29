import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { buildSeed } from './seed'
import { sweepExpired, type Result } from './rules'
import type { DB } from './types'

const KEY = 'anacli-connect-demo-v2'

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const db = JSON.parse(raw) as DB
      sweepExpired(db)
      return db
    }
  } catch {
    /* dados corrompidos: recomeça */
  }
  return buildSeed()
}

interface Store {
  db: DB
  /** Executa uma regra sobre uma cópia do DB e só grava se ela der certo. */
  run: <T>(fn: (db: DB) => Result<T>) => Result<T>
  reset: () => void
  partnerId: string
  setPartnerId: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load)
  const [partnerId, setPartnerId] = useState<string>(() => localStorage.getItem(KEY + ':partner') ?? 'p-nutrimais')

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(db))
  }, [db])
  useEffect(() => {
    localStorage.setItem(KEY + ':partner', partnerId)
  }, [partnerId])

  // Mantém abas diferentes (ex.: paciente e recepção) sincronizadas.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setDb(JSON.parse(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const latest = useRef(db)
  useLayoutEffect(() => {
    latest.current = db
  }, [db])

  const run = useCallback(<T,>(fn: (db: DB) => Result<T>): Result<T> => {
    const draft = structuredClone(latest.current)
    const r = fn(draft)
    if (r.ok) {
      latest.current = draft
      setDb(draft)
    }
    return r
  }, [])

  const reset = useCallback(() => {
    const fresh = buildSeed()
    latest.current = fresh
    setDb(fresh)
  }, [])

  return <Ctx.Provider value={{ db, run, reset, partnerId, setPartnerId }}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fora do StoreProvider')
  return s
}
