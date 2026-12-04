import styles from './component.module.css';

interface ProjectsMenuProps {
  closeMenu: () => void;
  onLogout?: () => void;
}

export function ProjectsMenu({ closeMenu, onLogout }: ProjectsMenuProps) {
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
          <button className={styles.createProjectButton} type="button">
            Новый проект
          </button>
          {/* <div className={styles.projectLists}>
            <span className={styles.projectListTimeHeader}>Сегодня</span>
            <ul className={styles.projectList}></ul>
            <span className={styles.projectListTimeHeader}>Вчера</span>
            <ul className={styles.projectList}></ul>
            <span className={styles.projectListTimeHeader}>Ранее</span>
            <ul className={styles.projectList}></ul>
          </div> */}
        </div>
      </section>
      <div className={styles.menuFooter}>
        <div className={styles.userInfo}>
          <span className={styles.userName}>Анна Иванова</span>
          <span className={styles.userEmail}>anna@company.ru</span>
        </div>
        <button className={styles.exitButton} type="button" onClick={onLogout}>
          Выйти
        </button>
      </div>
    </div>
  );
}
