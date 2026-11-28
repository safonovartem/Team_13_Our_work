import type {
  CalculationResult,
  FormValues,
  ResultBlock,
  ChartBlock,
  WaveResult,
  VariantMeta,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  User,
} from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

// ─── toRequest: FormValues → тело from-form ─────────

interface FromFormRequest {
  objectType: string
  objectVolume?: number
  clearanceL?: number
  crestWidthB?: number
  plainWallHeight?: number
  scenarios?: ('plain' | 'gwk')[]
}

export function toRequest(form: FormValues): FromFormRequest {
  return {
    objectType: String(form.objectType),
    objectVolume: toOptionalNumber(form.objectVolume),
    clearanceL: toOptionalNumber(form.clearanceL),
    crestWidthB: toOptionalNumber(form.crestWidthB),
    plainWallHeight: toOptionalNumber(form.plainWallHeight),
    scenarios: ['plain', 'gwk'],
  }
}

function toOptionalNumber(
  v: number | string | undefined | null,
): number | undefined {
  if (v === '' || v === undefined || v === null) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

// ─── toCalculationResult: сырой ответ → результат вычислений ─────

export function toCalculationResult(raw: any): CalculationResult {
  const rawResult = raw.result ?? {}
  const rawInput = raw.input ?? {}

  const variantMeta: VariantMeta[] = (rawResult.variants ?? []).map(
    (v: any): VariantMeta => ({
      scenario: v.scenario_type === 'gwk' ? 'gwk' : 'plain',
      wallHeightM: Number(v.wall_height_m ?? 0),
      crestWidthM: Number(v.crest_width_m ?? 0),
      overflowPct: Number(v.overflow_pct ?? 0),
      safetyScore: Number(v.safety_score ?? 0),
    }),
  )

  return {
    variants: (raw.variants ?? []).map(
      (v: any): ResultBlock => ({
        id: v.id,
        title: v.title,
        isImportant: Boolean(v.isImportant),
        items: (v.items ?? []).map((i: any) => ({
          title: i.title,
          value: i.value,
        })),
      }),
    ),
    charts: (raw.charts ?? []).map(
      (c: any): ChartBlock => ({
        title: c.title,
        datasets: (c.datasets ?? []).map((d: any) => ({
          label: d.label,
          data: d.data as [number, number][],
        })),
        xAxis: c.xAxis
          ? { title: c.xAxis.title, unit: c.xAxis.unit ?? undefined }
          : undefined,
        yAxis: c.yAxis
          ? { title: c.yAxis.title, unit: c.yAxis.unit ?? undefined }
          : undefined,
      }),
    ),
    wave: rawResult.wave as WaveResult | undefined,
    recommendedVariant:
      raw.recommended_variant ?? rawResult.recommended_variant,
    // для сцены
    tankDiameterM: rawResult.tank_diameter_m,
    liquidLevelH0M: rawResult.liquid_level_h0,
    clearanceL: rawInput.clearance_l,
    variantMeta,
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly field?: string

  constructor(status: number, message: string, code?: string, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.field = field
  }
}

export async function calculate(form: FormValues): Promise<CalculationResult> {
  const response = await fetch(`${BASE_URL}/api/calculations/from-form`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toRequest(form)),
  })

  if (!response.ok) await parseError(response)
  return toCalculationResult(await response.json())
}

const TOKEN_KEY = 'tsp_access_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/** Заголовки для защищённых запросов */
function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Разбор ошибок (общий для всех эндпоинтов)
async function parseError(response: Response): Promise<never> {
  const body = await response.json().catch(() => null)

  if (Array.isArray(body?.detail)) {
    const first = body.detail[0]
    const field = Array.isArray(first?.loc)
      ? first.loc[first.loc.length - 1]
      : undefined
    throw new ApiError(
      response.status,
      first?.msg ?? 'Ошибка валидации',
      body.code,
      field,
    )
  }

  const message =
    typeof body?.detail === 'string'
      ? body.detail
      : `Ошибка запроса (${response.status})`

  throw new ApiError(response.status, message, body?.code, body?.field)
}

// Auth

export async function register(payload: RegisterRequest): Promise<User> {
  const response = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) await parseError(response)
  return (await response.json()) as User
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) await parseError(response)

  const data = (await response.json()) as LoginResponse
  setToken(data.access_token)
  return data
}

export async function fetchMe(): Promise<User> {
  const response = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: authHeaders(),
  })

  if (!response.ok) await parseError(response)
  return (await response.json()) as User
}

export function logout(): void {
  setToken(null)
}
