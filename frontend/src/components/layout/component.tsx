import { ReactNode, useCallback, useState } from 'react';

import styles from './component.module.css';
import { Header } from '../header/component';
import { ProjectsMenu } from '../projects-menu/component';
import { ProjectInfo, SavedProject, User } from '../../types';

interface LayoutProps {
  projectInfo: ProjectInfo;
  onProjectNameChange: (newName: string) => void;
  onLogout?: () => void;
  onCreateProject: () => void;
  user: User;
  projects: SavedProject[];
  currentProjectId: number | null;
  onSelectProject: (p: SavedProject) => void;
  aside?: ReactNode;
  children?: ReactNode;
}

export function Layout({
  onLogout,
  aside,
  children,
  projectInfo,
  user,
  onProjectNameChange,
  onCreateProject,
  projects,
  currentProjectId,
  onSelectProject,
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
          onSelectProject={onSelectProject}
        />
      </div>
      <header className={styles.headerArea}>
        <Header
          toggleMenu={() => setMenuIsOpen(!menuIsOpen)}
          projectName={projectInfo.name}
          onProjectNameChange={onProjectNameChange}
        />
      </header>
      {aside && <aside className={styles.asideArea}>{aside}</aside>}
      <main className={styles.mainArea}>
        <div className={styles.resultsContainer}>{children}</div>
      </main>
    </div>
  );
}
