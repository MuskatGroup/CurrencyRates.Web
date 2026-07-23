import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  addFavorite,
  getRates,
  getToken,
  login,
  logout,
  register,
  removeFavorite,
  setToken,
  type CurrencyRate,
} from './api/client'
import './App.css'

const SUGGESTED = ['USD', 'EUR', 'CNY', 'GBP', 'JPY'] as const

type Mode = 'login' | 'register'

export default function App() {
  const [token, setTokenState] = useState<string | null>(() => getToken())
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [rates, setRates] = useState<CurrencyRate[]>([])
  const [currencyId, setCurrencyId] = useState('USD')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refreshRates = useCallback(async () => {
    const data = await getRates()
    setRates(data)
  }, [])

  useEffect(() => {
    if (!token) {
      setRates([])
      return
    }
    let cancelled = false
    setBusy(true)
    setError(null)
    void refreshRates()
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load rates')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBusy(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [token, refreshRates])

  async function onAuthSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'register') {
        await register(name.trim(), password)
        setNotice('Registered. Signing in…')
      }
      const result = await login(name.trim(), password)
      setTokenState(result.token)
      setPassword('')
      setNotice(mode === 'register' ? 'Welcome — add favorites to see rates.' : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
      setToken(null)
      setTokenState(null)
    } finally {
      setBusy(false)
    }
  }

  async function onLogout() {
    setBusy(true)
    setError(null)
    try {
      await logout()
    } catch {
      setToken(null)
    } finally {
      setTokenState(null)
      setBusy(false)
    }
  }

  async function onAddFavorite(code: string) {
    setBusy(true)
    setError(null)
    try {
      await addFavorite(code.trim().toUpperCase())
      await refreshRates()
      setNotice(`Added ${code.toUpperCase()}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add favorite')
    } finally {
      setBusy(false)
    }
  }

  async function onRemoveFavorite(code: string) {
    setBusy(true)
    setError(null)
    try {
      await removeFavorite(code)
      await refreshRates()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove favorite')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="atmosphere" aria-hidden="true" />
      <header className="hero">
        <p className="brand">CurrencyRates</p>
        <h1>Курсы избранных валют</h1>
        <p className="lede">
          Демо-клиент к Gateway: регистрация, JWT, favorites и курсы к рублю.
        </p>
      </header>

      <main className="panel">
        {error ? <p className="banner error" role="alert">{error}</p> : null}
        {notice ? <p className="banner notice">{notice}</p> : null}

        {!token ? (
          <section className="auth">
            <div className="tabs" role="tablist">
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                onClick={() => setMode('login')}
              >
                Вход
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'active' : ''}
                onClick={() => setMode('register')}
              >
                Регистрация
              </button>
            </div>
            <form onSubmit={onAuthSubmit}>
              <label>
                Имя
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="username"
                  minLength={3}
                  required
                />
              </label>
              <label>
                Пароль
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={6}
                  required
                />
              </label>
              <button type="submit" disabled={busy}>
                {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
              </button>
            </form>
            <p className="hint">
              Demo seed: <code>demo</code> / <code>Demo123!</code> (если Finance seed включён)
            </p>
          </section>
        ) : (
          <section className="workspace">
            <div className="toolbar">
              <p>
                Сессия активна · JWT в <code>localStorage</code>
              </p>
              <button type="button" className="ghost" onClick={onLogout} disabled={busy}>
                Выйти
              </button>
            </div>

            <div className="favorites">
              <h2>Избранное</h2>
              <form
                className="add-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  void onAddFavorite(currencyId)
                }}
              >
                <input
                  value={currencyId}
                  onChange={(e) => setCurrencyId(e.target.value.toUpperCase())}
                  maxLength={16}
                  placeholder="USD"
                  required
                />
                <button type="submit" disabled={busy}>
                  Добавить
                </button>
              </form>
              <div className="chips">
                {SUGGESTED.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className="chip"
                    disabled={busy}
                    onClick={() => void onAddFavorite(code)}
                  >
                    + {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="rates">
              <div className="rates-head">
                <h2>Курсы к ₽</h2>
                <button type="button" className="ghost" disabled={busy} onClick={() => void refreshRates()}>
                  Обновить
                </button>
              </div>
              {rates.length === 0 ? (
                <p className="empty">Пока пусто — добавьте CharCode валюты (например USD).</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Код</th>
                      <th>Название</th>
                      <th>Курс</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rates.map((rate) => (
                      <tr key={rate.currencyId}>
                        <td>
                          <strong>{rate.currencyId}</strong>
                        </td>
                        <td>{rate.name}</td>
                        <td>{rate.rate.toFixed(4)}</td>
                        <td>
                          <button
                            type="button"
                            className="ghost danger"
                            disabled={busy}
                            onClick={() => void onRemoveFavorite(rate.currencyId)}
                          >
                            Убрать
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
