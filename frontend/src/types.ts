import { ChartDataset, Point } from 'chart.js'

// --- Форма параметров ---

// Названия параметров
export type FieldName =
  // Параметры вычислительного ядра
  'tank_volume' | 'clearance_l' | 'crest_width_b' | 'plain_wall_height'

// Параметры формы
export type FormValues = Record<FieldName, number | string | null>

// Параметры формы по умолчанию
export const EMPTY_FORM: FormValues = {
  // Параметры вычислительного ядра
  tank_volume: 5000, // Объём контейнера
  clearance_l: 3, // Межстенное расстояние
  crest_width_b: 1, // Вылет горизонтального козырька
  plain_wall_height: null, // Высота защитной стенки
}

// Тип резервуара
export type TankName =
  | 'РВС-700 · 700 м³'
  | 'РВС-2000 · 2 000 м³'
  | 'РВС-5000 · 5 000 м³'
  | 'РВС-10000 · 10 000 м³'
  | 'РВС-20000 · 20 000 м³'
  | 'РВС-30000 · 30 000 м³'

export type TankType = {
  name: TankName
  volume: number
}

export const TANK_TYPES: TankType[] = [
  { name: 'РВС-700 · 700 м³', volume: 700 },
  { name: 'РВС-2000 · 2 000 м³', volume: 2000 },
  { name: 'РВС-5000 · 5 000 м³', volume: 5000 },
  { name: 'РВС-10000 · 10 000 м³', volume: 10000 },
  { name: 'РВС-20000 · 20 000 м³', volume: 20000 },
  { name: 'РВС-30000 · 30 000 м³', volume: 30000 },
] as const

// --- Результаты вычислений ---

export type ResultItem = {
  title: string
  value: string
}

export type ResultBlock = {
  id: string
  title: string
  isImportant?: boolean
  items: ResultItem[]
}

// Название осей графиков
export type ChartAxis = {
  title?: string
  unit?: string
}

export type ChartBlock = {
  title: string
  datasets: ChartDataset<'line', ([number, number] | Point | null)[]>[]
  xAxis?: ChartAxis
  yAxis?: ChartAxis
}

// Перелив воды
export type WavePoint = {
  time_s: number
  distance_m: number
  wave_height_m: number
}

export type WaveResult = {
  initial_velocity_ms: number
  froude_number: number
  strouhal_number: number
  reynolds_number: number
  scale_factor: number
  trajectory: WavePoint[]
}

// Результат вычислений от сервера
export type RawCalculationResponse = {
  variants: ResultBlock[]
  charts: ChartBlock[]
  result?: {
    wave?: WaveResult
    recommended_variant?: string
  }
  recommended_variant?: string
}

export type VariantMeta = {
  scenario: 'plain' | 'gwk'
  wallHeightM: number
  crestWidthM: number
  overflowPct: number
  safetyScore: number
}

// Результат вычислений для отображения
export type CalculationResult = {
  variants: ResultBlock[]
  charts: ChartBlock[]
  wave?: WaveResult
  recommendedVariant?: string

  // для анимации
  tankDiameterM?: number
  liquidLevelH0M?: number
  clearanceL?: number
  variantMeta?: VariantMeta[]
}

// Авторизация

export type User = {
  id: number
  email: string
  username: string
  full_name: string
  organization?: string
  role: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

/** null — не авторизован; User — авторизован */
export type CurrentUser = User | null

export type AuthMode = 'login' | 'register'

export type LoginRequest = {
  login: string
  password: string
}

export type RegisterRequest = {
  email: string
  username: string
  password: string
  full_name: string
  organization?: string
}

export type LoginResponse = {
  access_token: string
  token_type: string
  expires_in: number
  user: User
}

/** Поля формы */
export type AccountFormFields = {
  email: string
  username: string
  password: string
  full_name: string
  organization: string
}

export const EMPTY_ACCOUNT_FORM: AccountFormFields = {
  email: '',
  username: '',
  password: '',
  full_name: '',
  organization: '',
}

// Проекты
export type ProjectInputData = {
  schema_version: number
  object: {
    name: string
    object_type: string
    material: string
    wall_thickness_mm: number
    height_m: number
    diameter_m: number
    length_m: number
    width_m: number
    volume_m3: number
  }
  liquid: {
    liquid_type: string
    density_kg_m3: number
    viscosity_cst: number
    temperature_c: number
    fill_level_percent: number
    volume_m3: number
  }
  environment: {
    ambient_temperature_c: number
    terrain_type: string
    surface_type: string
    slope_degrees: number
    has_obstacles: boolean
    obstacles_description: string
    containment: boolean
    additional_params: {
      additionalProp1: string
      additionalProp2: string
      additionalProp3: string
    }
  }
}

export type ProjectInfo = {
  name: string
  description: string
  status: string
  // input_data: ProjectInputData
  comment?: string
}

export const NEW_PROJECT: ProjectInfo = {
  name: 'Новый проект',
  description: 'string',
  status: 'draft',
  // input_data: {
  //   schema_version: 1,
  //   object: {
  //     name: 'string',
  //     object_type: 'vertical_cylinder',
  //     material: 'string',
  //     wall_thickness_mm: 500,
  //     height_m: 1,
  //     diameter_m: 1,
  //     // length_m: 1,
  //     // width_m: 1,
  //     volume_m3: 1,
  //   },
  //   liquid: {
  //     liquid_type: 'water',
  //     density_kg_m3: 500,
  //     viscosity_cst: 1000000,
  //     temperature_c: -60,
  //     fill_level_percent: 100,
  //     volume_m3: 1000000,
  //   },
  //   environment: {
  //     ambient_temperature_c: -60,
  //     terrain_type: 'flat',
  //     surface_type: 'asphalt',
  //     slope_degrees: 90,
  //     has_obstacles: false,
  //     obstacles_description: 'string',
  //     containment: false,
  //     additional_params: {
  //       additionalProp1: 'string',
  //       additionalProp2: 'string',
  //       additionalProp3: 'string',
  //     },
  //   },
  // },
  comment: 'string',
}

export type SavedProject = {
  id: number
  name: string
  description: string
  status: string
  current_version: number
  versions_count: number
  created_at: string
  updated_at: string
  // input_data: ProjectInputData
}

// Для списка расчетов (ответ GET /calculations)
export type CalculationListItem = {
  id: number
  project_id: number
  input: {
    tank_volume: number
    clearance_l: number
    crest_width_b: number
    plain_wall_height: number | null
    scenarios: string[]
  }
  recommended_variant: string
  has_form_data: boolean
  created_at: string
}

// Полный расчет (ответ GET /calculations/{id})
export type SavedCalculation = CalculationListItem & {
  result: any // Сюда попадает полная структура CalculationResult
  variants: any[]
  charts: any[]
}

// Отчёт
export type ReportCalculationInput = {
  objectVolume: number | undefined
  clearanceL: number | undefined
  crestWidthB: number | undefined
  plainWallHeight: number | null | undefined
}
