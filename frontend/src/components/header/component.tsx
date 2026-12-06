import styles from './component.module.css';
import logo from '../../assets/logo.svg';
import { useEffect, useRef, useState } from 'react';
import { CalculationListItem } from '../../types';
import { ApiError, downloadReport } from '../../api';

interface HeaderProps {
  toggleMenu: () => void;
  projectName: string;
  onProjectNameChange: (value: string) => void;
  calculations: CalculationListItem[];
  currentCalculationId: number | null;
  onSelectCalculation: (id: number) => void;
}

export function Header({
  toggleMenu,
  projectName,
  onProjectNameChange,
  calculations,
  currentCalculationId,
  onSelectCalculation,
}: HeaderProps) {
  const projectNameRef = useRef<HTMLSpanElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    const currentCalc = calculations.find(
      (calc) => calc.id === currentCalculationId,
    );

    if (!currentCalc) return;

    setIsDownloading(true);
    try {
      await downloadReport(currentCalc);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : 'Ошибка при скачивании отчета');
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    if (projectNameRef.current) {
      projectNameRef.current.textContent = projectName;
    }
  }, [projectName]);

  return (
    <div className={styles.container}>
      <div className={styles.info}>
        <button
          className={styles.menuButton}
          onClick={() => toggleMenu()}
          type="button"
        ></button>
        <a href="/" className={styles.logo}>
          <img src={logo} alt="logo" className={styles.logoImg} />
          Tank Safety Platform
        </a>
        <div className={styles.verticalLine}></div>
        <span
          className={styles.title}
          contentEditable
          ref={projectNameRef}
          onBlur={() =>
            onProjectNameChange(projectNameRef.current?.textContent ?? '')
          }
        />
      </div>
      <div className={styles.buttons}>
        {calculations.length > 0 && (
          <select
            className={styles.historySelect}
            value={currentCalculationId ?? ''}
            onChange={(e) => onSelectCalculation(Number(e.target.value))}
          >
            {calculations.map((calc) => {
              const date = new Date(calc.created_at).toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <option key={calc.id} value={calc.id}>
                  {date}
                </option>
              );
            })}
          </select>
        )}
        <button
          type="button"
          onClick={handleDownload}
          disabled={!currentCalculationId || isDownloading}
        >
          {isDownloading ? 'Формирование...' : 'Скачать отчёт'}
        </button>
      </div>
    </div>
  );
}
