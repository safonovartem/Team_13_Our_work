import { ReactNode, useCallback, useState } from 'react';

import styles from './component.module.css';
import { Header } from '../header/component';
import { ProjectsMenu } from '../projects-menu/component';

interface LayoutProps {
  onLogout?: () => void;
  aside?: ReactNode;
  children?: ReactNode;
}

export function Layout({ onLogout, aside, children }: LayoutProps) {
  const [menuIsOpen, setMenuIsOpen] = useState<boolean>(false);

  return (
    <div className={aside ? styles.layout : styles.layoutNoAside}>
      <div className={`${styles.overlay} ${!menuIsOpen ? styles.hidden : ''}`}>
        <ProjectsMenu
          onLogout={onLogout}
          closeMenu={useCallback(() => setMenuIsOpen(false), [])}
        />
      </div>
      <header className={styles.headerArea}>
        <Header toggleMenu={() => setMenuIsOpen(!menuIsOpen)} />
      </header>
      {aside && <aside className={styles.asideArea}>{aside}</aside>}
      <main className={styles.mainArea}>
        <div className={styles.resultsContainer}>{children}</div>
      </main>
    </div>
  );
}
