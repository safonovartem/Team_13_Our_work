import { useCallback, useEffect, useRef, useState } from 'react';
import type { AccountFormFields, AuthMode } from '../../types';
import { EMPTY_ACCOUNT_FORM } from '../../types';
import logo from '../../assets/logo.svg';
import styles from './component.module.css';

interface AccountFormProps {
  loading: boolean;
  error: string | null;
  errorField?: string | null;
  success?: string | null;
  onLogin: (login: string, password: string) => Promise<void>;
  onRegister: (fields: AccountFormFields) => Promise<void>;
  clearError: () => void;
  clearSuccess: () => void;
}

const SUCCESS_REDIRECT_MS = 2000;

const FIELD_LABELS: Record<keyof AccountFormFields, string> = {
  email: 'Email',
  username: 'Имя пользователя',
  password: 'Пароль',
  full_name: 'ФИО',
  organization: 'Организация',
};

const FIELD_ALIASES: Record<string, keyof AccountFormFields> = {
  login: 'email',
  mail: 'email',
  fullName: 'full_name',
  fullname: 'full_name',
  full_name: 'full_name',
  username: 'username',
  password: 'password',
  email: 'email',
  organization: 'organization',
};

function toFormField(
  raw: string | null | undefined,
  mode: AuthMode,
): keyof AccountFormFields | null {
  if (!raw) return null;
  const last = raw.split('.').pop() ?? raw;
  const mapped = FIELD_ALIASES[last];
  if (mapped) return mapped;
  if (last === 'login' && mode === 'login') return 'email';
  return null;
}

export function AccountForm({
  loading,
  error,
  errorField,
  success,
  onLogin,
  onRegister,
  clearError,
  clearSuccess,
}: AccountFormProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fields, setFields] = useState<AccountFormFields>(EMPTY_ACCOUNT_FORM);
  const redirectTimer = useRef<number | null>(null);

  const setField =
    (name: keyof AccountFormFields) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setFields((prev) => ({ ...prev, [name]: e.target.value }));

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setFields((prev) => ({ ...prev, password: '' }));
    clearError();
    clearSuccess();
  };

  useEffect(() => {
    if (!success) return;

    const email = fields.email;
    redirectTimer.current = window.setTimeout(() => {
      setMode('login');
      setFields((prev) => ({ ...prev, email, password: '' }));
      clearSuccess();
    }, SUCCESS_REDIRECT_MS);

    return () => {
      if (redirectTimer.current !== null) {
        window.clearTimeout(redirectTimer.current);
        redirectTimer.current = null;
      }
    };
  }, [success, fields.email, clearSuccess]);

  const handleSubmit = async () => {
    if (mode === 'login') {
      await onLogin(fields.email, fields.password).catch(() => {});
    } else {
      await onRegister(fields).catch(() => {});
    }
  };

  const errorFormField = toFormField(errorField, mode);

  const hasError = (name: keyof AccountFormFields) => errorFormField === name;

  return (
    <div className={styles.page}>
      <a href="/" className={styles.brand}>
        <img src={logo} alt="" className={styles.brandLogo} />
        <span className={styles.brandName}>Tank Safety Platform</span>
      </a>

      <form
        className={styles.card}
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
        noValidate
      >
        <h1 className={styles.title}>
          {mode === 'login' ? 'Вход в систему' : 'Регистрация'}
        </h1>

        {success && (
          <div className={styles.successPanel} role="status">
            {success}
          </div>
        )}

        {error && (
          <div className={styles.errorPanel} role="alert">
            {error}
          </div>
        )}

        {mode === 'register' && (
          <>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{FIELD_LABELS.email}</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={fields.email}
                onChange={setField('email')}
                aria-invalid={hasError('email') || undefined}
                className={hasError('email') ? styles.inputError : undefined}
                placeholder="you@example.com"
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>{FIELD_LABELS.username}</span>
              <input
                type="text"
                autoComplete="username"
                required
                minLength={3}
                maxLength={32}
                value={fields.username}
                onChange={setField('username')}
                aria-invalid={hasError('username') || undefined}
                className={hasError('username') ? styles.inputError : undefined}
                placeholder="engineer"
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                {FIELD_LABELS.full_name}{' '}
                <span className={styles.optional}>(необязательно)</span>
              </span>
              <input
                type="text"
                autoComplete="name"
                required
                value={fields.full_name}
                onChange={setField('full_name')}
                aria-invalid={hasError('full_name') || undefined}
                className={
                  hasError('full_name') ? styles.inputError : undefined
                }
                placeholder="Иван Петров"
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                {FIELD_LABELS.organization}{' '}
                <span className={styles.optional}>(необязательно)</span>
              </span>
              <input
                type="text"
                autoComplete="organization"
                value={fields.organization}
                onChange={setField('organization')}
                aria-invalid={hasError('organization') || undefined}
                className={
                  hasError('organization') ? styles.inputError : undefined
                }
                placeholder="ООО «АралИнжиниринг»"
              />
            </label>
          </>
        )}

        {mode === 'login' && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              Email или имя пользователя
            </span>
            <input
              type="text"
              autoComplete="username"
              required
              value={fields.email}
              onChange={setField('email')}
              aria-invalid={hasError('email') || undefined}
              className={hasError('email') ? styles.inputError : undefined}
              placeholder="you@example.com"
            />
          </label>
        )}

        <label className={styles.field}>
          <span className={styles.fieldLabel}>{FIELD_LABELS.password}</span>
          <input
            type="password"
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            required
            minLength={8}
            value={fields.password}
            onChange={setField('password')}
            aria-invalid={hasError('password') || undefined}
            className={hasError('password') ? styles.inputError : undefined}
            placeholder="Введите пароль"
          />
        </label>

        <div className={styles.actions}>
          <button
            type="submit"
            className={styles.submit}
            onClick={useCallback(
              (e) => {
                e.preventDefault();
                handleSubmit();
              },
              [fields],
            )}
            disabled={loading || Boolean(success)}
          >
            {loading
              ? 'Подождите…'
              : mode === 'login'
                ? 'Войти'
                : 'Зарегистрироваться'}
          </button>
        </div>

        <p className={styles.switch}>
          {mode === 'login' ? (
            <>
              <span className={styles.switchText}>Нет аккаунта? </span>
              <button
                type="button"
                className={styles.switchAction}
                onClick={() => switchMode('register')}
                disabled={loading}
              >
                Зарегистрироваться
              </button>
            </>
          ) : (
            <>
              <span className={styles.switchText}>Уже есть аккаунт? </span>
              <button
                type="button"
                className={styles.switchAction}
                onClick={() => switchMode('login')}
                disabled={loading}
              >
                Войти
              </button>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
