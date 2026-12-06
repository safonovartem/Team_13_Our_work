import { ReactNode, useCallback, useState } from 'react';

import styles from './component.module.css';
import { Header } from '../header/component';
import { ProjectsMenu } from '../projects-menu/component';
import { CalculationListItem, SavedProject, User } from '../../types';

interface LayoutProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onLogout?: () => void;
  onCreateProject: () => void;
  user: User;
  projects: SavedProject[];
  currentProjectId: number | null;
  onSelectProject: (p: SavedProject) => void;
  calculations: CalculationListItem[];
  currentCalculationId: number | null;
  onSelectCalculation: (id: number) => void;
  aside?: ReactNode;
  children?: ReactNode;
}

export function Layout({
  projectName,
  onProjectNameChange,
  onLogout,
  aside,
  children,
  user,
  onCreateProject,
  projects,
  currentProjectId,
  onSelectProject,
  calculations,
  currentCalculationId,
  onSelectCalculation,
}: LayoutProps) {
  const [menuIsOpen, setMenuIsOpen] = useState<boolean>(false);

  return (
    <div className={aside ? styles.layout : styles.layoutNoAside}>
      <div className={`${styles.overlay} ${!menuIsOpen ? styles.hidden : ''}`}>
        <ProjectsMenu
          onLogout={onLogout}
          user={user}
          onCreateProject={() => {
            onCreateProject();
            setMenuIsOpen(false);
          }}
          closeMenu={useCallback(() => setMenuIsOpen(false), [])}
          projects={projects}
          currentProjectId={currentProjectId}
          onSelectProject={(p) => {
            onSelectProject(p);
            setMenuIsOpen(false);
          }}
        />
      </div>
      <header className={styles.headerArea}>
        <Header
          toggleMenu={() => setMenuIsOpen(!menuIsOpen)}
          projectName={projectName}
          onProjectNameChange={onProjectNameChange}
          calculations={calculations}
          currentCalculationId={currentCalculationId}
          onSelectCalculation={onSelectCalculation}
        />
      </header>
      {aside && <aside className={styles.asideArea}>{aside}</aside>}
      <main className={styles.mainArea}>
        <div className={styles.resultsContainer}>{children}</div>
      </main>
    </div>
  );
}
