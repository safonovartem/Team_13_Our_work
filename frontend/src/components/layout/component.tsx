import { ReactNode, useCallback, useState } from 'react';

import styles from './component.module.css';
import { Header } from '../header/component';
import { ProjectsMenu } from '../projects-menu/component';
import { ProjectInfo, ProjectInfoKeys } from '../../types';

interface LayoutProps {
  projectInfo: ProjectInfo;
  onProjectInfoChange: (projectInfo: ProjectInfo) => void;
  onLogout?: () => void;
  aside?: ReactNode;
  children?: ReactNode;
}

export function Layout({
  onLogout,
  aside,
  children,
  projectInfo,
  onProjectInfoChange,
}: LayoutProps) {
  const [menuIsOpen, setMenuIsOpen] = useState<boolean>(false);

  const setProjectInfoValue = (infoType: ProjectInfoKeys) => (value: string) =>
    onProjectInfoChange({ ...projectInfo, [infoType]: value });

  return (
    <div className={aside ? styles.layout : styles.layoutNoAside}>
      <div className={`${styles.overlay} ${!menuIsOpen ? styles.hidden : ''}`}>
        <ProjectsMenu
          onLogout={onLogout}
          closeMenu={useCallback(() => setMenuIsOpen(false), [])}
        />
      </div>
      <header className={styles.headerArea}>
        <Header
          toggleMenu={() => setMenuIsOpen(!menuIsOpen)}
          projectName={projectInfo.name}
          onProjectNameChange={setProjectInfoValue('name')}
        />
      </header>
      {aside && <aside className={styles.asideArea}>{aside}</aside>}
      <main className={styles.mainArea}>
        <div className={styles.resultsContainer}>{children}</div>
      </main>
    </div>
  );
}
