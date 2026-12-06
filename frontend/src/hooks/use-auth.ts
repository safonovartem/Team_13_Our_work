import { useCallback, useEffect, useState } from 'react'
import type { CurrentUser } from '../types'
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
  success: string | null
  login: (login: string, password: string) => Promise<void>
  register: (fields: AccountFormFields) => Promise<void>
  logout: () => void
  clearError: () => void
  clearSuccess: () => void
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<CurrentUser>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorField, setErrorField] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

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
    setSuccess(null)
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
    setErrorField(null)
    setSuccess(null)
    try {
      await apiRegister({
        email: fields.email.trim(),
        username: fields.username.trim(),
        password: fields.password,
        full_name: fields.full_name.trim(),
        organization: fields.organization.trim() || undefined,
      })
      setSuccess('Регистрация прошла успешно. Сейчас перенаправим на вход…')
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
    setSuccess(null)
  }, [])

  const clearError = useCallback(() => {
    setError(null)
    setErrorField(null)
  }, [])

  const clearSuccess = useCallback(() => setSuccess(null), [])

  return {
    user,
    loading,
    error,
    errorField,
    success,
    login,
    register,
    logout,
    clearError,
    clearSuccess,
  }
}
