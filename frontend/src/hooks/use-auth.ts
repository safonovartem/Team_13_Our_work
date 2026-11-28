import { useCallback, useEffect, useState } from 'react'
import type { CurrentUser, User } from '../types'
import {
  ApiError,
  fetchMe,
  getToken,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
} from '../api'
import type { AccountFormFields } from '../types'

interface UseAuthResult {
  user: CurrentUser
  loading: boolean
  error: string | null
  errorField: string | null
  login: (login: string, password: string) => Promise<void>
  register: (fields: AccountFormFields) => Promise<void>
  logout: () => void
  clearError: () => void
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<CurrentUser>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorField, setErrorField] = useState<string | null>(null)

  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    ;(async () => {
      try {
        const me = await fetchMe()
        if (!cancelled) setUser(me)
      } catch {
        apiLogout()
        if (!cancelled) setUser(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (loginValue: string, password: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiLogin({ login: loginValue, password })
      setUser(data.user)
      setErrorField(null)
    } catch (e) {
      setErrorField(e instanceof ApiError ? (e.field ?? null) : null)
      setError(e instanceof ApiError ? e.message : 'Не удалось войти')
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (fields: AccountFormFields) => {
    setLoading(true)
    setError(null)
    try {
      const created: User = await apiRegister({
        email: fields.email.trim(),
        username: fields.username.trim(),
        password: fields.password,
        full_name: fields.full_name.trim(),
        organization: fields.organization.trim() || undefined,
      })

      const data = await apiLogin({
        login: created.email,
        password: fields.password,
      })
      setUser(data.user)
      setErrorField(null)
    } catch (e) {
      setErrorField(e instanceof ApiError ? (e.field ?? null) : null)
      setError(
        e instanceof ApiError ? e.message : 'Не удалось зарегистрироваться',
      )
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    apiLogout()
    setUser(null)
    setError(null)
  }, [])

  const clearError = useCallback(() => {
    setError(null)
    setErrorField(null)
  }, [])

  return {
    user,
    loading,
    error,
    errorField,
    login,
    register,
    logout,
    clearError,
  }
}
