// components/projects-menu/component.tsx
import { User, SavedProject } from '../../types';
import styles from './component.module.css';

interface ProjectsMenuProps {
  closeMenu: () => void;
  onCreateProject: () => void;
  onLogout?: () => void;
  user: User;
  projects: SavedProject[];
  currentProjectId: number | null;
  onSelectProject: (p: SavedProject) => void;
}

export function ProjectsMenu({
  closeMenu,
  onLogout,
  onCreateProject,
  user,
  projects,
  currentProjectId,
  onSelectProject,
}: ProjectsMenuProps) {
  return (
    <div className={styles.container}>
      <section>
        <div className={styles.menuHeader}>
          <h3 className={styles.title}>Проекты</h3>
          <button
            className={`${styles.closeMenuButton} transparent`}
            onClick={closeMenu}
            type="button"
          ></button>
        </div>
        <div className={styles.menuContent}>
          <button
            className={styles.createProjectButton}
            type="button"
            onClick={onCreateProject}
          >
            Новый проект
          </button>

          <div className={styles.projectList}>
            {projects.length > 0 ? (
              projects.map((p) => {
                const isActive = p.id === currentProjectId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`${styles.projectItem} ${isActive ? styles.projectItemActive : ''}`}
                    onClick={() => onSelectProject(p)}
                  >
                    {p.name}
                  </button>
                );
              })
            ) : (
              <span className={styles.projectsPlaceholder}>
                Проектов пока нет
              </span>
            )}
          </div>
        </div>
      </section>
      <div className={styles.menuFooter}>
        <div className={styles.userInfo}>
          <span className={styles.userName}>
            {user.full_name ?? user.username}
          </span>
          <span className={styles.userEmail}>{user.email}</span>
        </div>
        <button className={styles.exitButton} type="button" onClick={onLogout}>
          Выйти
        </button>
      </div>
    </div>
  );
}
