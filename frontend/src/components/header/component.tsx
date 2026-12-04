import styles from './component.module.css';
import logo from '../../assets/logo.svg';

interface HeaderProps {
  toggleMenu: () => void;
}

export function Header({ toggleMenu }: HeaderProps) {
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
        <span className={styles.title}>РВС-2000 Аварийный сценарий</span>
      </div>
      <div className={styles.buttons}>
        {/* <button type="button" className="transparent">
          Сохранить
        </button>
        <button type="button">Отчёт</button> */}
      </div>
    </div>
  );
}
