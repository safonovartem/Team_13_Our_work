import {
  type CalculationResult,
  type FormValues,
  type ResultBlock,
  type ChartBlock,
  type WaveResult,
  type VariantMeta,
  type LoginRequest,
  type LoginResponse,
  type RegisterRequest,
  type User,
  type ProjectInfo,
  type SavedProject,
  type CalculationListItem,
  type SavedCalculation,
  type ReportCalculationInput,
} from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

interface CalculationRequest {
  tank_volume?: number
  clearance_l?: number
  crest_width_b?: number
  plain_wall_height?: number
  scenarios?: ('plain' | 'gwk')[]
}

export function toGetReportRequest(
  item: CalculationListItem,
): ReportCalculationInput {
  return {
    // Если не нашли — берем дефолтное имя
    objectVolume: toOptionalNumber(item.input.tank_volume),
    clearanceL: toOptionalNumber(item.input.clearance_l),
    crestWidthB: toOptionalNumber(item.input.crest_width_b),
    plainWallHeight: toOptionalNumber(item.input.plain_wall_height),
  }
}

export function toRequest(form: FormValues): CalculationRequest {
  return {
    tank_volume: toOptionalNumber(form.tank_volume),
    clearance_l: toOptionalNumber(form.clearance_l),
    crest_width_b: toOptionalNumber(form.crest_width_b),
    plain_wall_height: toOptionalNumber(form.plain_wall_height),
    scenarios: ['plain', 'gwk'],
  }
}

function toOptionalNumber(v: number | string | null): number | undefined {
  if (v === '' || v === null) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

// ответ сервера → результат для отображения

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
  const response = await fetch(`${BASE_URL}/api/calculations`, {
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

// Проекты
export async function createProject(
  project: Partial<ProjectInfo>,
): Promise<SavedProject> {
  const response = await fetch(`${BASE_URL}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      name: project.name ?? 'Новый проект',
      description: project.description ?? '',
      status: project.status ?? 'draft',
      comment: project.comment ?? '',
    }),
  })

  if (!response.ok) await parseError(response)
  return (await response.json()) as SavedProject
}

export async function getProjects(): Promise<SavedProject[]> {
  const response = await fetch(`${BASE_URL}/api/projects`, {
    headers: { ...authHeaders() },
  })
  if (!response.ok) await parseError(response)
  const data = await response.json()
  return data.items || []
}

export async function updateProject(
  id: number,
  project: Partial<ProjectInfo>,
): Promise<SavedProject> {
  const response = await fetch(`${BASE_URL}/api/projects/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      name: project.name,
      description: project.description,
      status: project.status,
      comment: project.comment,
    }),
  })
  if (!response.ok) await parseError(response)
  return (await response.json()) as SavedProject
}

// Получить историю расчетов проекта
export async function getProjectCalculations(
  projectId: number,
): Promise<CalculationListItem[]> {
  const response = await fetch(
    `${BASE_URL}/api/projects/${projectId}/calculations`,
    {
      headers: { ...authHeaders() },
    },
  )
  if (!response.ok) await parseError(response)
  const data = await response.json()
  return data.items || []
}

// Получить конкретный расчет
export async function getCalculationById(
  projectId: number,
  calculationId: number,
): Promise<SavedCalculation> {
  const response = await fetch(
    `${BASE_URL}/api/projects/${projectId}/calculations/${calculationId}`,
    {
      headers: { ...authHeaders() },
    },
  )
  if (!response.ok) await parseError(response)
  return (await response.json()) as SavedCalculation
}

export async function saveCalculation(
  projectId: number,
  form: FormValues,
): Promise<SavedCalculation> {
  const response = await fetch(
    `${BASE_URL}/api/projects/${projectId}/calculations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(toRequest(form)), // Отправляем параметры формы
    },
  )

  if (!response.ok) await parseError(response)
  return (await response.json()) as SavedCalculation
}

// Отчёт
export async function downloadReport(calculation: CalculationListItem) {
  const response = await fetch(`${BASE_URL}/api/calculations/report-docx`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toGetReportRequest(calculation)),
  })

  if (!response.ok) {
    await parseError(response)
  }

  // Получаем бинарный файл
  const blob = await response.blob()

  // Создаем временную ссылку для скачивания
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url

  const dateStr = new Date(calculation.created_at)
    .toLocaleDateString('ru-RU')
    .replace(/\./g, '-')
  a.download = `report_${dateStr}.docx`

  document.body.appendChild(a)
  a.click() // Программный клик по ссылке
  a.remove() // Удаляем элемент
  window.URL.revokeObjectURL(url) // Освобождаем память
}
