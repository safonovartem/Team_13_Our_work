import styles from './component.module.css';
import logo from '../../assets/logo.svg';
import { useEffect, useRef } from 'react';
import { SavedProject } from '../../types';

interface HeaderProps {
  toggleMenu: () => void;
  projectName: string;
  onProjectNameChange: (value: string) => void;
}

export function Header({
  toggleMenu,
  projectName,
  onProjectNameChange,
}: HeaderProps) {
  const projectNameRef = useRef<HTMLSpanElement>(null);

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
        <button type="button" className="transparent">
          Сохранить
        </button>
        {/* <button type="button">Отчёт</button> */}
      </div>
    </div>
  );
}
