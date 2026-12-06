import { useEffect, useMemo, useState } from 'react';
import { Layout } from './components/layout/component';
import { PropertiesPanel } from './components/properties-panel/component';
import { ResultBlock } from './components/result-block/component';
import { ResultSection } from './components/result-section/component';
import { ResultString } from './components/result-string/component';
import { ResultPlaceholder } from './components/result-placeholder/component';
import { ResultLineChart } from './components/result-line-chart/component';
import { ResultWaveAnimation } from './components/result-wave-animation/component';
import { ToastStack } from './components/toast-stack/component';
import {
  ApiError,
  createProject,
  getProjects,
  updateProject,
  getCalculationById,
  getProjectCalculations,
  toCalculationResult,
  saveCalculation,
} from './api';
import { useToasts } from './hooks/use-toasts';
import {
  FormValues,
  EMPTY_FORM,
  CalculationResult,
  SavedProject,
  CalculationListItem,
} from './types';
import { WaveScene } from './components/result-wave-canvas/component';
import { AccountForm } from './components/account-form/component';
import { useAuth } from './hooks/use-auth';

export function App() {
  const [currentProjectId, setCurrentProjectId] = useState<number | null>(null);
  const [projectsList, setProjectsList] = useState<SavedProject[]>([]);
  const [calculationsList, setCalculationsList] = useState<
    CalculationListItem[]
  >([]);
  const [currentCalculationId, setCurrentCalculationId] = useState<
    number | null
  >(null);

  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const auth = useAuth();
  const { toasts, push, dismiss } = useToasts();

  const currentProject = useMemo(
    () => projectsList.find((p) => p.id === currentProjectId) || null,
    [projectsList, currentProjectId],
  );

  // Загрузка проектов при входе
  useEffect(() => {
    if (!auth.user) return;
    getProjects()
      .then((projects) => {
        setProjectsList(projects);
        if (projects.length > 0 && !currentProjectId) {
          setCurrentProjectId(projects[0].id);
        }
      })
      .catch(() => push('Не удалось загрузить проекты', 'error'));
  }, [auth.user]);

  // Загрузка последнего расчета при смене проекта
  useEffect(() => {
    if (!currentProjectId) return;

    setLoading(true);

    getProjectCalculations(currentProjectId)
      .then(async (calculations) => {
        if (calculations.length > 0) {
          // Берем самый свежий расчет (первый в списке)
          const latestCalc = calculations[0];

          // Запрашиваем его полные данные
          const fullCalc = await getCalculationById(
            currentProjectId,
            latestCalc.id,
          );

          // Восстанавливаем форму из параметров расчета
          setForm({
            tank_volume: fullCalc.input.tank_volume,
            clearance_l: fullCalc.input.clearance_l,
            crest_width_b: fullCalc.input.crest_width_b,
            plain_wall_height: fullCalc.input.plain_wall_height,
          });

          // Восстанавливаем результаты
          setResult(toCalculationResult(fullCalc));
        } else {
          // Если расчетов нет, сбрасываем форму и результат
          setForm(EMPTY_FORM);
          setResult(null);
        }
      })
      .catch((e) => {
        push(
          e instanceof ApiError ? e.message : 'Ошибка загрузки истории',
          'error',
        );
        setForm(EMPTY_FORM);
        setResult(null);
      })
      .finally(() => setLoading(false));
  }, [currentProjectId]);

  useEffect(() => {
    if (!currentProjectId) return;

    setLoading(true);

    getProjectCalculations(currentProjectId)
      .then(async (calculations) => {
        setCalculationsList(calculations);

        if (calculations.length > 0) {
          const latestCalc = calculations[0];
          setCurrentCalculationId(latestCalc.id);

          const fullCalc = await getCalculationById(
            currentProjectId,
            latestCalc.id,
          );
          setForm({
            tank_volume: fullCalc.input.tank_volume,
            clearance_l: fullCalc.input.clearance_l,
            crest_width_b: fullCalc.input.crest_width_b,
            plain_wall_height: fullCalc.input.plain_wall_height,
          });
          setResult(toCalculationResult(fullCalc));
        } else {
          setCurrentCalculationId(null);
          setForm(EMPTY_FORM);
          setResult(null);
        }
      })
      .catch((e) => {
        push(
          e instanceof ApiError ? e.message : 'Ошибка загрузки истории',
          'error',
        );
      })
      .finally(() => setLoading(false));
  }, [currentProjectId]);

  // Загрузка конкретного расчета при выборе из списка
  const handleSelectCalculation = async (calcId: number) => {
    if (!currentProjectId || calcId === currentCalculationId) return;

    setLoading(true);
    setCurrentCalculationId(calcId);
    try {
      const fullCalc = await getCalculationById(currentProjectId, calcId);
      setForm({
        tank_volume: fullCalc.input.tank_volume,
        clearance_l: fullCalc.input.clearance_l,
        crest_width_b: fullCalc.input.crest_width_b,
        plain_wall_height: fullCalc.input.plain_wall_height,
      });
      setResult(toCalculationResult(fullCalc));
    } catch (e) {
      push('Не удалось загрузить расчет', 'error');
    } finally {
      setLoading(false);
    }
  };

  const waveScene = useMemo(() => {
    if (
      !result?.wave ||
      !result.tankDiameterM ||
      !result.liquidLevelH0M ||
      result.clearanceL === undefined
    ) {
      return null;
    }
    const meta =
      result.variantMeta?.find(
        (m) => m.scenario === result.recommendedVariant,
      ) ?? result.variantMeta?.[0];
    if (!meta) return null;

    const trajectory = result.wave.trajectory ?? [];
    return {
      wave: result.wave,
      meta,
      scene: {
        tankDiameterM: result.tankDiameterM,
        liquidLevelH0M: result.liquidLevelH0M,
        clearanceM: result.clearanceL,
        wallHeightM: meta.wallHeightM,
        crestWidthM: meta.crestWidthM,
        scenario: meta.scenario,
        maxDistanceM: Math.max(0, ...trajectory.map((p) => p.distance_m)),
        maxWaveHeightM: Math.max(0, ...trajectory.map((p) => p.wave_height_m)),
      } satisfies WaveScene,
    };
  }, [result]);

  const handleSubmit = async (values: FormValues) => {
    if (!currentProjectId) return;

    setLoading(true);
    try {
      const savedData = await saveCalculation(currentProjectId, values);

      // Обновляем список истории
      setCalculationsList((prev) => [savedData, ...prev]);
      setCurrentCalculationId(savedData.id);

      setForm({
        tank_volume: savedData.input.tank_volume,
        clearance_l: savedData.input.clearance_l,
        crest_width_b: savedData.input.crest_width_b,
        plain_wall_height: savedData.input.plain_wall_height,
      });
      setResult(toCalculationResult(savedData));
      push('Расчет выполнен и сохранен', 'success');
    } catch (e) {
      push(e instanceof ApiError ? e.message : 'Ошибка расчёта', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Создание нового проекта
  const handleCreateProject = async () => {
    setLoading(true);
    try {
      const saved = await createProject({});
      setProjectsList((prev) => [saved, ...prev]);
      setCurrentProjectId(saved.id);
      setForm(EMPTY_FORM);
      setResult(null);
      push('Новый проект создан', 'success');
    } catch (e) {
      push(
        e instanceof ApiError ? e.message : 'Ошибка создания проекта',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  // Переименование проекта (вызывается из Header при потере фокуса)
  const handleProjectNameChange = async (newName: string) => {
    if (!currentProject) return;

    setProjectsList((prev) =>
      prev.map((p) =>
        p.id === currentProject.id ? { ...p, name: newName } : p,
      ),
    );

    try {
      const updated = await updateProject(currentProject.id, { name: newName });
      setProjectsList((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
    } catch (e) {
      push('Не удалось сохранить название', 'error');
    }
  };

  const handleSelectProject = (p: SavedProject) => {
    if (p.id === currentProjectId) return; // Если уже выбран, ничего не делаем
    setCurrentProjectId(p.id);
  };

  const handleReset = () => {
    setForm(EMPTY_FORM);
    setResult(null);
  };

  if (!auth.user) {
    return (
      <>
        <AccountForm
          loading={auth.loading}
          error={auth.error}
          errorField={auth.errorField}
          success={auth.success}
          onLogin={auth.login}
          onRegister={auth.register}
          clearError={auth.clearError}
          clearSuccess={auth.clearSuccess}
        />
        <ToastStack toasts={toasts} onDismiss={dismiss} />
      </>
    );
  }

  return (
    <>
      <Layout
        projectName={currentProject?.name ?? 'Новый проект'}
        onProjectNameChange={handleProjectNameChange}
        onLogout={auth.logout}
        onCreateProject={handleCreateProject}
        user={auth.user!}
        projects={projectsList}
        currentProjectId={currentProjectId}
        onSelectProject={handleSelectProject}
        calculations={calculationsList}
        currentCalculationId={currentCalculationId}
        onSelectCalculation={handleSelectCalculation}
        aside={
          <PropertiesPanel
            values={form}
            onChange={setForm}
            onSubmit={handleSubmit}
            onReset={handleReset}
            loading={loading}
          />
        }
      >
        {loading && (
          <ResultPlaceholder
            title="Результаты расчёта"
            variant="loading"
            message="Идёт расчёт…"
          />
        )}

        {!loading && !result && (
          <ResultPlaceholder title="Результаты расчёта" />
        )}

        {!loading && result && (
          <>
            <ResultSection title="Сравнение вариантов">
              {result.variants.map((block) => (
                <ResultBlock
                  key={block.id}
                  title={block.title}
                  isImportant={block.isImportant}
                >
                  {block.items.map((item) => (
                    <ResultString
                      key={item.title}
                      title={item.title}
                      value={item.value}
                    />
                  ))}
                </ResultBlock>
              ))}
            </ResultSection>

            {waveScene && (
              <ResultSection
                title="Перелив через защитную стенку"
                layout="single"
              >
                <ResultBlock
                  title={`Сценарий: ${waveScene.meta.scenario === 'gwk' ? 'с ГВК' : 'без козырька'}`}
                >
                  <ResultWaveAnimation
                    wave={waveScene.wave}
                    scene={waveScene.scene}
                  />
                </ResultBlock>
              </ResultSection>
            )}

            {result.charts.length > 0 && (
              <ResultSection title="Графики">
                {result.charts.map(({ title, datasets, xAxis, yAxis }) => (
                  <ResultBlock key={title} title={title}>
                    <ResultLineChart
                      datasets={datasets}
                      xAxis={xAxis}
                      yAxis={yAxis}
                    />
                  </ResultBlock>
                ))}
              </ResultSection>
            )}
          </>
        )}
      </Layout>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
